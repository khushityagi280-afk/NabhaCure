import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, Empty, Disclaimer } from "../components/StateUI";
import { Hand, Inbox, Calendar, Phone } from "../components/Icons";
import { api } from "../services/api";

export default function DoctorDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availability, setAvailability] = useState({
    mon: true, tue: true, wed: true, thu: true, fri: true, sat: false, sun: false,
  });
  const [slots, setSlots] = useState({ start: "09:00", end: "17:00" });
  const [saved, setSaved] = useState(false);
  const [keptPending, setKeptPending] = useState({});

  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const dayLabels = useMemo(() => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], []);

  const load = () => {
    setLoading(true);
    api.getAppointments({ all: true }).then((a) => {
      setAppointments(a);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const requests = appointments.filter((a) => a.status === "pending");
  const confirmed = appointments.filter((a) => a.status === "confirmed");

  // Doctor accepts a request (patient can then call), rejects it, or leaves it pending.
  const handleStatus = async (id, status) => {
    await api.updateAppointmentStatus(id, status);
    load();
  };

  const handleKeepPending = (id) => {
    setKeptPending((prev) => ({ ...prev, [id]: true }));
  };

  const canCall = (a) => a.consultType === "video" || a.consultType === "audio";
  const consultLabel = (c) =>
    t(`appointment.${c === "in-clinic" ? "inClinic" : c === "video" ? "videoCall" : "audioCall"}`);

  const totalThisWeek = appointments.length;
  const completed = confirmed.length;
  const pending = requests.length;

  return (
    <div>
      <div className="card" style={{ background: "var(--primary-soft)" }}>
        <h1 style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span>{t("dash.welcome")}, {user?.name || "Doctor"}</span>
          <Hand size={22} style={{ color: "var(--primary)" }} />
        </h1>
        <p className="text-muted">{t("dash.consultationOverview")}</p>
      </div>

      <Disclaimer>{t("dash.demoNote")}</Disclaimer>

      {/* Stats */}
      <div className="grid mt-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
        <div className="card text-center">
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--primary)" }}>{totalThisWeek}</div>
          <p className="text-muted">{t("dash.consultationOverview")}</p>
        </div>
        <div className="card text-center">
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--success)" }}>{completed}</div>
          <p className="text-muted">{t("dash.confirmedAppointments")}</p>
        </div>
        <div className="card text-center">
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--warning)" }}>{pending}</div>
          <p className="text-muted">{t("dash.appointmentRequests")}</p>
        </div>
      </div>

      {/* Appointment requests — accept so the patient can call */}
      <div className="card mt-2">
        <h3>{t("dash.appointmentRequests")}</h3>
        {loading ? (
          <Loading />
        ) : requests.length === 0 ? (
          <Empty text={t("dash.noRequests")} icon={<Inbox size={28} />} />
        ) : (
          <div className="grid mt-1" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {requests.map((r) => (
              <div key={r.id} className="card" style={{ border: "1px solid var(--border)" }}>
                <strong>{r.patientName || t("receipt.patient")}</strong>
                <p className="text-muted" style={{ fontSize: "0.85rem" }}>{r.trackingId}</p>
                {/* Which doctor the patient booked with */}
                <p style={{ fontSize: "0.85rem" }}>
                  {t("dash.consultingDoctor")}: <strong>{r.doctorName}</strong>
                </p>
                {/* Patient details */}
                <p style={{ fontSize: "0.85rem" }}>
                  {t("appointment.phone")}: {r.patientPhone || "—"}
                </p>
                <p style={{ fontSize: "0.85rem" }}>
                  {t("appointment.age")}: {r.patientAge ?? "—"}
                </p>
                <p style={{ fontSize: "0.9rem" }}>{r.date} · {r.slot}</p>
                <p style={{ fontSize: "0.85rem" }} className="text-muted">{consultLabel(r.consultType)}</p>
                <div className="d-flex gap-1 mt-1" style={{ flexWrap: "wrap" }}>
                  <button className="btn btn-primary btn-sm" onClick={() => handleStatus(r.id, "confirmed")}>
                    {t("dash.accept")}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleStatus(r.id, "cancelled")}>
                    {t("dash.reject")}
                  </button>
                  <button className="btn btn-outline btn-sm" onClick={() => handleKeepPending(r.id)}>
                    {t("dash.keepPending")}
                  </button>
                </div>
                {keptPending[r.id] && (
                  <p className="text-muted" style={{ fontSize: "0.8rem", marginTop: "6px" }}>
                    {t("dash.leftPending")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmed appointments — doctor can join the call */}
      <div className="card mt-2">
        <h3>{t("dash.confirmedAppointments")}</h3>
        {loading ? (
          <Loading />
        ) : confirmed.length === 0 ? (
          <Empty text={t("dash.noAccepted")} icon={<Calendar size={28} />} />
        ) : (
          <div className="grid mt-1" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {confirmed.map((a) => (
              <div key={a.id} className="card" style={{ border: "1px solid var(--border)" }}>
                <strong>{a.patientName || t("receipt.patient")}</strong>
                <p className="text-muted" style={{ fontSize: "0.85rem" }}>{a.trackingId}</p>
                <p style={{ fontSize: "0.85rem" }}>
                  {t("dash.consultingDoctor")}: <strong>{a.doctorName}</strong>
                </p>
                <p style={{ fontSize: "0.9rem" }}>{a.date} · {a.slot}</p>
                <p style={{ fontSize: "0.85rem" }} className="text-muted">{consultLabel(a.consultType)}</p>
                {canCall(a) && (
                  <Link
                    to={`/consultation/${a.doctorId}?type=${a.consultType}&appt=${encodeURIComponent(a.trackingId)}`}
                    className="btn btn-primary btn-sm mt-1"
                  >
                    <Phone size={15} /> {t("dash.joinCall")}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Availability */}
      <div className="card mt-2">
        <h3>{t("dash.setAvailability")}</h3>
        <div className="d-flex gap-1 flex-wrap mt-1">
          {days.map((d, i) => (
            <button
              key={d}
              className={`btn btn-sm ${availability[d] ? "btn-primary" : "btn-outline"}`}
              onClick={() => { setAvailability({ ...availability, [d]: !availability[d] }); setSaved(false); }}
            >
              {dayLabels[i]}
            </button>
          ))}
        </div>
        <div className="d-flex gap-2 mt-2" style={{ flexWrap: "wrap" }}>
          <div>
            <label className="form-label">Start</label>
            <input type="time" className="form-control" value={slots.start} onChange={(e) => { setSlots({ ...slots, start: e.target.value }); setSaved(false); }} />
          </div>
          <div>
            <label className="form-label">End</label>
            <input type="time" className="form-control" value={slots.end} onChange={(e) => { setSlots({ ...slots, end: e.target.value }); setSaved(false); }} />
          </div>
          <div style={{ alignSelf: "flex-end" }}>
            <button className="btn btn-primary" onClick={() => setSaved(true)}>{t("common.save")}</button>
          </div>
        </div>
        {saved && <div className="alert alert-success mt-1">{t("profileSettings.saved")}</div>}
      </div>
    </div>
  );
}
