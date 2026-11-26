// Speech service — wraps Web Speech API for voice input (STT) and text-to-speech (TTS).
// These are browser APIs and require user permission. Not all browsers support them.

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export const isSpeechRecognitionSupported = () => !!SpeechRecognition;
export const isSpeechSynthesisSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

let recognition = null;
let currentSynthesis = null;

export function startSpeechRecognition({ lang = "en-US", onResult, onError, onEnd }) {
  if (!isSpeechRecognitionSupported()) {
    onError && onError({ type: "unsupported" });
    return null;
  }
  recognition = new SpeechRecognition();
  recognition.lang = lang;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    let finalText = "";
    let interimText = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const chunk = result[0].transcript;
      if (result.isFinal) finalText += chunk;
      else interimText += chunk;
    }
    // onResult(finalText, interimText) — one of the two is normally empty.
    onResult && onResult(finalText, interimText);
  };
  recognition.onerror = (event) => onError && onError({ type: event.error || "error" });
  recognition.onend = () => onEnd && onEnd();

  try {
    recognition.start();
  } catch (err) {
    onError && onError({ type: "start-failed" });
  }
  return recognition;
}

export function stopSpeechRecognition() {
  if (recognition) {
    try { recognition.stop(); } catch {}
    recognition = null;
  }
}

export function speak(text, { lang = "en-US", onEnd } = {}) {
  if (!isSpeechSynthesisSupported() || !text) {
    onEnd && onEnd();
    return null;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 1;
  utterance.onend = () => {
    currentSynthesis = null;
    onEnd && onEnd();
  };
  currentSynthesis = utterance;
  window.speechSynthesis.speak(utterance);
  return utterance;
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
  currentSynthesis = null;
}

// Map our app language codes to BCP-47 speech codes
export function getSpeechCode(lang) {
  switch (lang) {
    case "hi":
      return "hi-IN";
    case "pa":
      return "pa-IN";
    case "en":
    default:
      return "en-US";
  }
}
