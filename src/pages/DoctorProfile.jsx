import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, ErrorState, Disclaimer } from "../components/StateUI";
import { ArrowLeft, Star, Mic, Video } from "../components/Icons";
import { api } from "../services/api";

export default function DoctorProfile() {
  const { id } = useParams();
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .getDoctor(id)
      .then((d) => {
        if (!d) setError(t("common.noData"));
        else setDoctor(d);
      })
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [id, t]);

  const handleCall = (type) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/consultation/${id}?type=${type}` } });
      return;
    }
    navigate(`/consultation/${id}?type=${type}`);
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!doctor) return null;

  return (
    <div>
      <Link to="/doctors" className="btn btn-ghost btn-sm" style={{ padding: 0 }}>
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>

      <div className="card mt-1">
        <div className="d-flex gap-2 align-center" style={{ flexWrap: "wrap" }}>
          <div
            style={{
              width: 80, height: 80, borderRadius: "50%",
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 700, fontSize: "2rem",
            }}
          >
            {doctor.name.charAt(0)}
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: "1.5rem" }}>{doctor.name}</h1>
            <p className="text-muted d-flex align-center gap-1" style={{ flexWrap: "wrap" }}>
              <span>{doctor.specialization} · {doctor.experience} {t("doctors.yearsExp")} ·</span>
              <Star size={13} style={{ color: "#F0A500" }} /> <span>{doctor.rating}</span>
            </p>
            <p><strong>{t("doctors.clinic")}:</strong> {doctor.clinic}, {doctor.city} ({doctor.pin})</p>
          </div>
        </div>
      </div>

      <Disclaimer>{t("doctors.demoNote")}</Disclaimer>

      <div className="grid mt-2" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <div className="card">
          <h3>{t("profile.about")}</h3>
          <p className="mt-1">{doctor.about}</p>
          <h3 className="mt-2">{t("profile.education")}</h3>
          <p className="mt-1">{doctor.education}</p>
          <h3 className="mt-2">{t("profile.languages")}</h3>
          <p className="mt-1">{doctor.languages.join(", ")}</p>
        </div>

        <div className="card">
          <h3>{t("profile.fees")}</h3>
          <p className="mt-1" style={{ fontSize: "1.3rem", color: "var(--primary)", fontWeight: 700 }}>
            ₹{doctor.fee}
          </p>
          <h3 className="mt-2">{t("appointment.consultType")}</h3>
          <ul className="mt-1" style={{ listStyle: "none", padding: 0 }}>
            {doctor.consultTypes.map((c) => (
              <li key={c} className="text-muted" style={{ fontSize: "0.9rem" }}>• {t(`appointment.${c === "in-clinic" ? "inClinic" : c === "video" ? "videoCall" : "audioCall"}`)}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="d-flex gap-2 flex-wrap mt-2">
        <Link to={`/book-appointment/${doctor.id}`} className="btn btn-primary">
          {t("doctors.bookAppointment")}
        </Link>
        <button className="btn btn-outline" onClick={() => handleCall("audio")}>
          <Mic size={16} /> {t("doctors.audioCall")}
        </button>
        <button className="btn btn-outline" onClick={() => handleCall("video")}>
          <Video size={16} /> {t("doctors.videoCall")}
        </button>
      </div>
    </div>
  );
}
