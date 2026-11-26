import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useNetwork } from "../context/NetworkContext";
import { CheckCircle, WifiOff } from "../components/Icons";

export default function Offline() {
  const { t } = useLanguage();
  const { online } = useNetwork();

  if (online) {
    return (
      <div style={{ textAlign: "center", padding: "40px" }}>
        <CheckCircle size={52} style={{ margin: "0 auto", color: "var(--success)" }} />
        <h2 style={{ marginTop: "12px" }}>{t("common.online")}</h2>
        <Link to="/" className="btn btn-primary mt-2">{t("offline.back")}</Link>
      </div>
    );
  }

  return (
    <div className="state-wrap">
      <div className="state-icon"><WifiOff size={28} /></div>
      <h1>{t("offline.title")}</h1>
      <p className="text-muted" style={{ maxWidth: 480 }}>{t("offline.desc")}</p>
      <p className="text-muted" style={{ maxWidth: 480, fontSize: "0.9rem" }}>{t("offline.featuresOffline")}</p>
      <div className="d-flex gap-2 flex-wrap" style={{ justifyContent: "center" }}>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>{t("offline.retry")}</button>
        <Link to="/" className="btn btn-outline">{t("offline.back")}</Link>
      </div>
    </div>
  );
}
