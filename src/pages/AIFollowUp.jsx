import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { Disclaimer } from "../components/StateUI";
import { ArrowRight } from "../components/Icons";
import { api } from "../services/api";

// Used to keep the urgency from ever being downgraded by the refined answer.
const URGENCY_RANK = { low: 0, medium: 1, high: 2 };

/**
 * AI follow-up step. The AI asked a few clarifying questions after the initial
 * symptom check; the answers are sent back so the final guidance is more accurate.
 */
export default function AIFollowUp() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [pending, setPending] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("symptom_pending");
    if (!raw) {
      navigate("/symptom-checker");
      return;
    }
    try {
      setPending(JSON.parse(raw));
    } catch {
      navigate("/symptom-checker");
    }
  }, [navigate]);

  if (!pending) return null;

  const questions = pending.questions || [];
  const allAnswered = questions.every((q) => answers[q.id]);

  const finish = (payload) => {
    sessionStorage.setItem("symptom_result", JSON.stringify(payload));
    sessionStorage.removeItem("symptom_pending");
    navigate("/ai-result");
  };

  const basePayload = () => ({
    text: pending.text,
    urgency: pending.urgency,
    nextSteps: pending.nextSteps,
    doctor: pending.doctor,
    source: pending.source,
    aiSummary: pending.aiSummary,
    lang,
    voice: pending.voice,
  });

  const handleSkip = () => finish(basePayload());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allAnswered || submitting) return;
    setSubmitting(true);

    const answerList = questions.map((q) => ({ id: q.id, value: answers[q.id] }));

    let refined = null;
    try {
      refined = await api.analyzeSymptoms({ symptoms: pending.text, language: lang, answers: answerList });
    } catch {
      // Backend unreachable — keep the initial assessment.
    }

    const payload = basePayload();
    if (refined) {
      // Safety: never downgrade the initial urgency — only match or escalate it.
      if (refined.urgency && (URGENCY_RANK[refined.urgency] ?? 0) >= (URGENCY_RANK[payload.urgency] ?? 0)) {
        payload.urgency = refined.urgency;
      }
      if (refined.nextSteps) payload.nextSteps = { ...payload.nextSteps, [lang]: refined.nextSteps };
      if (refined.doctorRec) payload.doctor = { ...payload.doctor, [lang]: refined.doctorRec };
      if (refined.mode) payload.source = refined.mode;
      if (refined.aiSummary) payload.aiSummary = refined.aiSummary;
    }

    finish(payload);
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <h1 style={{ marginBottom: "8px" }}>{t("symptom.followTitle")}</h1>
      <p className="text-muted" style={{ marginBottom: "20px" }}>{t("symptom.followSubtitle")}</p>

      <Disclaimer>{t("symptom.disclaimer")}</Disclaimer>

      <div className="card mt-2">
        <p className="text-muted" style={{ fontSize: "0.8rem", marginBottom: "4px" }}>
          {t("symptom.followYourSymptoms")}
        </p>
        <p>{pending.text}</p>
      </div>

      <form onSubmit={handleSubmit}>
        {questions.map((q) => (
          <div className="card mt-2" key={q.id}>
            <h3 style={{ fontSize: "1.05rem" }}>{q.text}</h3>
            <div className="d-flex gap-2 flex-wrap mt-1">
              {q.options.map((o) => (
                <button
                  type="button"
                  key={o.value}
                  className={`btn btn-sm ${answers[q.id] === o.value ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.value }))}
                  disabled={submitting}
                  aria-pressed={answers[q.id] === o.value}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="d-flex gap-2 flex-wrap mt-2">
          <button type="submit" className="btn btn-primary" disabled={!allAnswered || submitting}>
            {submitting ? t("symptom.analysing") : t("symptom.followSubmit")} <ArrowRight size={15} />
          </button>
          <button type="button" className="btn btn-outline" onClick={handleSkip} disabled={submitting}>
            {t("symptom.followSkip")}
          </button>
        </div>
        {!allAnswered && (
          <p className="text-muted mt-1" style={{ fontSize: "0.85rem" }}>{t("symptom.followHint")}</p>
        )}
      </form>
    </div>
  );
}
