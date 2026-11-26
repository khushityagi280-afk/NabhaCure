import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import { Stethoscope, Doctor, Pill, Globe } from "../components/Icons";

export default function About() {
  const { t } = useLanguage();

  const features = [
    { icon: <Stethoscope size={24} />, title: t("about.feature1Title"), desc: t("about.feature1Desc") },
    { icon: <Doctor size={24} />, title: t("about.feature2Title"), desc: t("about.feature2Desc") },
    { icon: <Pill size={24} />, title: t("about.feature3Title"), desc: t("about.feature3Desc") },
    { icon: <Globe size={24} />, title: t("about.feature4Title"), desc: t("about.feature4Desc") },
  ];

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <h1 style={{ marginBottom: "12px" }}>{t("about.title")}</h1>
      <p className="text-muted" style={{ marginBottom: "24px" }}>{t("about.subtitle")}</p>

      <Disclaimer>{t("about.demoNote")}</Disclaimer>

      <div className="card mt-2">
        <h3>{t("about.missionTitle")}</h3>
        <p className="mt-1">{t("about.missionDesc")}</p>
      </div>

      <div className="grid mt-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {features.map((f, i) => (
          <div key={i} className="card" style={{ textAlign: "center" }}>
            <div className="icon-badge">{f.icon}</div>
            <h3 style={{ margin: "10px 0 4px", fontSize: "1.05rem" }}>{f.title}</h3>
            <p className="text-muted" style={{ fontSize: "0.9rem" }}>{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="card mt-2">
        <h3>{t("about.noteTitle")}</h3>
        <p className="mt-1">{t("about.noteDesc")}</p>
      </div>

      <div className="d-flex gap-2 flex-wrap mt-2">
        <Link to="/symptom-checker" className="btn btn-primary">{t("landing.checkSymptoms")}</Link>
        <Link to="/doctors" className="btn btn-outline">{t("doctors.title")}</Link>
      </div>
    </div>
  );
}
