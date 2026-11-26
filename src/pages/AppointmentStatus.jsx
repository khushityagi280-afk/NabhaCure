import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, Empty, Disclaimer } from "../components/StateUI";
import { Calendar, Phone } from "../components/Icons";
import { api } from "../services/api";

export default function AppointmentStatus() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.getAppointments().then((a) => {
      setAppointments(a);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id) => {
    await api.cancelAppointment(id);
    load();
  };

  return (
    <div>
      <h1 style={{ marginBottom: "8px" }}>{t("appointment.status")}</h1>
      <Disclaimer>{t("appointment.demoNote")}</Disclaimer>

      {loading ? (
        <Loading />
      ) : appointments.length === 0 ? (
        <Empty text={t("appointment.noAppointments")} icon={<Calendar size={28} />} />
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
          {appointments.map((a) => (
            <div key={a.id} className="card">
              <h3>{a.doctorName}</h3>
              <p className="text-muted">{a.specialization} · {a.clinic}</p>
              <p><strong>{t("appointment.date")}:</strong> {a.date}</p>
              <p><strong>{t("appointment.slot")}:</strong> {a.slot}</p>
              <p>
                <strong>{t("appointment.consultType")}:</strong>{" "}
                {t(`appointment.${a.consultType === "in-clinic" ? "inClinic" : a.consultType === "video" ? "videoCall" : "audioCall"}`)}
              </p>
              <p>
                <span className={`badge ${a.status === "confirmed" ? "badge-low" : a.status === "pending" ? "badge-medium" : "badge-high"}`}>
                  {t(`appointment.status${a.status.charAt(0).toUpperCase() + a.status.slice(1)}`)}
                </span>
              </p>

              {a.status === "pending" && (
                <p className="text-muted" style={{ fontSize: "0.85rem" }}>{t("appointment.awaitingAcceptance")}</p>
              )}

              {/* A call is possible only after the doctor accepts the request */}
              {a.status === "confirmed" && (a.consultType === "video" || a.consultType === "audio") && (
                <Link
                  to={`/consultation/${a.doctorId}?type=${a.consultType}&appt=${encodeURIComponent(a.trackingId)}`}
                  className="btn btn-primary btn-sm mt-1"
                >
                  <Phone size={15} /> {t("appointment.joinCall")}
                </Link>
              )}

              {a.status !== "cancelled" && (
                <button className="btn btn-danger btn-sm mt-1" onClick={() => handleCancel(a.id)}>
                  {t("appointment.cancel")}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-2">
        <Link to="/doctors" className="btn btn-outline btn-sm">{t("doctors.title")}</Link>
      </div>
    </div>
  );
}
