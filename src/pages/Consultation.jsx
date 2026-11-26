import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, ErrorState, Disclaimer } from "../components/StateUI";
import { ArrowLeft, AlertTriangle, PhoneOff } from "../components/Icons";
import { api } from "../services/api";

// Jitsi Meet instance used for video/audio consultation.
// Point this at a self-hosted deployment via VITE_JITSI_DOMAIN if needed.
const JITSI_DOMAIN = import.meta.env.VITE_JITSI_DOMAIN || "meet.jit.si";

// The Jitsi External API script is fetched once and reused across mounts.
let jitsiScriptPromise = null;
function loadJitsiScript() {
  if (window.JitsiMeetExternalAPI) return Promise.resolve();
  if (!jitsiScriptPromise) {
    jitsiScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://${JITSI_DOMAIN}/external_api.js`;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        jitsiScriptPromise = null;
        reject(new Error("jitsi-load-failed"));
      };
      document.head.appendChild(script);
    });
  }
  return jitsiScriptPromise;
}

// Patient and doctor must join the same room for a given appointment.
function buildRoom(doctorId, appointmentId) {
  return `NabhaCure-${doctorId}${appointmentId ? `-${appointmentId}` : ""}`;
}

export default function Consultation() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const type = params.get("type") || "video";
  const appointmentId = params.get("appt") || "";
  const isAudio = type === "audio";
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [callError, setCallError] = useState("");
  const [connected, setConnected] = useState(false);

  const containerRef = useRef(null);
  const apiRef = useRef(null);
  const startedRef = useRef(false);
  // Latest values for the dependency-light Jitsi effect below.
  const ctxRef = useRef({ t, user, isAudio });
  ctxRef.current = { t, user, isAudio };

  const room = buildRoom(id, appointmentId);
  const backTo = `/consultation/${id}?type=${type}${appointmentId ? `&appt=${appointmentId}` : ""}`;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: backTo } });
      return;
    }
    api
      .getDoctor(id)
      .then((d) => (d ? setDoctor(d) : setError(t("common.noData"))))
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, navigate, t, backTo]);

  // Initialise the Jitsi meeting once the doctor is known (and dispose on leave).
  useEffect(() => {
    if (!doctor || startedRef.current) return;
    startedRef.current = true;
    let cancelled = false;

    loadJitsiScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.JitsiMeetExternalAPI) return;
        const current = ctxRef.current;
        const api = new window.JitsiMeetExternalAPI(JITSI_DOMAIN, {
          roomName: room,
          parentNode: containerRef.current,
          width: "100%",
          height: 420,
          userInfo: { displayName: current.user?.name || current.t("consultation.guest") },
          configOverwrite: {
            prejoinPageEnabled: true,
            startWithVideoMuted: current.isAudio,
          },
          interfaceConfigOverwrite: {
            MOBILE_APP_PROMO: false,
            SHOW_JITSI_WATERMARK: false,
          },
        });
        api.addListener("videoConferenceJoined", () => setConnected(true));
        api.addListener("videoConferenceLeft", () => navigate(-1));
        api.addListener("readyToClose", () => navigate(-1));
        apiRef.current = api;
      })
      .catch(() => setCallError(ctxRef.current.t("consultation.loadError")));

    return () => {
      cancelled = true;
      if (apiRef.current) {
        apiRef.current.dispose();
        apiRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor, room]);

  const endCall = () => {
    if (apiRef.current) {
      apiRef.current.dispose();
      apiRef.current = null;
    }
    navigate(-1);
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!doctor) return null;

  return (
    <div>
      <Link to={`/doctors/${id}`} className="btn btn-ghost btn-sm" style={{ padding: 0 }}>
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>

      <div className="card mt-1" style={{ textAlign: "center" }}>
        <h2>
          {t("consultation.title")} — {isAudio ? t("consultation.audioCall") : t("consultation.videoCall")}
        </h2>
        <p className="text-muted">{doctor.name} · {doctor.specialization}</p>
        <p className="text-muted" style={{ fontSize: "0.8rem" }}>
          {t("consultation.room")}: <strong>{room}</strong>
        </p>
      </div>

      <div className="card mt-2" style={{ padding: 0, overflow: "hidden", background: "#111" }}>
        {callError ? (
          <div style={{ color: "#fff", textAlign: "center", padding: "60px 16px" }}>
            <AlertTriangle size={40} style={{ margin: "0 auto 12px", color: "#F8B400" }} />
            <p>{callError}</p>
          </div>
        ) : (
          <div ref={containerRef} style={{ width: "100%", minHeight: 420 }} />
        )}
      </div>

      {!callError && !connected && (
        <p className="text-muted mt-1" style={{ textAlign: "center", fontSize: "0.85rem" }}>
          {t("consultation.connecting")}
        </p>
      )}

      <div className="d-flex gap-2 flex-wrap mt-2" style={{ justifyContent: "center" }}>
        <button className="btn btn-danger" onClick={endCall}>
          <PhoneOff size={16} /> {t("consultation.end")}
        </button>
      </div>

      <Disclaimer>{t("consultation.demoNote")}</Disclaimer>
    </div>
  );
}
