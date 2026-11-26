import { Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Star, Mic, Video } from "./Icons";

export default function DoctorCard({ doctor, compact = false }) {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleCall = (type) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/consultation/${doctor.id}?type=${type}` } });
      return;
    }
    navigate(`/consultation/${doctor.id}?type=${type}`);
  };

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div className="d-flex align-center gap-2">
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: "50%",
            background: "var(--primary-soft)",
            color: "var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: "1.3rem",
            flexShrink: 0,
          }}
        >
          {doctor.name.charAt(0)}
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ fontSize: "1.05rem" }}>{doctor.name}</h3>
          <p className="text-muted" style={{ fontSize: "0.85rem" }}>
            {doctor.specialization} · {doctor.experience} {t("doctors.yearsExp")}
          </p>
        </div>
        <span className="badge badge-info">
          <Star size={12} style={{ color: "#F0A500" }} /> {doctor.rating}
        </span>
      </div>

      {!compact && (
        <>
          <p style={{ fontSize: "0.9rem" }}>
            <strong>{t("doctors.clinic")}:</strong> {doctor.clinic}, {doctor.city}
          </p>
          <p style={{ fontSize: "0.85rem" }} className="text-muted">
            {doctor.about}
          </p>
          <div className="d-flex gap-1 flex-wrap">
            {doctor.distance !== null && doctor.distance !== undefined && (
              <span className="badge badge-info">
                {t("doctors.distance")}: {doctor.distance} km
              </span>
            )}
            {doctor.consultTypes.includes("video") && (
              <span className="badge badge-info">{t("appointment.videoCall")}</span>
            )}
            {doctor.consultTypes.includes("in-clinic") && (
              <span className="badge badge-info">{t("appointment.inClinic")}</span>
            )}
          </div>
        </>
      )}

      <div className="d-flex gap-1 flex-wrap mt-1">
        <Link to={`/doctors/${doctor.id}`} className="btn btn-outline btn-sm">
          {t("doctors.profile")}
        </Link>
        <Link to={`/book-appointment/${doctor.id}`} className="btn btn-primary btn-sm">
          {t("doctors.bookAppointment")}
        </Link>
        <button className="btn btn-ghost btn-sm" onClick={() => handleCall("audio")} title={t("doctors.audioCall")}>
          <Mic size={16} /> {t("doctors.audioCall")}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleCall("video")} title={t("doctors.videoCall")}>
          <Video size={16} /> {t("doctors.videoCall")}
        </button>
      </div>
    </div>
  );
}
