import { useState, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Loading, Empty, ErrorState, Disclaimer } from "../components/StateUI";
import { MapPin, Search } from "../components/Icons";
import DoctorCard from "../components/DoctorCard";
import { api } from "../services/api";

export default function FindDoctors() {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [specialization, setSpecialization] = useState("All");
  const [pin, setPin] = useState("");
  const [specs, setSpecs] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [locMsg, setLocMsg] = useState("");

  useEffect(() => {
    api.getSpecializations().then(setSpecs).catch(() => setSpecs([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .getDoctors({ query, specialization, pin: pin.trim() })
      .then((d) => setDoctors(d))
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [query, specialization, pin, t]);

  const handleLocation = () => {
    setLocMsg("");
    if (!navigator.geolocation) {
      setLocMsg(t("doctors.locationDenied"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Demo: we don't have a geocoding service, so we just enable distance display
        // using the user's coordinates mapped to a default PIN (147201 — Nabha).
        setLocMsg(`${t("common.online")} (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`);
        setPin("147201");
      },
      () => setLocMsg(t("doctors.locationDenied")),
      { enableHighAccuracy: false, timeout: 5000 }
    );
  };

  return (
    <div>
      <h1 style={{ marginBottom: "8px" }}>{t("doctors.title")}</h1>
      <Disclaimer>{t("doctors.demoNote")}</Disclaimer>

      <div className="card mt-2">
        <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
          <input
            className="form-control"
            placeholder={t("doctors.searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="d-flex gap-2 flex-wrap">
            <select
              className="form-control"
              style={{ flex: 1, minWidth: 160 }}
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            >
              <option value="All">{t("doctors.all")}</option>
              {specs.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              className="form-control"
              style={{ flex: 1, minWidth: 140 }}
              placeholder={t("doctors.cityPin")}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
            <button type="button" className="btn btn-outline" onClick={handleLocation}>
              <MapPin size={16} /> {t("doctors.useLocation")}
            </button>
          </div>
        </div>
        {locMsg && <p className="text-muted mt-1" style={{ fontSize: "0.85rem" }}>{locMsg}</p>}
      </div>

      <div className="mt-2">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} />
        ) : doctors.length === 0 ? (
          <Empty text={t("common.noData")} icon={<Search size={28} />} />
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
            {doctors.map((d) => (
              <DoctorCard key={d.id} doctor={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
