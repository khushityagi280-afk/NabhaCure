import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import {
  Stethoscope,
  Doctor,
  Pill,
  User,
  Microscope,
  Ambulance,
  Globe,
  Shield,
  CheckCircle,
  Clock,
  Calendar,
  ArrowRight,
} from "../components/Icons";

export default function Home() {
  const { t } = useLanguage();

  const features = [
    { icon: <Stethoscope size={24} />, title: t("about.feature1Title"), desc: t("about.feature1Desc"), to: "/symptom-checker" },
    { icon: <Doctor size={24} />, title: t("about.feature2Title"), desc: t("about.feature2Desc"), to: "/doctors" },
    { icon: <Pill size={24} />, title: t("about.feature3Title"), desc: t("about.feature3Desc"), to: "/medicines" },
    { icon: <Globe size={24} />, title: t("about.feature4Title"), desc: t("about.feature4Desc"), to: null },
  ];

  const steps = [
    { title: t("landing.step1Title"), desc: t("landing.step1Desc") },
    { title: t("landing.step2Title"), desc: t("landing.step2Desc") },
    { title: t("landing.step3Title"), desc: t("landing.step3Desc") },
  ];

  const roles = [
    { icon: <User size={24} />, title: t("landing.patient"), desc: t("landing.patientDesc"), to: "/signup" },
    { icon: <Doctor size={24} />, title: t("landing.doctor"), desc: t("landing.doctorDesc"), to: "/dashboard/doctor" },
    { icon: <Microscope size={24} />, title: t("landing.pharmacist"), desc: t("landing.pharmacistDesc"), to: "/dashboard/pharmacist" },
  ];

  const previewRows = [
    { icon: <Stethoscope size={18} />, label: t("symptom.title") },
    { icon: <Doctor size={18} />, label: t("doctors.title") },
    { icon: <Calendar size={18} />, label: t("appointment.title") },
    { icon: <Pill size={18} />, label: t("medicines.title") },
  ];

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <span className="hero-blob b1" aria-hidden="true" />
        <span className="hero-blob b2" aria-hidden="true" />

        <div className="hero-copy">
          <span className="hero-eyebrow">
            <span className="dot" aria-hidden="true" />
            {t("landing.eyebrow")}
          </span>

          <h1 className="hero-title">
            <span className="accent">{t("landing.heroTitle")}</span>
          </h1>

          <p className="hero-sub">{t("landing.heroSubtitle")}</p>

          <div className="hero-cta">
            <Link to="/symptom-checker" className="btn btn-primary">
              {t("landing.checkSymptoms")}
              <ArrowRight size={18} />
            </Link>
            <Link to="/doctors" className="btn btn-outline">
              {t("doctors.title")}
            </Link>
            <Link to="/signup" className="btn btn-outline">
              {t("landing.getStarted")}
            </Link>
          </div>

          <ul className="hero-trust">
            <li>
              <CheckCircle size={17} /> {t("landing.trust1")}
            </li>
            <li>
              <CheckCircle size={17} /> {t("landing.trust2")}
            </li>
            <li>
              <CheckCircle size={17} /> {t("landing.trust3")}
            </li>
          </ul>
        </div>

        <div className="hero-art">
          <div className="mock-card">
            <div className="mock-head">
              <span className="mock-avatar">
                <Doctor size={22} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="mock-name">NabhaCure</div>
                <div className="mock-role">{t("landing.tagline")}</div>
              </div>
            </div>
            <div className="mock-divider" />
            {previewRows.map((row) => (
              <div className="mock-row" key={row.label}>
                <span className="mock-ic">{row.icon}</span>
                <span className="mock-label">{row.label}</span>
                <ArrowRight size={16} className="mock-arrow" />
              </div>
            ))}
          </div>

          <div className="mock-chip one">
            <span className="mock-ic">
              <Shield size={16} />
            </span>
            {t("landing.trust3")}
          </div>
          <div className="mock-chip two">
            <span className="mock-ic">
              <Clock size={16} />
            </span>
            {t("landing.statAccess")}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="stat-strip">
        <div className="stat-card">
          <div className="stat-value">3</div>
          <div className="stat-label">{t("landing.statLanguages")}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">5</div>
          <div className="stat-label">{t("landing.statServices")}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">24/7</div>
          <div className="stat-label">{t("landing.statAccess")}</div>
        </div>
      </section>

      {/* Features */}
      <section>
        <div className="section-head">
          <span className="section-eyebrow">{t("landing.tagline")}</span>
          <h2 className="section-title">{t("landing.featuresTitle")}</h2>
          <p className="section-sub">{t("landing.featuresSub")}</p>
        </div>

        <div className="feature-grid">
          {features.map((f) =>
            f.to ? (
              <Link to={f.to} className="feature-card" key={f.title}>
                <div className="icon-badge">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                <span className="feature-more">
                  {t("common.learnMore")} <ArrowRight size={15} />
                </span>
              </Link>
            ) : (
              <div className="feature-card" key={f.title}>
                <div className="icon-badge">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            )
          )}
        </div>
      </section>

      {/* How it works */}
      <section>
        <div className="section-head">
          <h2 className="section-title">{t("landing.howTitle")}</h2>
          <p className="section-sub">{t("landing.howSub")}</p>
        </div>

        <div className="steps-grid">
          {steps.map((s, i) => (
            <div className="step-card" key={s.title}>
              <div className="step-num">{i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section>
        <div className="section-head">
          <h2 className="section-title">{t("landing.rolesTitle")}</h2>
        </div>

        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          {roles.map((r) => (
            <div className="card lift" key={r.title}>
              <div className="icon-badge">{r.icon}</div>
              <h3 style={{ marginTop: "14px" }}>{r.title}</h3>
              <p className="text-muted" style={{ margin: "10px 0 18px" }}>
                {r.desc}
              </p>
              <Link to={r.to} className="btn btn-outline btn-sm">
                {t("landing.getStarted")}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Emergency */}
      <section className="emergency-card">
        <div className="icon-badge icon-badge-danger" style={{ width: 52, height: 52 }}>
          <Ambulance size={26} />
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <h3 style={{ color: "var(--danger)" }}>{t("landing.emergency")}</h3>
          <p style={{ margin: "4px 0" }}>{t("landing.emergencyDesc")}</p>
          <p className="text-muted" style={{ fontSize: "0.9rem" }}>
            {t("landing.forHeart")}
          </p>
        </div>
        <a href="tel:112" className="btn btn-danger" style={{ whiteSpace: "nowrap" }}>
          {t("landing.callEmergency")} (112)
        </a>
      </section>

      <Disclaimer>
        {t("symptom.disclaimer")} {t("medicines.notVerified")}
      </Disclaimer>
    </div>
  );
}
