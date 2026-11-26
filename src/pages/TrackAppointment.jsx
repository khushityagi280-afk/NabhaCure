import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import { AlertTriangle, Search } from "../components/Icons";
import { api } from "../services/api";

const consultKey = (c) => (c === "in-clinic" ? "inClinic" : c === "video" ? "videoCall" : "audioCall");

export default function TrackAppointment() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [trackingId, setTrackingId] = useState(searchParams.get("id") || "");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const runSearch = async (value) => {
    const needle = (value || "").trim();
    if (!needle) {
      setResult(null);
      setError(t("track.inputRequired"));
      return;
    }
    setLoading(true);
    setError("");
    const found = await api.getAppointmentByTracking(needle);
    setLoading(false);
    if (!found) {
      setResult(null);
      setError(t("track.notFound"));
      return;
    }
    setResult(found);
  };

  // Auto-search when arriving with an id (e.g. from the receipt page)
  useEffect(() => {
    const initial = searchParams.get("id");
    if (initial) runSearch(initial);
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(trackingId);
  };

  const statusLabel = (s) => t(`appointment.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
  const paymentLabel = (s) => t(`receipt.${s === "pending" ? "pending" : "paid"}`);

  return (
    <div style={{ maxWidth: 620, margin: "0 auto" }}>
      <h1 style={{ marginBottom: "8px" }}>{t("track.title")}</h1>
      <p className="text-muted" style={{ marginBottom: "20px" }}>{t("track.subtitle")}</p>

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="trackid">{t("receipt.trackingId")}</label>
          <input
            id="trackid"
            className="form-control"
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
            placeholder={t("track.placeholder")}
            autoComplete="off"
          />
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? t("common.loading") : t("track.button")}
        </button>
      </form>

      {error && (
        <div className="alert alert-warning mt-2" role="alert">
          <AlertTriangle size={16} /> <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="card mt-2">
          <div className="text-center" style={{ marginBottom: "12px" }}>
            <div className="icon-badge" style={{ margin: "0 auto 8px" }}>
              <Search size={24} />
            </div>
            <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--primary, #0E7C66)" }}>
              {result.trackingId}
            </div>
            <span
              className={`badge ${
                result.status === "confirmed" ? "badge-low" : result.status === "pending" ? "badge-medium" : "badge-high"
              }`}
              style={{ marginTop: "8px", display: "inline-block" }}
            >
              {statusLabel(result.status)}
            </span>
          </div>

          <div>
            {[
              [t("receipt.doctor"), `${result.doctorName} — ${result.specialization}`],
              [t("receipt.clinic"), `${result.clinic}${result.city ? ", " + result.city : ""}`],
              [t("receipt.patient"), `${result.patientName}${result.patientAge ? ` · ${result.patientAge}` : ""}`],
              [t("receipt.date"), result.date],
              [t("receipt.time"), result.slot],
              [t("receipt.consultType"), t(`appointment.${consultKey(result.consultType)}`)],
              [t("receipt.paymentStatus"), paymentLabel(result.paymentStatus)],
            ].map(([k, v]) => (
              <div
                key={k}
                className="d-flex"
                style={{ justifyContent: "space-between", gap: "12px", padding: "8px 0", borderBottom: "1px solid var(--border, #eee)" }}
              >
                <span className="text-muted">{k}</span>
                <span style={{ fontWeight: 600, textAlign: "right" }}>{v}</span>
              </div>
            ))}
          </div>

          <div className="d-flex gap-2 flex-wrap mt-2">
            <Link to={`/receipt/${encodeURIComponent(result.trackingId)}`} className="btn btn-primary">
              {t("track.viewReceipt")}
            </Link>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => runSearch(result.trackingId)}
              disabled={loading}
            >
              {loading ? t("common.loading") : t("track.refresh")}
            </button>
            <Link to="/doctors" className="btn btn-outline">{t("doctors.title")}</Link>
          </div>
        </div>
      )}

      <Disclaimer>{t("receipt.demoNote")}</Disclaimer>
    </div>
  );
}
