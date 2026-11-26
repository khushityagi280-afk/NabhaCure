import { useState, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Loading, Empty, ErrorState, Disclaimer } from "../components/StateUI";
import { MapPin, Pill, Hospital } from "../components/Icons";
import { api } from "../services/api";

export default function MedicinesSearch() {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [categories, setCategories] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [pin, setPin] = useState("");
  const [locMsg, setLocMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getMedicineCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .getMedicines({ query, category })
      .then((m) => setMedicines(m))
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [query, category, t]);

  // Stores + distance, refreshed when the user's location changes.
  useEffect(() => {
    api.getPharmacies({ pin: pin.trim() }).then(setPharmacies).catch(() => setPharmacies([]));
  }, [pin]);

  const storesFor = (id) => pharmacies.filter((p) => (p.medicineIds || []).includes(id));

  const handleLocation = () => {
    setLocMsg("");
    if (!navigator.geolocation) {
      setLocMsg(t("doctors.locationDenied"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocMsg(t("common.online"));
        setPin("147201");
      },
      () => setLocMsg(t("doctors.locationDenied")),
      { timeout: 5000 }
    );
  };

  return (
    <div>
      <h1 style={{ marginBottom: "8px" }}>{t("medicines.title")}</h1>
      <Disclaimer>{t("medicines.notVerified")}</Disclaimer>

      <div className="card mt-2">
        <div className="d-flex gap-2 flex-wrap">
          <input
            className="form-control"
            style={{ flex: 1, minWidth: 200 }}
            placeholder={t("medicines.placeholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="form-control"
            style={{ flex: "0 0 180px" }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">{t("doctors.all")}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            className="form-control"
            style={{ flex: "0 0 150px" }}
            placeholder={t("medicines.locationLabel")}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <button className="btn btn-outline" onClick={handleLocation}>
            <MapPin size={16} /> {t("medicines.useLocation")}
          </button>
        </div>
        {locMsg && <p className="text-muted mt-1" style={{ fontSize: "0.85rem" }}>{locMsg}</p>}
        <p className="text-muted mt-1" style={{ fontSize: "0.85rem" }}>{t("medicines.locationHint")}</p>
      </div>

      <div className="mt-2">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} />
        ) : medicines.length === 0 ? (
          <Empty text={t("common.noData")} icon={<Pill size={28} />} />
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
            {medicines.map((m) => {
              const stores = storesFor(m.id);
              return (
                <div key={m.id} className="card">
                  <div className="d-flex justify-between align-center">
                    <h3>{m.name}</h3>
                    <span className={`badge ${m.inStock ? "badge-low" : "badge-high"}`}>
                      {m.inStock ? t("medicines.inStock") : t("medicines.outOfStock")}
                    </span>
                  </div>
                  <p className="text-muted" style={{ fontSize: "0.85rem" }}>{m.category}</p>
                  <p style={{ fontSize: "0.9rem", marginTop: "8px" }}>
                    <strong>{t("medicines.usage")}:</strong> {m.usage}
                  </p>
                  <p style={{ fontSize: "0.9rem" }}>
                    <strong>{t("medicines.dosage")}:</strong> {m.dosage}
                  </p>
                  <p style={{ fontSize: "0.85rem" }} className="text-muted">
                    <strong>{t("medicines.sideEffects")}:</strong> {m.sideEffects}
                  </p>
                  <p style={{ fontSize: "1.1rem", color: "var(--primary)", fontWeight: 700, marginTop: "8px" }}>
                    {m.price}
                  </p>

                  {/* Where the medicine is available, with place and distance */}
                  <div style={{ marginTop: "10px", borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
                    <strong className="d-flex align-center gap-1" style={{ fontSize: "0.9rem" }}>
                      <Hospital size={15} /> {t("medicines.availableAt")} ({stores.length})
                    </strong>
                    {stores.length === 0 ? (
                      <p className="text-muted" style={{ fontSize: "0.85rem", marginTop: "6px" }}>
                        {t("medicines.noStores")}
                      </p>
                    ) : (
                      <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.85rem" }}>
                        {stores.map((p) => (
                          <li key={p.id} style={{ marginBottom: "4px" }}>
                            <strong>{p.name}</strong> — {p.address}
                            {p.distance !== null && p.distance !== undefined && (
                              <span className="badge badge-info" style={{ marginLeft: "6px" }}>
                                {t("doctors.distance")}: {p.distance} km
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
