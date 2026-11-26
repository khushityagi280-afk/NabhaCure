import { useState, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Loading, Empty, ErrorState, Disclaimer } from "../components/StateUI";
import { MapPin, Hospital, Clock, Phone } from "../components/Icons";
import { api } from "../services/api";

export default function NearbyPharmacies() {
  const { t } = useLanguage();
  const [pin, setPin] = useState("");
  const [query, setQuery] = useState("");
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [locMsg, setLocMsg] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .getPharmacies({ pin: pin.trim() })
      .then((p) => {
        if (query) {
          const q = query.toLowerCase();
          setPharmacies(p.filter((x) => x.name.toLowerCase().includes(q) || x.address.toLowerCase().includes(q)));
        } else {
          setPharmacies(p);
        }
      })
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [pin, query, t]);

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
      <h1 style={{ marginBottom: "8px" }}>{t("pharmacies.title")}</h1>
      <Disclaimer>{t("pharmacies.demoNote")}</Disclaimer>

      <div className="card mt-2">
        <div className="d-flex gap-2 flex-wrap">
          <input
            className="form-control"
            style={{ flex: 1, minWidth: 180 }}
            placeholder={t("pharmacies.searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <input
            className="form-control"
            style={{ flex: "0 0 140px" }}
            placeholder={t("pharmacies.pinCode")}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <button className="btn btn-outline" onClick={handleLocation}>
            <MapPin size={16} /> {t("pharmacies.useLocation")}
          </button>
        </div>
        {locMsg && <p className="text-muted mt-1" style={{ fontSize: "0.85rem" }}>{locMsg}</p>}
      </div>

      <div className="mt-2">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} />
        ) : pharmacies.length === 0 ? (
          <Empty text={t("common.noData")} icon={<Hospital size={28} />} />
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
            {pharmacies.map((p) => (
              <div key={p.id} className="card">
                <h3>{p.name}</h3>
                <p className="text-muted" style={{ fontSize: "0.9rem" }}>{p.address}</p>
                <p className="text-muted d-flex align-center gap-1" style={{ fontSize: "0.9rem" }}>
                  <Clock size={15} /> {p.hours}
                </p>
                <p className="d-flex align-center gap-1" style={{ fontSize: "0.9rem" }}>
                  <Phone size={15} style={{ color: "var(--text-muted)" }} /> {p.phone}
                </p>
                {p.distance !== null && p.distance !== undefined && (
                  <span className="badge badge-info">{t("doctors.distance")}: {p.distance} km</span>
                )}
                <div className="mt-1">
                  <span className="badge badge-low">{p.stockStatus}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
