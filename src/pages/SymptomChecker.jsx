import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import { Mic, StopSquare, ArrowRight } from "../components/Icons";
import { analyzeSymptoms } from "../data/symptomRules";
import { api } from "../services/api";
import {
  isSpeechRecognitionSupported,
  startSpeechRecognition,
  stopSpeechRecognition,
  getSpeechCode,
} from "../services/speech";

// Used to keep the urgency from ever being downgraded by the AI response.
const URGENCY_RANK = { low: 0, medium: 1, high: 2 };

export default function SymptomChecker() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [editing, setEditing] = useState(false);
  const [voiceCaptured, setVoiceCaptured] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  // Text that was already committed before the current recognition started.
  const baseTextRef = useRef("");
  // True once any voice input has been captured (recorded with the result).
  const usedVoiceRef = useRef(false);
  // Set on recognition error so onEnd does not auto-submit a failed attempt.
  const erroredRef = useRef(false);
  const autoSubmitTimer = useRef(null);

  const supported = isSpeechRecognitionSupported();

  useEffect(() => () => window.clearTimeout(autoSubmitTimer.current), []);

  /**
   * Analyze the text and move to the next step.
   * Local rules give a multilingual base instantly; the backend AI service then
   * refines urgency + guidance for the active language. If the AI wants to ask
   * a few clarifying questions first, we hand off to the follow-up page.
   */
  const runAnalysis = async (raw) => {
    const value = String(raw || "").trim();
    if (!value) return;

    const local = analyzeSymptoms(value);
    const base = {
      urgency: local.urgency,
      nextSteps: local.nextSteps,
      doctor: local.doctor,
      source: "local",
    };

    let ai = null;
    try {
      ai = await api.analyzeSymptoms({ symptoms: value, language: lang });
    } catch {
      // Backend unreachable — the local rules below are already good enough.
    }

    if (ai) {
      // Safety: never downgrade the local urgency — only match or escalate it.
      if (ai.urgency && (URGENCY_RANK[ai.urgency] ?? 0) >= (URGENCY_RANK[base.urgency] ?? 0)) {
        base.urgency = ai.urgency;
      }
      if (ai.mode) base.source = ai.mode; // "mock" | "live" | "fallback"
      if (ai.nextSteps) base.nextSteps = { ...base.nextSteps, [lang]: ai.nextSteps };
      if (ai.doctorRec) base.doctor = { ...base.doctor, [lang]: ai.doctorRec };
      if (ai.aiSummary) base.aiSummary = ai.aiSummary;
    }

    const payload = { text: value, ...base, lang, voice: usedVoiceRef.current };

    // The AI wants a couple of clarifying questions before the final answer.
    if (ai?.status === "needs_more_info" && ai.questions?.length) {
      sessionStorage.setItem("symptom_pending", JSON.stringify({ ...payload, questions: ai.questions }));
      navigate("/ai-followup");
      return;
    }

    // pass to result page via sessionStorage (frontend only)
    sessionStorage.setItem("symptom_result", JSON.stringify(payload));
    navigate("/ai-result");
  };

  const handleVoice = () => {
    setVoiceError("");
    if (listening) {
      stopSpeechRecognition();
      setListening(false);
      return;
    }
    if (!supported) {
      setVoiceError(t("symptom.micUnsupported"));
      return;
    }
    baseTextRef.current = text.trim();
    erroredRef.current = false;
    setListening(true);
    startSpeechRecognition({
      lang: getSpeechCode(lang),
      // finalText: recognized phrase ready to commit; interimText: live preview.
      onResult: (finalText, interimText) => {
        const base = baseTextRef.current;
        if (finalText) {
          const committed = finalText.trim();
          const next = base ? `${base} ${committed}` : committed;
          baseTextRef.current = next;
          setText(next);
          usedVoiceRef.current = true;
          setVoiceCaptured(true);
          setEditing(true);
        } else if (interimText) {
          const preview = interimText.trim();
          setText(base ? `${base} ${preview}` : preview);
        }
      },
      onError: (err) => {
        erroredRef.current = true;
        setListening(false);
        const type = err?.type || "error";
        if (type === "aborted") return; // user stopped the mic deliberately
        if (
          type === "not-allowed" ||
          type === "service-not-allowed" ||
          type === "permission-denied"
        ) {
          setVoiceError(t("symptom.micBlocked"));
        } else if (type === "audio-capture") {
          setVoiceError(t("symptom.micNoDevice"));
        } else if (type === "no-speech") {
          setVoiceError(t("symptom.micNoSpeech"));
        } else if (type === "network") {
          setVoiceError(t("symptom.micNetwork"));
        } else {
          setVoiceError(t("symptom.micUnsupported"));
        }
      },
      onEnd: () => {
        setListening(false);
        if (erroredRef.current) return;
        // Nothing was recognised (silence/timeout) — tell the user instead of
        // silently doing nothing, which looks like the mic "didn't hear".
        if (!usedVoiceRef.current) {
          setVoiceError(t("symptom.micNotHeard"));
          return;
        }
        // Voice finished (a pause, or the user pressed Stop). Show the safety
        // guidance automatically so the Submit button is never needed.
        setAnalysing(true);
        // Small delay lets the browser deliver the final transcript first.
        autoSubmitTimer.current = window.setTimeout(() => {
          runAnalysis(baseTextRef.current);
        }, 550);
      },
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() || analysing) return;
    setAnalysing(true);
    runAnalysis(text);
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <h1 style={{ marginBottom: "8px" }}>{t("symptom.title")}</h1>
      <p className="text-muted" style={{ marginBottom: "20px" }}>{t("symptom.subtitle")}</p>

      <Disclaimer>{t("symptom.disclaimer")}</Disclaimer>

      {voiceError && <div className="alert alert-warning">{voiceError}</div>}
      {listening && (
        <div className="alert alert-info">
          <Mic size={16} /> <span>{t("symptom.listening")}</span>
        </div>
      )}
      {analysing && (
        <div className="alert alert-info">{t("symptom.analysing")}</div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <div className="form-group">
          <label className="form-label" htmlFor="symptoms">{t("symptom.title")}</label>
          <textarea
            id="symptoms"
            className="form-control"
            value={text}
            onChange={(e) => { setText(e.target.value); setEditing(true); }}
            placeholder={t("symptom.placeholder")}
            rows={5}
            disabled={analysing}
          />
        </div>

        {voiceCaptured ? (
          <p className="text-muted" style={{ fontSize: "0.85rem" }}>{t("symptom.voiceAutoHint")}</p>
        ) : (
          editing && <p className="text-muted" style={{ fontSize: "0.85rem" }}>{t("symptom.editing")}</p>
        )}

        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleVoice}
            disabled={analysing}
          >
            {listening ? (
              <>
                <StopSquare size={14} /> {t("symptom.voiceStop")}
              </>
            ) : (
              <>
                <Mic size={16} /> {t("symptom.voiceInput")}
              </>
            )}
          </button>
          <button type="submit" className="btn btn-primary" disabled={!text.trim() || analysing}>
            {t("common.submit")} <ArrowRight size={15} />
          </button>
        </div>
      </form>

      {!supported && (
        <p className="text-muted" style={{ fontSize: "0.85rem", marginTop: "12px" }}>
          {t("symptom.micUnsupported")}
        </p>
      )}
    </div>
  );
}
