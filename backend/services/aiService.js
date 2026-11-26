/**
 * AI symptom analysis service — mock-first.
 *
 * Wraps the rule engine ("mock" mode) and, when a provider key is configured,
 * calls an OpenAI-compatible chat completion ("live" mode).
 *
 * Three capabilities, each mock-first with a live LLM path:
 *   1. analyseSymptomsWithAI  — initial assessment
 *   2. generateFollowUpQuestions — clarifying questions to improve accuracy
 *   3. refineAssessmentWithAI — final assessment after the answers
 *
 * Modes returned: "mock" (no key), "live" (LLM replied), "fallback" (LLM failed).
 *
 * Safety: the rule engine always runs as a floor. Follow-up answers and AI
 * output can raise the urgency but can never lower it below what the keyword
 * rules detected, and they can never hide an emergency.
 */
import env from "../config/env.js";
import { assessSymptoms, composeAssessment, LANGUAGE_MAP } from "./symptomService.js";

const SEVERITY_RANK = { low: 0, medium: 1, high: 2 };
const LANGUAGE_NAMES = { en: "English", hi: "Hindi", pa: "Punjabi" };
const MAX_QUESTIONS = 3;

const ASSESSMENT_PROMPT = [
  "You are a cautious, non-diagnostic health triage assistant for a rural health app in India.",
  "You NEVER give a medical diagnosis and you NEVER prescribe medicines.",
  "You reply ONLY with a JSON object using exactly these keys:",
  '  "urgency": one of "low", "medium", "high"',
  '  "summary": a one-sentence plain-language summary of what the symptoms may indicate',
  '  "guidance": safe, general self-care / next-step advice',
  '  "nextSteps": a single concrete recommended action',
  '  "recommendation": which kind of doctor or care the patient should seek',
  '  "emergency": boolean — true if the symptoms may be life-threatening',
  "If any warning sign is present (e.g. chest pain, breathing difficulty, stroke signs,",
  "severe bleeding, unconsciousness, suicidal intent), you MUST set urgency to \"high\".",
  "Keep language simple and avoid medical jargon.",
].join(" ");

const QUESTIONS_PROMPT = [
  "You are a cautious health triage assistant for a rural health app in India.",
  "You ask a few clarifying questions to better understand a patient's symptoms.",
  "You NEVER diagnose and you NEVER prescribe.",
  "Reply ONLY with a JSON object shaped exactly like:",
  '{"questions":[{"id":"short_id","text":"question","options":[{"value":"short_value","label":"option text"}]}]}',
  `Ask exactly ${MAX_QUESTIONS} short questions, each with 2-4 options.`,
  "One question MUST check for red-flag symptoms (difficulty breathing, chest pain, fainting, heavy bleeding).",
  "Write everything in the requested language.",
].join(" ");

/* ------------------------------ helpers ------------------------------ */

/** Return the more severe of two urgency levels. */
function worst(a, b) {
  const ra = SEVERITY_RANK[a] ?? 0;
  const rb = SEVERITY_RANK[b] ?? 0;
  return ra >= rb ? a : b;
}

/** Normalise an unknown value to a valid urgency level (defaults to "low"). */
function normaliseUrgency(value) {
  const v = String(value || "").toLowerCase().trim();
  return SEVERITY_RANK[v] === undefined ? "low" : v;
}

function cleanText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function resolveLang(language) {
  return LANGUAGE_MAP[language] ? language : "en";
}

/** Strip ```json ... ``` fences that some models wrap their JSON reply in. */
function stripFences(text) {
  const t = String(text || "").trim();
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : t).trim();
}

/** Provider statuses worth retrying — transient overload / rate limiting. */
const TRANSIENT_STATUS = new Set([408, 429, 500, 502, 503, 504]);

/**
 * Call an OpenAI-compatible /chat/completions endpoint and parse the JSON reply.
 * Retries transient provider errors (429/5xx) and network/timeout failures a
 * couple of times with a short backoff, so an occasional overloaded model
 * degrades to the caller's fallback far less often.
 */
async function callChat(systemPrompt, userPrompt) {
  const url = `${env.aiBaseUrl.replace(/\/$/, "")}/chat/completions`;

  // OpenAI-style Bearer auth works for all OpenAI-compatible providers.
  // Sarvam AI additionally expects its native `api-subscription-key` header.
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${env.aiApiKey}`,
  };
  if (env.aiProvider === "sarvam") headers["api-subscription-key"] = env.aiApiKey;

  const body = JSON.stringify({
    model: env.aiModel,
    temperature: 0.2,
    max_tokens: env.aiMaxTokens,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const attempts = 3;
  let lastError;

  for (let i = 0; i < attempts; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.aiTimeoutMs);
    let retryable = false;

    try {
      const res = await fetch(url, { method: "POST", headers, body, signal: controller.signal });
      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content || "{}";
        return JSON.parse(stripFences(content));
      }
      lastError = new Error(`AI provider responded with ${res.status}`);
      retryable = TRANSIENT_STATUS.has(res.status);
    } catch (err) {
      lastError = err; // network failure, timeout, or malformed JSON — retry
      retryable = true;
    } finally {
      clearTimeout(timer);
    }

    if (!retryable || i >= attempts - 1) break;
    await new Promise((resolve) => setTimeout(resolve, 400 * (i + 1)));
  }

  throw lastError;
}

/* -------------------- follow-up question bank (mock) -------------------- */

const QUESTION_BANK = {
  duration: {
    id: "duration",
    text: {
      en: "How long have you had these symptoms?",
      hi: "ये लक्षण कितने समय से हैं?",
      pa: "ਇਹ ਲੱਛਣ ਕਿੰਨੀ ਦੇਰ ਤੋਂ ਹਨ?",
    },
    options: [
      { value: "today", text: { en: "Since today", hi: "आज से", pa: "ਅੱਜ ਤੋਂ" } },
      { value: "2_3_days", text: { en: "2–3 days", hi: "2–3 दिन", pa: "2–3 ਦਿਨ" } },
      { value: "about_week", text: { en: "About a week", hi: "लगभग एक हफ़्ता", pa: "ਲਗਭਗ ਇੱਕ ਹਫ਼ਤਾ" } },
      { value: "over_week", text: { en: "More than a week", hi: "एक हफ़्ते से ज़्यादा", pa: "ਇੱਕ ਹਫ਼ਤੇ ਤੋਂ ਵੱਧ" } },
    ],
  },
  severity: {
    id: "severity",
    text: {
      en: "How severe do the symptoms feel right now?",
      hi: "अभी लक्षण कितने गंभीर महसूस हो रहे हैं?",
      pa: "ਹੁਣ ਲੱਛਣ ਕਿੰਨੇ ਗੰਭੀਰ ਮਹਿਸੂਸ ਹੋ ਰਹੇ ਹਨ?",
    },
    options: [
      { value: "mild", text: { en: "Mild", hi: "हल्के", pa: "ਹਲਕੇ" } },
      { value: "moderate", text: { en: "Moderate", hi: "मध्यम", pa: "ਵਿਚਕਾਰਲੇ" } },
      { value: "severe", text: { en: "Severe", hi: "गंभीर", pa: "ਗੰਭੀਰ" } },
    ],
  },
  redflag: {
    id: "redflag",
    text: {
      en: "Any of these right now: difficulty breathing, chest pain, fainting, or heavy bleeding?",
      hi: "क्या अभी इनमें से कोई है: सांस लेने में कठिनाई, सीने में दर्द, बेहोशी, या ज़्यादा खून बहना?",
      pa: "ਕੀ ਹੁਣ ਇਨ੍ਹਾਂ ਵਿੱਚੋਂ ਕੋਈ ਹੈ: ਸਾਹ ਲੈਣ ਵਿੱਚ ਦਿੱਕਤ, ਸੀਣੇ ਵਿੱਚ ਦਰਦ, ਬੇਹੋਸ਼ੀ, ਜਾਂ ਬਹੁਤ ਖ਼ੂਨ ਵਗਣਾ?",
    },
    options: [
      { value: "no", text: { en: "No", hi: "नहीं", pa: "ਨਹੀਂ" } },
      { value: "yes", text: { en: "Yes", hi: "हाँ", pa: "ਹਾਂ" } },
    ],
  },
};

/** Flatten the question bank into the client shape for one language. */
function buildMockQuestions(lang) {
  return ["duration", "severity", "redflag"].map((id) => {
    const q = QUESTION_BANK[id];
    return {
      id: q.id,
      text: q.text[lang] || q.text.en,
      options: q.options.map((o) => ({ value: o.value, label: o.text[lang] || o.text.en })),
    };
  });
}

/** Validate + normalise questions returned by the LLM. */
function normaliseQuestions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((q) => q && typeof q.text === "string" && q.text.trim())
    .slice(0, MAX_QUESTIONS)
    .map((q, i) => ({
      id: String(q.id || `q${i + 1}`).trim().slice(0, 40),
      text: String(q.text).trim().slice(0, 300),
      options: Array.isArray(q.options)
        ? q.options
            .filter((o) => o && o.value !== undefined && o.label)
            .slice(0, 4)
            .map((o) => ({ value: String(o.value).slice(0, 40), label: String(o.label).slice(0, 120) }))
        : [],
    }))
    .filter((q) => q.options.length >= 2);
}

/* ------------------------ answer-based refinement ------------------------ */

function answersToMap(answers = []) {
  const map = {};
  for (const a of Array.isArray(answers) ? answers : []) {
    if (a && a.id) map[String(a.id)] = String(a.value || "").toLowerCase();
  }
  return map;
}

/** Apply safety-first rules to the follow-up answers (mock refinement). */
function refineUrgencyFromAnswers(ruleUrgency, answers) {
  const map = answersToMap(answers);
  let urgency = ruleUrgency;
  let emergency = false;

  if (map.redflag === "yes") {
    urgency = "high";
    emergency = true;
  }
  if (map.severity === "severe") urgency = worst(urgency, "high");
  else if (map.severity === "moderate") urgency = worst(urgency, "medium");
  if (map.duration === "over_week") urgency = worst(urgency, "medium");
  if (map.trend === "worse") urgency = worst(urgency, "medium");

  return { urgency, emergency };
}

/** Render the answers as readable text for the LLM prompt. */
function answersToText(answers = []) {
  return (Array.isArray(answers) ? answers : [])
    .map((a) => `- ${a.id}: ${a.value}`)
    .join("\n");
}

/* ------------------------------ public API ------------------------------ */

/**
 * Initial assessment for a symptom description.
 * @returns {Promise<object>} assessment (includes `mode`)
 */
export async function analyseSymptomsWithAI(symptoms, language = "en") {
  const lang = resolveLang(language);
  const ruleResult = assessSymptoms(symptoms, lang);

  if (!env.aiApiKey) {
    return { ...ruleResult, mode: "mock", provider: "rule-engine" };
  }

  try {
    const ai = await callChat(
      ASSESSMENT_PROMPT,
      `Patient language: ${LANGUAGE_NAMES[lang]}.\nReply in that language.\nSymptoms: ${symptoms}`
    );
    const urgency = worst(ruleResult.urgency, normaliseUrgency(ai.urgency));
    const isEmergency = ruleResult.isEmergency || ai.emergency === true;

    return {
      ...ruleResult,
      urgency,
      urgencyLabel: LANGUAGE_MAP[lang][urgency],
      isEmergency,
      guidance: cleanText(ai.guidance) || ruleResult.guidance,
      nextSteps: cleanText(ai.nextSteps) || ruleResult.nextSteps,
      recommendation: cleanText(ai.recommendation) || ruleResult.recommendation,
      aiSummary: cleanText(ai.summary) || undefined,
      mode: "live",
      provider: env.aiProvider,
      model: env.aiModel,
    };
  } catch (err) {
    return { ...ruleResult, mode: "fallback", provider: "rule-engine", aiError: err.message };
  }
}

/**
 * Generate clarifying follow-up questions for a symptom description.
 * @returns {Promise<{questions: Array, mode: string}>}
 */
export async function generateFollowUpQuestions(symptoms, language = "en") {
  const lang = resolveLang(language);

  if (!env.aiApiKey) {
    return { questions: buildMockQuestions(lang), mode: "mock" };
  }

  try {
    const ai = await callChat(
      QUESTIONS_PROMPT,
      `Patient language: ${LANGUAGE_NAMES[lang]}.\nSymptoms: ${symptoms}`
    );
    const questions = normaliseQuestions(ai.questions);
    if (questions.length > 0) return { questions, mode: "live" };
  } catch {
    // fall through to the rule-based questions
  }
  return { questions: buildMockQuestions(lang), mode: "mock" };
}

/**
 * Final assessment once the follow-up answers are available.
 * @returns {Promise<object>} assessment (includes `mode`)
 */
export async function refineAssessmentWithAI(symptoms, answers = [], language = "en") {
  const lang = resolveLang(language);
  const ruleResult = assessSymptoms(symptoms, lang);
  const { urgency: ruleUrgency, emergency: answerEmergency } = refineUrgencyFromAnswers(
    ruleResult.urgency,
    answers
  );

  const base = composeAssessment({
    symptoms,
    language: lang,
    urgency: ruleUrgency,
    isEmergency: ruleResult.isEmergency || answerEmergency,
    matchedKeywords: ruleResult.matchedKeywords,
  });

  if (!env.aiApiKey) {
    return { ...base, mode: "mock", provider: "rule-engine" };
  }

  try {
    const ai = await callChat(
      ASSESSMENT_PROMPT,
      `Patient language: ${LANGUAGE_NAMES[lang]}.\nReply in that language.\n` +
        `Symptoms: ${symptoms}\n\nFollow-up answers:\n${answersToText(answers)}`
    );
    const urgency = worst(base.urgency, normaliseUrgency(ai.urgency));
    const isEmergency = base.isEmergency || ai.emergency === true;

    return {
      ...base,
      urgency,
      urgencyLabel: LANGUAGE_MAP[lang][urgency],
      isEmergency,
      guidance: cleanText(ai.guidance) || base.guidance,
      nextSteps: cleanText(ai.nextSteps) || base.nextSteps,
      recommendation: cleanText(ai.recommendation) || base.recommendation,
      aiSummary: cleanText(ai.summary) || undefined,
      mode: "live",
      provider: env.aiProvider,
      model: env.aiModel,
    };
  } catch (err) {
    return { ...base, mode: "fallback", provider: "rule-engine", aiError: err.message };
  }
}

export default {
  analyseSymptomsWithAI,
  generateFollowUpQuestions,
  refineAssessmentWithAI,
};
