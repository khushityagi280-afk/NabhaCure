import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Plus } from "./Icons";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="logo" style={{ color: "#fff", marginBottom: "12px" }}>
              <span className="logo-icon">
                <Plus size={18} strokeWidth={2.6} />
              </span>{" "}
              NabhaCure
            </div>
            <p style={{ opacity: 0.85, fontSize: "0.9rem" }}>{t("footer.tagline")}</p>
          </div>
          <div>
            <h4 style={{ color: "#fff" }}>{t("nav.home")}</h4>
            <Link to="/symptom-checker">{t("nav.symptomChecker")}</Link>
            <Link to="/doctors">{t("nav.findDoctors")}</Link>
            <Link to="/medicines">{t("nav.medicines")}</Link>
          </div>
          <div>
            <h4 style={{ color: "#fff" }}>{t("footer.about")}</h4>
            <Link to="/about">{t("footer.about")}</Link>
            <Link to="/privacy">{t("footer.privacy")}</Link>
            <Link to="/contact">{t("footer.contact")}</Link>
          </div>
          <div>
            <h4 style={{ color: "#fff" }}>{t("footer.contact")}</h4>
            <p style={{ opacity: 0.85, fontSize: "0.9rem" }}>support@nabhacure.demo</p>
            <p style={{ opacity: 0.85, fontSize: "0.9rem" }}>+91 98765 43210</p>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} NabhaCure. {t("footer.rights")} {t("footer.demo")}
        </div>
      </div>
    </footer>
  );
}
