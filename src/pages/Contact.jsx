import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import { Mail, Phone, MapPin } from "../components/Icons";

export default function Contact() {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError(t("contact.fillAll"));
      return;
    }
    // Frontend-only demo — message is not actually sent anywhere
    setSent(true);
    setForm({ name: "", email: "", message: "" });
    setTimeout(() => setSent(false), 5000);
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <h1 style={{ marginBottom: "12px" }}>{t("contact.title")}</h1>
      <p className="text-muted" style={{ marginBottom: "24px" }}>{t("contact.subtitle")}</p>

      <Disclaimer>{t("contact.demoNote")}</Disclaimer>

      <div className="grid mt-2" style={{ gridTemplateColumns: "1fr" }}>
        <div className="card">
          <h3>{t("contact.infoTitle")}</h3>
          <p className="mt-1 d-flex align-center gap-1">
            <Mail size={16} style={{ color: "var(--text-muted)" }} /> support@nabhacure.demo
          </p>
          <p className="d-flex align-center gap-1">
            <Phone size={16} style={{ color: "var(--text-muted)" }} /> +91 98765 43210
          </p>
          <p className="d-flex align-center gap-1">
            <MapPin size={16} style={{ color: "var(--text-muted)" }} /> Nabha, Punjab, India
          </p>
        </div>

        <div className="card">
          <h3>{t("contact.formTitle")}</h3>

          {sent && <div className="alert alert-success mt-1">{t("contact.sent")}</div>}
          {error && <div className="alert alert-danger mt-1">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-1" noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="cname">{t("auth.name")}</label>
              <input
                id="cname"
                className="form-control"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cemail">{t("auth.emailOrMobile")}</label>
              <input
                id="cemail"
                className="form-control"
                type="text"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cmsg">{t("contact.message")}</label>
              <textarea
                id="cmsg"
                className="form-control"
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary">{t("contact.send")}</button>
          </form>
        </div>
      </div>

      <div className="mt-2">
        <Link to="/" className="btn btn-outline">{t("common.back")}</Link>
      </div>
    </div>
  );
}
