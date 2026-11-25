import { useRef, useState } from "react";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";

// Wraps on-device speech recognition: tap to start, tap again to stop,
// and `onFinal` receives the whole utterance once recognition ends.
export function useDictation(onFinal: (text: string, locale: string) => void) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [error, setError] = useState<string | null>(null);
  const finalText = useRef("");
  const locale = useRef("en-US");

  useSpeechRecognitionEvent("start", () => {
    finalText.current = "";
    setPartial("");
    setListening(true);
  });
  useSpeechRecognitionEvent("result", (e) => {
    const text = e.results[0]?.transcript ?? "";
    if (e.isFinal) {
      finalText.current = (finalText.current + " " + text).trim();
      setPartial(finalText.current);
    } else {
      setPartial((finalText.current + " " + text).trim());
    }
  });
  useSpeechRecognitionEvent("end", () => {
    setListening(false);
    const text = finalText.current.trim();
    if (text) onFinal(text, locale.current);
  });
  useSpeechRecognitionEvent("error", (e) => {
    setListening(false);
    if (e.error === "no-speech" || e.error === "aborted") return;
    setError(`تشخیص گفتار کار نکرد (${e.error})`);
  });

  async function start(lang: "en-US" | "fa-IR") {
    setError(null);
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setError("برای شنیدن صدا، اجازه میکروفون لازم است.");
      return;
    }
    locale.current = lang;
    ExpoSpeechRecognitionModule.start({
      lang,
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
    });
  }

  function stop() {
    ExpoSpeechRecognitionModule.stop();
  }

  return { listening, partial, error, start, stop, activeLocale: locale.current };
}
