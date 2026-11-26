import { useLanguage } from "../context/LanguageContext";
import { Inbox, AlertTriangle, Info } from "./Icons";

export function Loading({ text }) {
  const { t } = useLanguage();
  return (
    <div className="state-wrap">
      <div className="spinner" />
      <p className="text-muted">{text || t("common.loading")}</p>
    </div>
  );
}

export function Empty({ text, icon }) {
  const { t } = useLanguage();
  return (
    <div className="state-wrap">
      <div className="state-icon">{icon || <Inbox size={28} />}</div>
      <p className="text-muted">{text || t("common.noData")}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  const { t } = useLanguage();
  return (
    <div className="state-wrap">
      <div className="state-icon" style={{ color: "var(--danger)" }}>
        <AlertTriangle size={28} />
      </div>
      <p className="text-muted">{message || t("common.error")}</p>
      {onRetry && (
        <button className="btn btn-primary" onClick={onRetry}>
          {t("common.retry")}
        </button>
      )}
    </div>
  );
}

export function SampleBadge() {
  const { t } = useLanguage();
  return (
    <span className="badge badge-info" style={{ fontSize: "0.7rem" }}>
      {t("common.sample")}
    </span>
  );
}

export function Disclaimer({ children }) {
  return (
    <div className="alert alert-info" role="alert">
      <Info size={18} />
      <span>{children}</span>
    </div>
  );
}
