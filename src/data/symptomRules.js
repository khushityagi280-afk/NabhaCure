// DEMO rule set only — NOT a validated medical AI. Does not provide diagnosis.
// Keywords matched against user symptom text to assign a demo urgency level.
// Each rule lists synonyms in English, Hindi (Devanagari), Punjabi (Gurmukhi)
// and Hinglish (romanised) so patients can describe symptoms in any language.

const rules = [
  {
    keywords: [
      // English
      "chest pain", "heart", "breathing", "shortness", "stroke", "unconscious", "severe bleeding", "heart attack",
      // Hindi
      "सीने में दर्द", "सीना", "दिल", "सांस", "साँस", "स्ट्रोक", "बेहोश", "खून",
      // Punjabi
      "ਸੀਣੇ ਵਿੱਚ ਦਰਦ", "ਦਿਲ", "ਸਾਹ", "ਸਟ੍ਰੋਕ", "ਬੇਹੋਸ਼", "ਖ਼ੂਨ",
      // Hinglish
      "seene me dard", "sine me dard", "dil", "saans", "sans", "behosh", "khoon",
    ],
    urgency: "high",
    nextSteps: {
      en: "Call emergency services immediately. Do not delay. Do not travel alone.",
      hi: "तुरंत आपातकालीन सेवाओं को कॉल करें। देरी न करें। अकेले यात्रा न करें।",
      pa: "ਤੁਰੰਤ ਐਮਰਜੈਂਸੀ ਸੇਵਾਵਾਂ ਨੂੰ ਕਾਲ ਕਰੋ। ਦੇਰੀ ਨਾ ਕਰੋ। ਇਕੱਲੇ ਯਾਤਰਾ ਨਾ ਕਰੋ।",
    },
    doctor: {
      en: "Emergency / Cardiologist",
      hi: "आपातकालीन / कार्डियोलॉजिस्ट",
      pa: "ਐਮਰਜੈਂਸੀ / ਕਾਰਡੀਓਲੋਜਿਸਟ",
    },
  },
  {
    keywords: [
      // English
      "fever", "high fever", "vomit", "vomiting", "cough", "cold", "sore throat", "headache", "body pain",
      // Hindi
      "बुखार", "ज्वर", "उल्टी", "खांसी", "खाँसी", "जुकाम", "जुखाम", "सर्दी", "गले में दर्द", "गला", "सिर दर्द", "सिरदर्द", "बदन दर्द", "शरीर दर्द",
      // Punjabi
      "ਬੁਖ਼ਾਰ", "ਬੁਖਾਰ", "ਉਲਟੀ", "ਖੰਘ", "ਜ਼ੁਕਾਮ", "ਗਲੇ ਵਿੱਚ ਦਰਦ", "ਸਿਰ ਦਰਦ", "ਬਦਨ ਦਰਦ",
      // Hinglish
      "bukhar", "bukhaar", "buhar", "khansi", "khasi", "khaansi", "zukam", "jukam", "zukhaam", "sardi", "gale me dard", "gala dard", "sar dard", "sir dard", "sirdard", "badan dard", "sharir dard", "ulti",
    ],
    urgency: "medium",
    nextSteps: {
      en: "Monitor symptoms, rest, and drink fluids. If fever persists beyond 2-3 days or worsens, consult a doctor.",
      hi: "लक्षणों पर नज़र रखें, आराम करें और तरल पदार्थ लें। यदि बुखार 2-3 दिन से अधिक रहे या बढ़े, तो डॉक्टर से परामर्श लें।",
      pa: "ਲੱਛਣਾਂ 'ਤੇ ਨਜ਼ਰ ਰੱਖੋ, ਆਰਾਮ ਕਰੋ ਅਤੇ ਤਰਲ ਪਦਾਰਥ ਲਓ। ਜੇ ਬੁਖ਼ਾਰ 2-3 ਦਿਨ ਤੋਂ ਵੱਧ ਰਹੇ ਜਾਂ ਵੱਧੇ, ਤਾਂ ਡਾਕਟਰ ਤੋਂ ਸਲਾਹ ਲਓ।",
    },
    doctor: {
      en: "General Physician",
      hi: "जनरल फिजिशियन",
      pa: "ਜਨਰਲ ਫਿਜ਼ਿਸ਼ੀਅਨ",
    },
  },
  {
    keywords: [
      // English
      "mild", "slight", "tired", "fatigue", "stomach", "diarrhea", "acidity", "gas",
      // Hindi
      "थकान", "थका", "पेट", "पेट दर्द", "दस्त", "लूज मोशन", "गैस", "एसिडिटी",
      // Punjabi
      "ਥਕਾਵਟ", "ਪੇਟ", "ਦਸਤ", "ਗੈਸ", "ਐਸਿਡਿਟੀ",
      // Hinglish
      "thakan", "thak", "pet dard", "pet me", "dast", "loose motion", "acidity", "gas",
    ],
    urgency: "low",
    nextSteps: {
      en: "Rest, stay hydrated, and monitor. Consult a doctor if symptoms last more than a few days.",
      hi: "आराम करें, हाइड्रेटेड रहें और निगरानी रखें। यदि लक्षण कुछ दिनों से अधिक रहें तो डॉक्टर से परामर्श लें।",
      pa: "ਆਰਾਮ ਕਰੋ, ਹਾਈਡਰੇਟਡ ਰਹੋ ਅਤੇ ਨਿਗਰਾਨੀ ਰੱਖੋ। ਜੇ ਲੱਛਣ ਕੁਝ ਦਿਨਾਂ ਤੋਂ ਵੱਧ ਰਹੇ ਤਾਂ ਡਾਕਟਰ ਤੋਂ ਸਲਾਹ ਲਓ।",
    },
    doctor: {
      en: "General Physician",
      hi: "जनरल फिजिशियਨ",
      pa: "ਜਨਰਲ ਫਿਜ਼ਿਸ਼ੀਅਨ",
    },
  },
];

export function analyzeSymptoms(text) {
  const lower = (text || "").toLowerCase();
  let matched = null;
  // higher priority rules first (high urgency)
  for (const rule of rules) {
    if (rule.keywords.some((k) => lower.includes(k))) {
      matched = rule;
      break;
    }
  }
  if (!matched) {
    return {
      urgency: "medium",
      nextSteps: {
        en: "The symptoms do not match a specific demo pattern. It is best to consult a qualified doctor for an accurate assessment.",
        hi: "लक्षण किसी विशिष्ट डेमो पैटर्न से मेल नहीं खाते। सटीक मूल्यांकन के लिए योग्य डॉक्टर से परामर्श करना सबसे अच्छा है।",
        pa: "ਲੱਛਣ ਕਿਸੇ ਖਾਸ ਡੈਮੋ ਪੈਟਰਨ ਨਾਲ ਮੇਲ ਨਹੀਂ ਖਾਂਦੇ। ਸਹੀ ਮੁਲਾਂਕਣ ਲਈ ਯੋਗ ਡਾਕਟਰ ਤੋਂ ਸਲਾਹ ਲੈਣਾ ਬਿਹਤਰ ਹੈ।",
      },
      doctor: {
        en: "General Physician",
        hi: "जनरल फिजिशियन",
        pa: "ਜਨਰਲ ਫਿਜ਼ਿਸ਼ੀਅਨ",
      },
    };
  }
  return {
    urgency: matched.urgency,
    nextSteps: matched.nextSteps,
    doctor: matched.doctor,
  };
}
