import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import { ArrowRight, StopSquare, Volume } from "../components/Icons";
import {
  isSpeechSynthesisSupported,
  speak,
  stopSpeaking,
  getSpeechCode,
} from "../services/speech";

// Builds the spoken summary of the assessment in the active language.
function buildSpeechText(t, lang, d) {
  const nextSteps = d.nextSteps?.[lang] || d.nextSteps?.en;
  const doctor = d.doctor?.[lang] || d.doctor?.en;
  return `${t("symptom.urgency")}: ${t(`symptom.${d.urgency}`)}. ${t("symptom.nextSteps")}: ${nextSteps}. ${t("symptom.doctorRec")}: ${doctor}`;
}

export default function AIResult() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("symptom_result");
    if (!raw) {
      navigate("/symptom-checker");
      return;
    }
    try {
      setData(JSON.parse(raw));
    } catch {
      navigate("/symptom-checker");
    }
    return () => stopSpeaking();
  }, [navigate]);

  // If the user described symptoms by voice, read the AI reply aloud automatically.
  const autoSpokenRef = useRef(false);
  useEffect(() => {
    if (!data || !data.voice || autoSpokenRef.current || !isSpeechSynthesisSupported()) return;
    autoSpokenRef.current = true;
    setSpeaking(true);
    speak(buildSpeechText(t, lang, data), { lang: getSpeechCode(lang), onEnd: () => setSpeaking(false) });
  }, [data, lang, t]);

  if (!data) return null;

  const urgency = data.urgency;
  const nextSteps = data.nextSteps?.[lang] || data.nextSteps?.en;
  const doctor = data.doctor?.[lang] || data.doctor?.en;

  const handleSpeak = () => {
    if (!isSpeechSynthesisSupported()) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(buildSpeechText(t, lang, data), { lang: getSpeechCode(lang), onEnd: () => setSpeaking(false) });
  };

  const badgeClass = urgency === "high" ? "badge-high" : urgency === "medium" ? "badge-medium" : "badge-low";

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <h1>{t("symptom.title")} — {t("common.submit")}</h1>
      <Disclaimer>{t("symptom.disclaimer")}</Disclaimer>

      <div className="card mt-2">
        <h3>{t("symptom.urgency")}</h3>
        <span className={`badge ${badgeClass}`} style={{ fontSize: "1rem", padding: "6px 14px" }}>
          {t(`symptom.${urgency}`)}
        </span>
      </div>

      <div className="card mt-2">
        <h3>{t("symptom.nextSteps")}</h3>
        <p style={{ marginTop: "8px" }}>{nextSteps}</p>
      </div>

      <div className="card mt-2">
        <h3>{t("symptom.doctorRec")}</h3>
        <p style={{ marginTop: "8px" }}>{doctor}</p>
        <Link to="/doctors" className="btn btn-outline btn-sm mt-1">
          {t("nav.findDoctors")} <ArrowRight size={15} />
        </Link>
      </div>

      <div className="d-flex gap-2 flex-wrap mt-2">
        <button className="btn btn-danger" onClick={handleSpeak}>
          {speaking ? (
            <>
              <StopSquare size={14} /> {t("symptom.stopReading")}
            </>
          ) : (
            <>
              <Volume size={16} /> {t("symptom.readAloud")}
            </>
          )}
        </button>
        <Link to="/symptom-checker" className="btn btn-outline">{t("symptom.recheck")}</Link>
      </div>

      {!isSpeechSynthesisSupported() && (
        <p className="text-muted mt-1" style={{ fontSize: "0.85rem" }}>{t("symptom.speakUnsupported")}</p>
      )}
    </div>
  );
}
