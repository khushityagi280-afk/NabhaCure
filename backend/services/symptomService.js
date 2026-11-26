/**
 * Transparent, rule-based symptom assessment service.
 *
 * This is NOT a clinically validated AI model. It applies simple keyword-based
 * heuristics to produce general guidance and an urgency level. Medical rules
 * should be reviewed by qualified professionals before deployment.
 */

// Warning signs that always escalate to HIGH urgency
const EMERGENCY_KEYWORDS = [
  "chest pain",
  "heart attack",
  "stroke",
  "seizure",
  "unconscious",
  "unconsciousness",
  "heavy bleeding",
  "severe bleeding",
  "cannot breathe",
  "difficulty breathing",
  "shortness of breath",
  "suicidal",
  "overdose",
  "poison",
  "paralysis",
  "severe head injury",
  "neck injury",
  // Hindi (Devanagari)
  "सीने में दर्द", "सीना", "दिल", "सांस", "साँस", "स्ट्रोक", "बेहोश", "खून",
  // Punjabi (Gurmukhi)
  "ਸੀਣੇ ਵਿੱਚ ਦਰਦ", "ਦਿਲ", "ਸਾਹ", "ਸਟ੍ਰੋਕ", "ਬੇਹੋਸ਼", "ਖ਼ੂਨ",
  // Hinglish (romanised)
  "seene me dard", "sine me dard", "dil", "saans", "sans", "behosh", "khoon",
];

// High-urgency symptoms
const HIGH_KEYWORDS = [
  "high fever",
  "fever above 102",
  "fever above 103",
  "fever above 104",
  "severe pain",
  "severe headache",
  "severe abdominal pain",
  "blood in stool",
  "blood in urine",
  "vomiting blood",
  "confusion",
  "disorientation",
  "blue lips",
  "dehydration",
  "severe vomiting",
  "severe diarrhea",
  // Hindi (Devanagari)
  "तेज़ बुखार", "तेज बुखार", "गंभीर दर्द", "तेज़ सिरदर्द", "उल्टी में खून",
  // Punjabi (Gurmukhi)
  "ਤੇਜ਼ ਬੁਖਾਰ", "ਗੰਭੀਰ ਦਰਦ",
  // Hinglish (romanised)
  "tez bukhar", "tez bukhaar", "tez buhar", "gambhir dard", "tez sirdard",
];

// Medium-urgency symptoms
const MEDIUM_KEYWORDS = [
  "fever",
  "cough",
  "cold",
  "sore throat",
  "headache",
  "abdominal pain",
  "stomach pain",
  "diarrhea",
  "vomiting",
  "nausea",
  "body ache",
  "body pain",
  "fatigue",
  "tiredness",
  "weakness",
  "dizziness",
  "rash",
  "ear pain",
  "toothache",
  "joint pain",
  // Hindi (Devanagari)
  "बुखार", "ज्वर", "उल्टी", "खांसी", "खाँसी", "जुकाम", "जुखाम", "सर्दी",
  "गले में दर्द", "गला", "सिर दर्द", "सिरदर्द", "बदन दर्द", "शरीर दर्द",
  // Punjabi (Gurmukhi)
  "ਬੁਖ਼ਾਰ", "ਬੁਖਾਰ", "ਉਲਟੀ", "ਖੰਘ", "ਜ਼ੁਕਾਮ", "ਗਲੇ ਵਿੱਚ ਦਰਦ", "ਸਿਰ ਦਰਦ", "ਬਦਨ ਦਰਦ",
  // Hinglish (romanised)
  "bukhar", "bukhaar", "buhar", "khansi", "khasi", "khaansi", "zukam", "jukam",
  "zukhaam", "sardi", "gale me dard", "gala dard", "sar dard", "sir dard",
  "sirdard", "badan dard", "sharir dard", "ulti",
];

/** Urgency labels (and boilerplate) per language — also used by the AI service. */
export const LANGUAGE_MAP = {
  en: {
    low: "low",
    medium: "medium",
    high: "high",
    disclaimer:
      "This is general health guidance and not a medical diagnosis. Always consult a qualified doctor. In case of emergency, call your local emergency number immediately.",
    emergency:
      "Your symptoms may indicate a medical emergency. Please call your local emergency number or go to the nearest hospital immediately.",
  },
  hi: {
    low: "कम",
    medium: "मध्यम",
    high: "उच्च",
    disclaimer:
      "यह सामान्य स्वास्थ्य मार्गदर्शन है और चिकित्सा निदान नहीं है। कृपया योग्य डॉक्टर से परामर्श करें। आपात स्थिति में तुरंत स्थानीय आपातकालीन नंबर पर कॉल करें।",
    emergency:
      "आपके लक्षण चिकित्सा आपातकाल का संकेत दे सकते हैं। कृपया तुरंत स्थानीय आपातकालीन नंबर पर कॉल करें या निकटतम अस्पताल जाएं।",
  },
  pa: {
    low: "ਘੱਟ",
    medium: "ਵਿਚਕਾਰਲਾ",
    high: "ਉੱਚ",
    disclaimer:
      "ਇਹ ਆਮ ਸਿਹਤ ਮਾਰਗਦਰਸ਼ਨ ਹੈ ਅਤੇ ਡਾਕਟਰੀ ਨਿਦਾਨ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਯੋਗ ਡਾਕਟਰ ਤੋਂ ਸਲਾਹ ਲਵੋ। ਐਮਰਜੈਂਸੀ ਵਿੱਚ ਤੁਰੰਤ ਸਥਾਨਕ ਐਮਰਜੈਂਸੀ ਨੰਬਰ 'ਤੇ ਕਾਲ ਕਰੋ।",
    emergency:
      "ਤੁਹਾਡੇ ਲੱਛਣ ਡਾਕਟਰੀ ਐਮਰਜੈਂਸੀ ਦਾ ਸੰਕੇਤ ਦੇ ਸਕਦੇ ਹਨ। ਕਿਰਪਾ ਕਰਕੇ ਤੁਰੰਤ ਸਥਾਨਕ ਐਮਰਜੈਂਸੀ ਨੰਬਰ 'ਤੇ ਕਾਲ ਕਰੋ ਜਾਂ ਨੇੜਲੇ ਹਸਪਤਾਲ ਜਾਓ।",
  },
};

const GUIDANCE = {
  en: {
    low: "Rest, stay hydrated, and monitor your symptoms. If symptoms worsen or persist, consult a doctor.",
    medium: "Consult a doctor at the earliest. You may book an appointment through the app. Avoid self-medication.",
    high: "Seek medical attention promptly. Visit the nearest clinic or hospital. Do not delay.",
  },
  hi: {
    low: "आराम करें, पानी पीते रहें और लक्षणों पर नज़र रखें। अगर लक्षण बढ़ें या बने रहें तो डॉक्टर से मिलें।",
    medium: "जल्द से जल्द डॉक्टर से परामर्श करें। आप ऐप के ज़रिए अपॉइंटमेंट बुक कर सकते हैं। खुद से दवा लेने से बचें।",
    high: "तुरंत चिकित्सा सहायता लें। निकटतम क्लिनिक या अस्पताल जाएं। देरी न करें।",
  },
  pa: {
    low: "ਆਰਾਮ ਕਰੋ, ਪਾਣੀ ਪੀਂਦੇ ਰਹੋ ਅਤੇ ਲੱਛਣਾਂ 'ਤੇ ਨਜ਼ਰ ਰੱਖੋ। ਜੇ ਲੱਛਣ ਵਧਣ ਜਾਂ ਬਣੇ ਰਹਿਣ ਤਾਂ ਡਾਕਟਰ ਨਾਲ ਮਿਲੋ।",
    medium: "ਛੇਤੀ ਡਾਕਟਰ ਨਾਲ ਸਲਾਹ ਕਰੋ। ਤੁਸੀਂ ਐਪ ਰਾਹੀਂ ਅਪੁਆਇੰਟਮੈਂਟ ਬੁੱਕ ਕਰ ਸਕਦੇ ਹੋ। ਖੁਦ ਦਵਾਈ ਲੈਣ ਤੋਂ ਬਚੋ।",
    high: "ਤੁਰੰਤ ਡਾਕਟਰੀ ਸਹਾਇਤਾ ਲਓ। ਨੇੜਲੇ ਕਲੀਨਿਕ ਜਾਂ ਹਸਪਤਾਲ ਜਾਓ। ਦੇਰੀ ਨਾ ਕਰੋ।",
  },
};

const NEXT_STEPS = {
  en: {
    low: "Monitor symptoms for 24-48 hours. Maintain hydration and rest.",
    medium: "Book an appointment with a general physician or relevant specialist.",
    high: "Go to the nearest hospital or call an ambulance immediately.",
  },
  hi: {
    low: "24-48 घंटे तक लक्षणों पर नज़र रखें। पानी और आराम करें।",
    medium: "जनरल फिजिशियन या संबंधित विशेषज्ञ से अपॉइंटमेंट बुक करें।",
    high: "निकटतम अस्पताल जाएं या तुरंत एम्बुलेंस बुलाएं।",
  },
  pa: {
    low: "24-48 ਘੰਟਿਆਂ ਤੱਕ ਲੱਛਣਾਂ 'ਤੇ ਨਜ਼ਰ ਰੱਖੋ। ਪਾਣੀ ਪੀਓ ਅਤੇ ਆਰਾਮ ਕਰੋ।",
    medium: "ਜਨਰਲ ਫਿਜ਼ੀਸ਼ੀਅਨ ਜਾਂ ਸਬੰਧਤ ਮਾਹੀਰ ਨਾਲ ਅਪੁਆਇੰਟਮੈਂਟ ਬੁੱਕ ਕਰੋ।",
    high: "ਨੇੜਲੇ ਹਸਪਤਾਲ ਜਾਓ ਜਾਂ ਤੁਰੰਤ ਐਂਬੂਲੈਂਸ ਬੁਲਾਓ।",
  },
};

/** Which kind of doctor the patient should see, per language and urgency. */
const DOCTOR_REC = {
  en: {
    low: "General Physician",
    medium: "General Physician",
    high: "Emergency care / relevant specialist",
  },
  hi: {
    low: "जनरल फिजिशियन",
    medium: "जनरल फिजिशियन",
    high: "आपातकालीन देखभाल / संबंधित विशेषज्ञ",
  },
  pa: {
    low: "ਜਨਰਲ ਫਿਜ਼ੀਸ਼ੀਅਨ",
    medium: "ਜਨਰਲ ਫਿਜ਼ੀਸ਼ੀਅਨ",
    high: "ਐਮਰਜੈਂਸੀ ਦੇਖਭਾਲ / ਸਬੰਧਤ ਮਾਹੀਰ",
  },
};

/**
 * Build a complete assessment for a known urgency level. Used by the initial
 * analysis and when follow-up answers change the urgency.
 * @param {{ symptoms:string, language?:string, urgency?:string, isEmergency?:boolean, matchedKeywords?:object }} params
 * @returns {object} assessment result
 */
export function composeAssessment({
  symptoms,
  language = "en",
  urgency = "low",
  isEmergency = false,
  matchedKeywords = {},
} = {}) {
  const lang = LANGUAGE_MAP[language] ? language : "en";
  const level = ["low", "medium", "high"].includes(urgency) ? urgency : "low";

  return {
    symptoms,
    language: lang,
    urgency: level,
    urgencyLabel: LANGUAGE_MAP[lang][level],
    isEmergency,
    matchedKeywords,
    guidance: GUIDANCE[lang][level],
    nextSteps: NEXT_STEPS[lang][level],
    doctorRec: DOCTOR_REC[lang][level],
    recommendation: isEmergency
      ? LANGUAGE_MAP[lang].emergency
      : "Consult a qualified healthcare professional for proper diagnosis and treatment.",
    disclaimer: LANGUAGE_MAP[lang].disclaimer,
  };
}

/**
 * Analyze symptom text and return an assessment.
 * @param {string} symptoms
 * @param {string} language - 'en' | 'hi' | 'pa'
 * @returns {object} assessment result
 */
export function assessSymptoms(symptoms, language = "en") {
  const text = (symptoms || "").toLowerCase().trim();
  const lang = LANGUAGE_MAP[language] ? language : "en";

  const matchedEmergency = EMERGENCY_KEYWORDS.filter((k) => text.includes(k));
  const matchedHigh = HIGH_KEYWORDS.filter((k) => text.includes(k));
  const matchedMedium = MEDIUM_KEYWORDS.filter((k) => text.includes(k));

  let urgency = "low";
  if (matchedEmergency.length > 0) {
    urgency = "high";
  } else if (matchedHigh.length > 0) {
    urgency = "high";
  } else if (matchedMedium.length > 0) {
    urgency = "medium";
  }

  return composeAssessment({
    symptoms,
    language: lang,
    urgency,
    isEmergency: matchedEmergency.length > 0,
    matchedKeywords: {
      emergency: matchedEmergency,
      high: matchedHigh,
      medium: matchedMedium,
    },
  });
}

export default { assessSymptoms, composeAssessment };
