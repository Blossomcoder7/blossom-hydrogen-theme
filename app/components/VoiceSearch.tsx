import { lazy, Suspense, useEffect, useRef, useState } from "react";

const VoiceBeam = lazy(() => import("voice-glow"));

// TypeScript's DOM types do not include SpeechRecognition.
type Recognition = {
  lang: string;
  interimResults: boolean;
  onaudiostart: () => void;
  onspeechstart: () => void;
  onspeechend: () => void;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const recognitionClass = () => {
  const speech = window as SpeechWindow;
  return speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
};

/** Phones and Safari can cut off speech recognition when a page also opens the microphone. */
const canShareMicrophone = () =>
  (navigator as { userAgentData?: { mobile: boolean } }).userAgentData?.mobile === false;

/**
 * Microphone button and voice glow for a search field. Render it in the field's positioned,
 * isolated parent. It renders nothing where the browser cannot recognize speech.
 */
export function VoiceSearch({ onTerm }: { onTerm: (term: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  // How much wider the field is than the 350px one the glow is drawn for. 0 until first used.
  const [stretch, setStretch] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const recognition = useRef<Recognition | null>(null);
  const level = useRef(0);

  useEffect(() => setSupported(Boolean(recognitionClass())), []);

  useEffect(() => {
    if (!listening) return;
    const abort = () => recognition.current?.abort();
    const dialog = button.current?.closest("dialog");
    dialog?.addEventListener("close", abort);
    return () => {
      dialog?.removeEventListener("close", abort);
      abort();
    };
  }, [listening]);

  // The message covers the results, so it goes when the customer types or closes the search.
  useEffect(() => {
    if (!error) return;
    const dismiss = () => setError("");
    const form = button.current?.closest("form");
    const dialog = button.current?.closest("dialog");
    form?.addEventListener("input", dismiss);
    dialog?.addEventListener("close", dismiss);
    return () => {
      form?.removeEventListener("input", dismiss);
      dialog?.removeEventListener("close", dismiss);
    };
  }, [error]);

  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  function listen() {
    const SpeechRecognition = recognitionClass();
    if (!SpeechRecognition) return;
    const session = new SpeechRecognition();
    recognition.current = session;
    session.lang = document.documentElement.lang;
    session.interimResults = true;
    // Permission is granted by now, so this does not ask a second time.
    session.onaudiostart = async () => {
      if (!canShareMicrophone()) return;
      const microphone = await navigator.mediaDevices
        .getUserMedia({ audio: true })
        .catch(() => null);
      if (recognition.current === session) setStream(microphone);
      else microphone?.getTracks().forEach((track) => track.stop());
    };
    // Drives the glow where the microphone is not shared.
    session.onspeechstart = () => (level.current = 0.7);
    session.onspeechend = () => (level.current = 0);
    session.onresult = ({ results }) => {
      const words = Array.from(results, (result) => result[0]?.transcript ?? "").join("");
      // Safari ends a phrase with a full stop.
      onTerm(words.trim().replace(/[.?!]$/, ""));
    };
    session.onerror = ({ error: reason }) => {
      if (reason === "aborted") return;
      setError(
        reason === "not-allowed" || reason === "service-not-allowed"
          ? "Allow the microphone in your browser to search by voice."
          : "We didn’t catch that. Try again.",
      );
    };
    session.onend = () => {
      recognition.current = null;
      level.current = 0;
      setListening(false);
      setStream(null);
    };
    setError("");
    setStretch((button.current?.parentElement?.offsetWidth ?? 350) / 350);
    setListening(true);
    session.start();
  }

  if (!supported) return null;

  return (
    <>
      {stretch ? (
        <Suspense fallback={null}>
          <VoiceBeam
            className="pointer-events-none"
            style={{ position: "absolute", inset: 0, zIndex: -1 }}
            aria-hidden="true"
            theme="dark"
            glowWidth={stretch}
            lobeSpacing={stretch}
            rangeWidth={stretch}
            active={listening}
            stream={stream}
            level={() => level.current}
          >
            <div className="rounded-input size-full" />
          </VoiceBeam>
        </Suspense>
      ) : null}
      <button
        ref={button}
        type="button"
        className="button-icon focus-visible:outline-accent absolute end-2.5 top-1/2 inline-flex -translate-y-1/2 size-11 cursor-pointer items-center justify-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
        aria-label="Search by voice"
        aria-pressed={listening}
        onClick={() => (listening ? recognition.current?.stop() : listen())}
      >
        <img src="/icons/icon-mic.svg" alt="" className="size-5" aria-hidden="true" />
      </button>
      <p
        role="status"
        className={error ? "text-critical absolute start-0 top-full pt-2 text-sm" : "sr-only"}
      >
        {error || (listening ? "Listening" : "")}
      </p>
    </>
  );
}
