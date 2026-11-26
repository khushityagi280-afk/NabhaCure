import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useNetwork } from "../context/NetworkContext";
import { Close, Menu, AlertTriangle, Plus } from "./Icons";

export default function Navbar() {
  const { t, lang, languageCodes, languageNames, setLang } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const { online } = useNetwork();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
    setOpen(false);
  };

  const navItems = [
    { to: "/", label: t("nav.home") },
    { to: "/symptom-checker", label: t("nav.symptomChecker") },
    { to: "/doctors", label: t("nav.findDoctors") },
    { to: "/medicines", label: t("nav.medicines") },
    { to: "/track", label: t("nav.trackStatus") },
  ];

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="logo" onClick={() => setOpen(false)}>
          <span className="logo-icon">
            <Plus size={18} strokeWidth={2.6} />
          </span>
          NabhaCure
        </Link>

        <nav>
          <ul className={`nav-links ${open ? "open" : ""}`}>
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
            {/* Auth actions inside mobile menu */}
            <li className="nav-mobile-auth">
              {isAuthenticated ? (
                <>
                  <Link to={`/dashboard/${user.role}`} onClick={() => setOpen(false)}>
                    {t("nav.dashboard")}
                  </Link>
                  <button
                    onClick={handleLogout}
                    style={{
                      background: "none",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      color: "var(--text)",
                      fontWeight: 500,
                      cursor: "pointer",
                      width: "100%",
                      textAlign: "left",
                    }}
                  >
                    {t("nav.logout")}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)}>
                    {t("nav.login")}
                  </Link>
                  <Link to="/signup" onClick={() => setOpen(false)}>
                    {t("nav.signup")}
                  </Link>
                </>
              )}
            </li>
          </ul>
        </nav>

        <div className="nav-actions">
          {/* Language selector */}
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Select language"
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: "#fff",
              fontSize: "0.85rem",
            }}
          >
            {languageCodes.map((code) => (
              <option key={code} value={code}>
                {languageNames[code]}
              </option>
            ))}
          </select>

          {isAuthenticated ? (
            <>
              <Link to={`/dashboard/${user.role}`} className="btn btn-outline btn-sm">
                {t("nav.dashboard")}
              </Link>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                {t("nav.login")}
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                {t("nav.signup")}
              </Link>
            </>
          )}

          <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <Close size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {!online && (
        <div className="offline-banner">
          <AlertTriangle size={15} style={{ display: "inline-block", verticalAlign: "-2px" }} /> {t("common.offline")} — {t("offline.desc")}
        </div>
      )}
    </header>
  );
}
