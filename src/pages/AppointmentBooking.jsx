import { useState, useEffect, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, ErrorState, Disclaimer } from "../components/StateUI";
import { ArrowLeft, AlertTriangle } from "../components/Icons";
import { api } from "../services/api";

function generateSlots() {
  const slots = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];
  return slots;
}

function generateDates(days = 7) {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      iso: d.toISOString().split("T")[0],
      label: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
    });
  }
  return dates;
}

export default function AppointmentBooking() {
  const { id } = useParams();
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [consultType, setConsultType] = useState("video");
  const [submitting, setSubmitting] = useState(false);

  // Patient details — required and printed on the receipt
  const [patientName, setPatientName] = useState(user?.name || "");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [formError, setFormError] = useState("");

  const dates = useMemo(() => generateDates(), []);
  const slots = useMemo(() => generateSlots(), []);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/book-appointment/${id}` } });
      return;
    }
    api
      .getDoctor(id)
      .then((d) => (d ? setDoctor(d) : setError(t("common.noData"))))
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, navigate, t]);

  const validate = () => {
    if (!patientName.trim()) return t("appointment.nameRequired");
    if (patientPhone.replace(/\D/g, "").length !== 10) return t("appointment.phoneInvalid");
    const ageNum = Number(patientAge);
    if (!patientAge || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) return t("appointment.ageInvalid");
    if (!date || !slot) return t("appointment.requiredNote");
    return "";
  };

  const handleConfirm = async () => {
    if (!doctor) return;
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setFormError("");
    setSubmitting(true);
    const appt = await api.createAppointment({
      doctorId: doctor.id,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      clinic: doctor.clinic,
      city: doctor.city,
      date,
      slot,
      consultType,
      amount: doctor.fee,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      patientAge: Number(patientAge),
    });
    setSubmitting(false);
    navigate(`/receipt/${appt.trackingId}`);
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!doctor) return null;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <Link to={`/doctors/${id}`} className="btn btn-ghost btn-sm" style={{ padding: 0 }}>
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>

      <div className="card mt-1">
        <h2>{t("appointment.title")}</h2>
        <p><strong>{doctor.name}</strong> — {doctor.specialization}</p>
        <p className="text-muted">{doctor.clinic}, {doctor.city}</p>
      </div>

      <Disclaimer>{t("appointment.demoNote")}</Disclaimer>

      <div className="card mt-2">
        <h3 style={{ marginBottom: "4px" }}>{t("appointment.patientDetails")}</h3>
        <p className="text-muted" style={{ fontSize: "0.85rem", marginBottom: "12px" }}>
          {t("appointment.detailsNote")}
        </p>

        <div className="form-group">
          <label className="form-label" htmlFor="pname">{t("appointment.patientName")} *</label>
          <input
            id="pname"
            className="form-control"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            placeholder={t("appointment.patientNamePlaceholder")}
          />
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <div className="form-group" style={{ flex: "1 1 200px" }}>
            <label className="form-label" htmlFor="pphone">{t("appointment.phone")} *</label>
            <input
              id="pphone"
              className="form-control"
              type="tel"
              inputMode="numeric"
              value={patientPhone}
              onChange={(e) => setPatientPhone(e.target.value)}
              placeholder={t("appointment.phonePlaceholder")}
            />
          </div>
          <div className="form-group" style={{ flex: "1 1 120px" }}>
            <label className="form-label" htmlFor="page">{t("appointment.age")} *</label>
            <input
              id="page"
              className="form-control"
              type="number"
              min="1"
              max="120"
              value={patientAge}
              onChange={(e) => setPatientAge(e.target.value)}
              placeholder={t("appointment.agePlaceholder")}
            />
          </div>
        </div>
      </div>

      <div className="card mt-2">
        <div className="form-group">
          <label className="form-label">{t("appointment.date")}</label>
          <div className="d-flex gap-1 flex-wrap">
            {dates.map((d) => (
              <button
                key={d.iso}
                type="button"
                className={`btn btn-sm ${date === d.iso ? "btn-primary" : "btn-outline"}`}
                onClick={() => setDate(d.iso)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">{t("appointment.slot")}</label>
          <div className="d-flex gap-1 flex-wrap">
            {slots.map((s) => (
              <button
                key={s}
                type="button"
                className={`btn btn-sm ${slot === s ? "btn-primary" : "btn-outline"}`}
                onClick={() => setSlot(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">{t("appointment.consultType")}</label>
          <div className="d-flex gap-2 flex-wrap">
            {doctor.consultTypes.map((c) => (
              <label key={c} className="d-flex align-center gap-1" style={{ cursor: "pointer" }}>
                <input type="radio" name="ctype" checked={consultType === c} onChange={() => setConsultType(c)} />
                {t(`appointment.${c === "in-clinic" ? "inClinic" : c === "video" ? "videoCall" : "audioCall"}`)}
              </label>
            ))}
          </div>
        </div>

        {formError && (
          <div className="alert alert-warning" role="alert">
            <AlertTriangle size={16} /> <span>{formError}</span>
          </div>
        )}

        <p className="text-muted" style={{ fontSize: "0.85rem" }}>{t("appointment.requiredNote")}</p>

        <button
          className="btn btn-primary btn-block"
          disabled={submitting}
          onClick={handleConfirm}
        >
          {submitting ? t("common.loading") : t("appointment.confirm")}
        </button>
      </div>
    </div>
  );
}
