"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimal typing for the Web Speech API, which is not in lib.dom for all browsers.
interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface Recording {
  blob: Blob | null;
  url: string | null;
  seconds: number;
  browserTranscript: string;
  /** Average recognition confidence 0 to 1, or null when not reported. */
  confidence: number | null;
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return undefined;
}

export function useRecorder() {
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTextRef = useRef<string[]>([]);
  const confidencesRef = useRef<number[]>([]);
  const activeRef = useRef(false);
  const startedAtRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const [micReady, setMicReady] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveText, setLiveText] = useState("");
  const [level, setLevel] = useState(0);
  const speechSupported = getSpeechRecognition() !== null;

  const requestMic = useCallback(async () => {
    if (streamRef.current) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      setMicReady(true);
      setMicError(null);
      return true;
    } catch (err) {
      setMicError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow it in your browser's address bar and try again."
          : "No microphone was found, or it could not be opened.",
      );
      return false;
    }
  }, []);

  // Microphone level meter.
  useEffect(() => {
    if (!micReady) return;
    const analyser = analyserRef.current!;
    const data = new Uint8Array(analyser.fftSize);
    let raf = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [micReady]);

  const startRecognition = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalTextRef.current.push(r[0].transcript.trim());
          if (r[0].confidence > 0) confidencesRef.current.push(r[0].confidence);
        } else {
          interim += r[0].transcript;
        }
      }
      setLiveText([...finalTextRef.current, interim.trim()].filter(Boolean).join(" "));
    };
    // Chrome ends recognition after silence even in continuous mode; restart it.
    rec.onend = () => {
      if (activeRef.current) {
        try {
          rec.start();
        } catch {
          /* already started */
        }
      }
    };
    rec.onerror = () => {
      /* "no-speech" and similar errors are followed by onend, which restarts */
    };
    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      /* ignore */
    }
  }, []);

  const start = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    finalTextRef.current = [];
    confidencesRef.current = [];
    setLiveText("");
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.start(1000);
    recorderRef.current = recorder;
    activeRef.current = true;
    startedAtRef.current = performance.now();
    startRecognition();
  }, [startRecognition]);

  const stop = useCallback((): Promise<Recording> => {
    activeRef.current = false;
    const seconds = (performance.now() - startedAtRef.current) / 1000;
    const rec = recognitionRef.current;
    recognitionRef.current = null;

    // Give recognition a moment to deliver its last final result.
    const recognitionDone = new Promise<void>((resolve) => {
      if (!rec) return resolve();
      const timer = setTimeout(resolve, 1500);
      rec.onend = () => {
        clearTimeout(timer);
        resolve();
      };
      try {
        rec.stop();
      } catch {
        resolve();
      }
    });

    const recorder = recorderRef.current;
    recorderRef.current = null;
    const audioDone = new Promise<Blob | null>((resolve) => {
      if (!recorder || recorder.state === "inactive") return resolve(null);
      recorder.onstop = () => {
        const type = recorder.mimeType || "audio/webm";
        resolve(chunksRef.current.length ? new Blob(chunksRef.current, { type }) : null);
      };
      recorder.stop();
    });

    return Promise.all([audioDone, recognitionDone]).then(([blob]) => {
      const conf = confidencesRef.current;
      return {
        blob,
        url: blob ? URL.createObjectURL(blob) : null,
        seconds,
        browserTranscript: finalTextRef.current.join(" ").trim(),
        confidence: conf.length ? conf.reduce((a, b) => a + b, 0) / conf.length : null,
      };
    });
  }, []);

  // Release the microphone when the component unmounts.
  useEffect(
    () => () => {
      activeRef.current = false;
      recognitionRef.current?.abort();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    },
    [],
  );

  return { requestMic, start, stop, micReady, micError, liveText, level, speechSupported };
}
