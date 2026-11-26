import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Disclaimer } from "../components/StateUI";

export default function ProfileSettings() {
  const { t, lang, languageCodes, languageNames, setLang } = useLanguage();
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [saved, setSaved] = useState(false);
  const [notif, setNotif] = useState(true);

  const handleSave = (e) => {
    e.preventDefault();
    updateUser({ name, email });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1>{t("profileSettings.title")}</h1>
      <Disclaimer>{t("auth.demoNote")}</Disclaimer>

      {saved && <div className="alert alert-success">{t("profileSettings.saved")}</div>}

      <form onSubmit={handleSave} className="card mt-2">
        <h3>{t("profileSettings.personal")}</h3>
        <div className="form-group mt-1">
          <label className="form-label">{t("auth.name")}</label>
          <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">{t("auth.emailOrMobile")}</label>
          <input className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">{t("profileSettings.language")}</label>
          <select className="form-control" value={lang} onChange={(e) => setLang(e.target.value)}>
            {languageCodes.map((code) => (
              <option key={code} value={code}>{languageNames[code]}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="d-flex align-center gap-1" style={{ cursor: "pointer" }}>
            <input type="checkbox" checked={notif} onChange={(e) => setNotif(e.target.checked)} />
            {t("profileSettings.notifications")}
          </label>
        </div>
        <button type="submit" className="btn btn-primary">{t("profileSettings.save")}</button>
      </form>
    </div>
  );
}
