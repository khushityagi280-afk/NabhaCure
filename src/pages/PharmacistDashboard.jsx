import { useState, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, Disclaimer } from "../components/StateUI";
import { Hand, Hospital } from "../components/Icons";
import { api } from "../services/api";

export default function PharmacistDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [mode, setMode] = useState("new"); // "new" | "existing"
  const [form, setForm] = useState({ medicineId: "", name: "", category: "", qty: "", price: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [items, medicines, myPharmacy] = await Promise.all([
        api.getInventory(),
        api.getMedicines({}),
        api.getMyPharmacy(),
      ]);
      setInventory(items);
      setCatalogue(medicines);
      setPharmacy(myPharmacy);
    } catch (err) {
      setError(err.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setForm({ medicineId: "", name: "", category: "", qty: "", price: "" });
    setEditing(null);
    setMode("new");
    setShowForm(false);
    setError("");
  };

  const openAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditing(item.id);
    setForm({ medicineId: item.medicineId, name: item.name, category: item.category || "", qty: item.qty, price: item.price });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.qty === "" || Number(form.qty) < 0) return setError(t("dash.quantity"));
    if (form.price === "" || Number(form.price) < 0) return setError(t("dash.price"));

    setSaving(true);
    try {
      if (editing) {
        // Changing the medicine itself (name / category) must also show up in
        // the Medicines list, so update the catalogue entry too.
        if (!form.name.trim()) {
          setSaving(false);
          return setError(t("dash.medicineNameRequired"));
        }
        await api.updateMedicine(form.medicineId, {
          name: form.name.trim(),
          category: form.category.trim() || "General",
        });
        await api.updateInventoryItem(editing, { qty: form.qty, price: form.price });
      } else if (mode === "new") {
        // Full details: which medicine (name), where it is available (this
        // pharmacy), its price and quantity.
        if (!form.name.trim()) {
          setSaving(false);
          return setError(t("dash.medicineNameRequired"));
        }
        const medicine = await api.createMedicine({
          name: form.name.trim(),
          category: form.category.trim() || "General",
        });
        await api.addInventoryItem({
          medicineId: medicine._id,
          qty: form.qty,
          price: form.price,
        });
      } else {
        if (!form.medicineId) {
          setSaving(false);
          return setError(t("dash.selectMedicine"));
        }
        await api.addInventoryItem({ medicineId: form.medicineId, qty: form.qty, price: form.price });
      }
      await load();
      setSaved(true);
      resetForm();
    } catch (err) {
      setError(err.message || t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await api.deleteInventoryItem(id);
      await load();
    } catch (err) {
      setError(err.message || t("common.error"));
    }
  };

  return (
    <div>
      <div className="card" style={{ background: "var(--primary-soft)" }}>
        <h1 style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span>{t("dash.welcome")}, {user?.name || "Pharmacist"}</span>
          <Hand size={22} style={{ color: "var(--primary)" }} />
        </h1>
        <p className="text-muted">{t("dash.inventory")}</p>
      </div>

      <Disclaimer>{t("dash.demoNote")}</Disclaimer>

      <div className="card mt-2">
        <div className="d-flex justify-between align-center" style={{ flexWrap: "wrap", gap: 8 }}>
          <h3>{t("dash.inventory")}</h3>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>+ {t("dash.addItem")}</button>
        </div>

        {/* Where the added medicines will be available */}
        {pharmacy && (
          <p className="d-flex align-center gap-1 text-muted" style={{ fontSize: "0.9rem", marginTop: "6px" }}>
            <Hospital size={15} /> {t("dash.availableAt")}: <strong>{pharmacy.name}</strong>
            {pharmacy.address ? ` — ${pharmacy.address}` : ""}
          </p>
        )}
        <p className="text-muted" style={{ fontSize: "0.85rem", marginTop: "4px" }}>
          {t("dash.inventoryNote")}
        </p>

        {saved && <div className="alert alert-success mt-1">{t("profileSettings.saved")}</div>}

        {showForm && (
          <form onSubmit={handleSubmit} className="mt-2" style={{ border: "1px solid var(--border)", padding: 16, borderRadius: 8 }}>
            {!editing && (
              <div className="form-group">
                <label className="form-label">{t("dash.medicineSource")}</label>
                <div className="d-flex gap-2 flex-wrap">
                  <label className="d-flex align-center gap-1" style={{ cursor: "pointer" }}>
                    <input type="radio" name="mode" checked={mode === "new"} onChange={() => setMode("new")} />
                    {t("dash.newMedicine")}
                  </label>
                  <label className="d-flex align-center gap-1" style={{ cursor: "pointer" }}>
                    <input type="radio" name="mode" checked={mode === "existing"} onChange={() => setMode("existing")} />
                    {t("dash.existingMedicine")}
                  </label>
                </div>
              </div>
            )}

            <div className="grid" style={{ gridTemplateColumns: "1fr", gap: 12 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="inv-medicine">{t("dash.medicineName")}</label>
                {!editing && mode === "existing" ? (
                  <select
                    id="inv-medicine"
                    className="form-control"
                    value={form.medicineId}
                    onChange={(e) => setForm({ ...form, medicineId: e.target.value })}
                  >
                    <option value="">—</option>
                    {catalogue.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="inv-medicine"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={t("dash.medicineNamePlaceholder")}
                  />
                )}
              </div>

              {(editing || mode === "new") && (
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" htmlFor="inv-category">{t("dash.category")}</label>
                  <input
                    id="inv-category"
                    className="form-control"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder={t("dash.categoryPlaceholder")}
                  />
                </div>
              )}

              {pharmacy && (
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">{t("dash.availableAt")}</label>
                  <input className="form-control" value={`${pharmacy.name}${pharmacy.address ? " — " + pharmacy.address : ""}`} disabled />
                </div>
              )}

              <div className="d-flex gap-2">
                <div className="form-group" style={{ margin: 0, flex: 1 }}>
                  <label className="form-label" htmlFor="inv-qty">{t("dash.quantity")}</label>
                  <input
                    id="inv-qty"
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.qty}
                    onChange={(e) => setForm({ ...form, qty: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ margin: 0, flex: 1 }}>
                  <label className="form-label" htmlFor="inv-price">{t("dash.price")}</label>
                  <input
                    id="inv-price"
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
              </div>
              <div className="d-flex gap-1">
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? t("common.loading") : t("common.save")}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>{t("common.cancel")}</button>
              </div>
            </div>
          </form>
        )}

        {error && <div className="alert alert-danger mt-2">{error}</div>}

        {loading ? (
          <Loading />
        ) : (
          <div className="mt-2" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 400 }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "8px" }}>{t("dash.medicineName")}</th>
                  <th style={{ textAlign: "left", padding: "8px" }}>{t("dash.quantity")}</th>
                  <th style={{ textAlign: "left", padding: "8px" }}>{t("dash.price")}</th>
                  <th style={{ textAlign: "left", padding: "8px" }}>{t("dash.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "8px" }}>{item.name}</td>
                    <td style={{ padding: "8px" }}>
                      <span className={`badge ${item.qty > 0 ? "badge-low" : "badge-high"}`}>
                        {item.qty}
                      </span>
                    </td>
                    <td style={{ padding: "8px" }}>₹{item.price}</td>
                    <td style={{ padding: "8px" }}>
                      <div className="d-flex gap-1">
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>{t("common.edit")}</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item.id)}>{t("common.delete")}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {inventory.length === 0 && (
                  <tr><td colSpan={4} className="text-center" style={{ padding: "20px" }}>{t("common.noData")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
