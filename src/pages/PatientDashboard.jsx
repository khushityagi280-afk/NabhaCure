import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, Empty, Disclaimer } from "../components/StateUI";
import { Hand, Stethoscope, Doctor, Pill, Settings, Calendar, Phone } from "../components/Icons";
import { api } from "../services/api";

export default function PatientDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAppointments().then((a) => {
      setAppointments(a.slice(0, 5));
      setLoading(false);
    });
  }, []);

  return (
    <div>
      <div className="card" style={{ background: "var(--primary-soft)" }}>
        <h1 style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span>{t("dash.welcome")}, {user?.name || "Patient"}</span>
          <Hand size={22} style={{ color: "var(--primary)" }} />
        </h1>
        <p className="text-muted">{t("landing.tagline")}</p>
      </div>

      <Disclaimer>{t("dash.demoNote")}</Disclaimer>

      {/* Quick actions */}
      <div className="grid mt-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <Link to="/symptom-checker" className="card" style={{ color: "inherit", textAlign: "center" }}>
          <div className="icon-badge"><Stethoscope size={24} /></div>
          <h3 style={{ fontSize: "1rem", marginTop: "10px" }}>{t("dash.symptomCheck")}</h3>
        </Link>
        <Link to="/doctors" className="card" style={{ color: "inherit", textAlign: "center" }}>
          <div className="icon-badge"><Doctor size={24} /></div>
          <h3 style={{ fontSize: "1rem", marginTop: "10px" }}>{t("dash.findDoctor")}</h3>
        </Link>
        <Link to="/medicines" className="card" style={{ color: "inherit", textAlign: "center" }}>
          <div className="icon-badge"><Pill size={24} /></div>
          <h3 style={{ fontSize: "1rem", marginTop: "10px" }}>{t("dash.findMedicine")}</h3>
        </Link>
        <Link to="/profile" className="card" style={{ color: "inherit", textAlign: "center" }}>
          <div className="icon-badge"><Settings size={24} /></div>
          <h3 style={{ fontSize: "1rem", marginTop: "10px" }}>{t("nav.profile")}</h3>
        </Link>
      </div>

      {/* Upcoming appointments */}
      <div className="card mt-2">
        <div className="d-flex justify-between align-center">
          <h3>{t("dash.upcomingAppointments")}</h3>
          <Link to="/appointments" className="btn btn-outline btn-sm">{t("common.viewAll")}</Link>
        </div>
        {loading ? (
          <Loading />
        ) : appointments.length === 0 ? (
          <Empty text={t("appointment.noAppointments")} icon={<Calendar size={28} />} />
        ) : (
          <div className="grid mt-1" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {appointments.map((a) => (
              <div key={a.id} className="card" style={{ border: "1px solid var(--border)" }}>
                <strong>{a.doctorName}</strong>
                <p className="text-muted" style={{ fontSize: "0.85rem" }}>{a.specialization}</p>
                <p style={{ fontSize: "0.9rem" }}>{a.date} · {a.slot}</p>
                <p>
                  <span className={`badge ${a.status === "confirmed" ? "badge-low" : a.status === "pending" ? "badge-medium" : "badge-high"}`}>
                    {t(`appointment.status${a.status.charAt(0).toUpperCase() + a.status.slice(1)}`)}
                  </span>
                </p>
                {a.status === "confirmed" && (a.consultType === "video" || a.consultType === "audio") && (
                  <Link to={`/consultation/${a.doctorId}?type=${a.consultType}&appt=${encodeURIComponent(a.trackingId)}`} className="btn btn-primary btn-sm mt-1">
                    <Phone size={15} /> {t("appointment.joinCall")}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
