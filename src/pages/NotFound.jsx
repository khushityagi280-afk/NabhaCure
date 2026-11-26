import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Search } from "../components/Icons";

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="state-wrap">
      <div className="state-icon"><Search size={28} /></div>
      <h1>{t("notFound.title")}</h1>
      <p className="text-muted">{t("notFound.desc")}</p>
      <Link to="/" className="btn btn-primary mt-2">{t("notFound.back")}</Link>
    </div>
  );
}
