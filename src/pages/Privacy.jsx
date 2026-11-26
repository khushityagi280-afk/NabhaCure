import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";

export default function Privacy() {
  const { t } = useLanguage();

  const sections = [
    { title: t("privacy.section1Title"), body: t("privacy.section1Body") },
    { title: t("privacy.section2Title"), body: t("privacy.section2Body") },
    { title: t("privacy.section3Title"), body: t("privacy.section3Body") },
    { title: t("privacy.section4Title"), body: t("privacy.section4Body") },
  ];

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <h1 style={{ marginBottom: "12px" }}>{t("privacy.title")}</h1>
      <p className="text-muted" style={{ marginBottom: "24px" }}>{t("privacy.lastUpdated")}</p>

      <Disclaimer>{t("privacy.demoNote")}</Disclaimer>

      <div className="mt-2">
        {sections.map((s, i) => (
          <div key={i} className="card mt-2">
            <h3>{s.title}</h3>
            <p className="mt-1">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="card mt-2" style={{ background: "var(--primary-soft)" }}>
        <h3>{t("privacy.contactTitle")}</h3>
        <p className="mt-1">
          {t("privacy.contactBody")}{" "}
          <a href="mailto:support@nabhacure.demo">support@nabhacure.demo</a>
        </p>
      </div>

      <div className="mt-2">
        <Link to="/" className="btn btn-outline">{t("common.back")}</Link>
      </div>
    </div>
  );
}
