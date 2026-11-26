import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Disclaimer } from "../components/StateUI";

export default function Signup() {
  const { t } = useLanguage();
  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) return setError(t("auth.nameRequired"));
    if (!identifier.trim()) return setError(t("auth.credentialRequired"));
    if (!password) return setError(t("auth.passwordRequired"));
    if (password.length < 6) return setError(t("auth.passwordMin"));
    if (password !== confirm) return setError(t("auth.passwordsMismatch"));

    setSubmitting(true);
    try {
      // Only patients can self-register. Doctor and pharmacist accounts are
      // created and verified by the clinic.
      const created = await signup({ name, identifier, password, role: "patient" });
      setSuccess(t("auth.signupSuccess"));
      setTimeout(() => navigate(from || `/dashboard/${created.role}`), 600);
    } catch (err) {
      setError(err.message || t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: "0 auto" }}>
      <div className="card">
        <h2 className="text-center" style={{ marginBottom: "8px" }}>{t("auth.signupTitle")}</h2>
        <Disclaimer>{t("auth.demoNote")}</Disclaimer>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="name">{t("auth.name")}</label>
            <input id="name" className="form-control" type="text" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="identifier">{t("auth.emailOrMobile")}</label>
            <input id="identifier" className="form-control" type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </div>

          <div className="alert alert-info" style={{ fontSize: "0.85rem" }}>
            {t("auth.roleNote")}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">{t("auth.password")}</label>
            <div className="input-wrapper">
              <input id="password" className="form-control" type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="toggle-pw" onClick={() => setShowPw(!showPw)}>
                {showPw ? t("auth.hidePassword") : t("auth.showPassword")}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirm">{t("auth.confirmPassword")}</label>
            <input id="confirm" className="form-control" type={showPw ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? t("common.loading") : t("auth.signupBtn")}
          </button>
        </form>

        <p className="text-center mt-2" style={{ fontSize: "0.9rem" }}>
          {t("auth.haveAccount")}{" "}
          <Link to="/login">{t("auth.loginBtn")}</Link>
        </p>
      </div>
    </div>
  );
}
