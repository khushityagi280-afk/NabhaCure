import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Disclaimer } from "../components/StateUI";

export default function Login() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!identifier.trim()) {
      setError(t("auth.credentialRequired"));
      return;
    }
    if (!password) {
      setError(t("auth.passwordRequired"));
      return;
    }
    if (password.length < 6) {
      setError(t("auth.passwordMin"));
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login({ identifier, password });
      setSuccess(t("auth.loginSuccess"));
      setTimeout(() => navigate(from || `/dashboard/${loggedIn.role}`), 600);
    } catch (err) {
      setError(err.message || t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: "0 auto" }}>
      <div className="card">
        <h2 className="text-center" style={{ marginBottom: "8px" }}>{t("auth.loginTitle")}</h2>
        <Disclaimer>{t("auth.demoNote")}</Disclaimer>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="identifier">{t("auth.emailOrMobile")}</label>
            <input
              id="identifier"
              className="form-control"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com"
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">{t("auth.password")}</label>
            <div className="input-wrapper">
              <input
                id="password"
                className="form-control"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
              <button type="button" className="toggle-pw" onClick={() => setShowPw(!showPw)}>
                {showPw ? t("auth.hidePassword") : t("auth.showPassword")}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? t("common.loading") : t("auth.loginBtn")}
          </button>
        </form>

        <p className="text-center mt-2" style={{ fontSize: "0.9rem" }}>
          {t("auth.noAccount")}{" "}
          <Link to="/signup">{t("auth.signupBtn")}</Link>
        </p>
      </div>
    </div>
  );
}
