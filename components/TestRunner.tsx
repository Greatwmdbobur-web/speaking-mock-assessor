"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AnswerInputT, AssessmentResult } from "@/lib/assessment";
import { EXAMS, buildTest, stepText, type ExamId, type Step } from "@/lib/exams";
import { Results } from "./Results";
import { useRecorder, type Recording } from "./useRecorder";

type Phase = "setup" | "partIntro" | "prep" | "reading" | "speaking" | "saving" | "review" | "assessing" | "results";

type Source = AnswerInputT["transcriptSource"];

interface Answer {
  step: Step;
  recording: Recording;
  transcript: string;
  source: Source;
  transcribing: boolean;
}

function formatTime(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function TestRunner({ exam, serverTranscription }: { exam: ExamId; serverTranscription: boolean }) {
  const info = EXAMS[exam];
  const recorder = useRecorder();
  const { start: startRecording, stop: stopRecording } = recorder;
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [phase, setPhase] = useState<Phase>("setup");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [tts, setTts] = useState(true);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Build the random test on the client only, so server and client HTML match.
  useEffect(() => setSteps(buildTest(exam)), [exam]);

  const step = steps?.[index];
  const part = step ? info.parts.find((p) => p.id === step.partId) : undefined;
  const canTranscribe = serverTranscription || recorder.speechSupported;

  // ---- timers -------------------------------------------------------------

  const startTimer = useCallback((seconds: number) => {
    setRemaining(seconds);
    setDeadline(Date.now() + seconds * 1000);
  }, []);

  const onTimeUpRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (deadline == null) return;
    const tick = () => {
      const left = (deadline - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) {
        setDeadline(null);
        onTimeUpRef.current();
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [deadline]);

  // ---- flow ---------------------------------------------------------------

  const beginSpeaking = useCallback(() => {
    if (!step) return;
    startRecording();
    setPhase("speaking");
    startTimer(step.speakSeconds);
  }, [startRecording, step, startTimer]);

  const beginStep = useCallback(
    (s: Step) => {
      if (s.prepSeconds > 0) {
        setPhase("prep");
        startTimer(s.prepSeconds);
        return;
      }
      setPhase("reading");
    },
    [startTimer],
  );

  // Read the question aloud, then start recording.
  useEffect(() => {
    if (phase !== "reading" || !step) return;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      beginSpeaking();
    };
    const fallbackMs = tts ? 3000 + step.prompt.split(" ").length * 450 : 2500;
    const timer = setTimeout(go, fallbackMs);
    if (tts && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(step.prompt);
      u.lang = "en-GB";
      u.rate = 0.95;
      u.onend = () => setTimeout(go, 300);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }
    return () => {
      done = true;
      clearTimeout(timer);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [phase, step, tts, beginSpeaking]);

  const goTo = useCallback(
    (next: number) => {
      if (!steps) return;
      if (next >= steps.length) {
        setPhase("review");
        return;
      }
      setIndex(next);
      if (steps[next].partId !== steps[next - 1]?.partId) setPhase("partIntro");
      else beginStep(steps[next]);
    },
    [steps, beginStep],
  );

  const transcribe = useCallback(async (i: number, blob: Blob) => {
    try {
      const form = new FormData();
      form.append("audio", blob);
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      if (!res.ok) throw new Error();
      const { text } = (await res.json()) as { text: string };
      setAnswers((prev) =>
        prev.map((a, j) => (j === i ? { ...a, transcript: text, source: "server", transcribing: false } : a)),
      );
    } catch {
      // Keep the browser transcript if server transcription fails.
      setAnswers((prev) => prev.map((a, j) => (j === i ? { ...a, transcribing: false } : a)));
    }
  }, []);

  const finishAnswer = useCallback(async () => {
    if (!step || phase !== "speaking") return;
    setDeadline(null);
    setPhase("saving");
    const recording = await stopRecording();
    const i = index;
    const useServer = serverTranscription && recording.blob !== null;
    const browserText = recording.browserTranscript;
    setAnswers((prev) => {
      const next = [...prev];
      next[i] = {
        step,
        recording,
        transcript: browserText,
        source: browserText ? "browser" : "none",
        transcribing: useServer,
      };
      return next;
    });
    if (useServer) void transcribe(i, recording.blob!);
    goTo(i + 1);
  }, [step, phase, stopRecording, index, serverTranscription, transcribe, goTo]);

  onTimeUpRef.current = () => {
    if (phase === "prep") beginSpeaking();
    else if (phase === "speaking") void finishAnswer();
  };

  const startTest = async () => {
    if (!(await recorder.requestMic()) || !steps) return;
    setIndex(0);
    setAnswers([]);
    setPhase("partIntro");
  };

  const submit = async () => {
    setPhase("assessing");
    setError(null);
    const payload = {
      exam,
      answers: answers.map<AnswerInputT>((a) => ({
        stepId: a.step.id,
        partId: a.step.partId,
        question: stepText(a.step),
        transcript: a.transcript,
        speakingSeconds: Math.min(600, a.recording.seconds),
        allowedSeconds: a.step.speakSeconds,
        asrConfidence: a.source === "browser" ? a.recording.confidence : null,
        transcriptSource: a.source,
      })),
    };
    try {
      const res = await fetch("/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scoring failed.");
      setResult(data as AssessmentResult);
      setPhase("results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scoring failed.");
      setPhase("review");
    }
  };

  // ---- render -------------------------------------------------------------

  if (!steps) return <div className="card">Loading test…</div>;

  if (phase === "results" && result) {
    return <Results result={result} answers={answers} exam={exam} />;
  }

  if (phase === "setup") {
    return (
      <div className="card stack">
        <h1>{info.name}</h1>
        <p className="muted">{info.description}</p>
        <ul className="parts">
          {info.parts.map((p) => (
            <li key={p.id}>
              <strong>{p.title}.</strong> {p.instructions}
            </li>
          ))}
        </ul>
        <div className="notice">
          Find a quiet room and use headphones with a microphone if you can. Each answer is recorded and stops
          automatically when time runs out, just like the real exam.
          {!canTranscribe && (
            <p>
              <strong>Your browser can't transcribe speech.</strong> Use Chrome or Edge, or type what you said in the
              review screen before scoring.
            </p>
          )}
        </div>
        <label className="row">
          <input type="checkbox" checked={tts} onChange={(e) => setTts(e.target.checked)} /> Read questions aloud
        </label>
        {recorder.micError && <p className="error">{recorder.micError}</p>}
        <div className="row">
          <button className="primary" onClick={startTest}>
            Allow microphone and start
          </button>
          <Link href="/">Back</Link>
        </div>
      </div>
    );
  }

  if (phase === "review" || phase === "assessing") {
    const pending = answers.some((a) => a.transcribing);
    return (
      <div className="stack">
        <div className="card stack">
          <h1>Review your answers</h1>
          <p className="muted">
            Listen back and check the transcripts. Only fix words the speech recognition got wrong. Changing your
            grammar or vocabulary here makes the score less accurate.
          </p>
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button className="primary" onClick={submit} disabled={pending || phase === "assessing"}>
              {phase === "assessing" ? "Scoring… this can take a minute" : pending ? "Transcribing…" : "Get my score"}
            </button>
          </div>
        </div>
        {answers.map((a, i) => (
          <div className="card stack" key={a.step.id}>
            <div className="muted small">{info.parts.find((p) => p.id === a.step.partId)?.title}</div>
            <strong>{a.step.prompt}</strong>
            {a.recording.url && <audio controls src={a.recording.url} />}
            <textarea
              rows={4}
              value={a.transcript}
              disabled={a.transcribing || phase === "assessing"}
              placeholder={a.transcribing ? "Transcribing…" : "No speech recognised. Type what you said."}
              onChange={(e) => {
                const text = e.target.value;
                setAnswers((prev) =>
                  prev.map((x, j) => (j === i ? { ...x, transcript: text, source: x.source === "none" ? "typed" : x.source } : x)),
                );
              }}
            />
            <div className="muted small">
              Spoke {formatTime(a.recording.seconds)} of {formatTime(a.step.speakSeconds)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!step || !part) return null;

  const progress = `${index + 1} / ${steps.length}`;

  if (phase === "partIntro") {
    return (
      <div className="card stack">
        <div className="muted small">Question {progress}</div>
        <h2>{part.title}</h2>
        <p>{part.instructions}</p>
        <div className="row">
          <button className="primary" onClick={() => beginStep(step)}>
            Start this part
          </button>
        </div>
      </div>
    );
  }

  const speaking = phase === "speaking";
  const timerLabel = phase === "prep" ? "Preparation" : speaking ? "Speaking" : phase === "reading" ? "Get ready" : "Saving";
  const total = phase === "prep" ? step.prepSeconds : step.speakSeconds;

  return (
    <div className="stack">
      <div className="card stack">
        <div className="row spread">
          <span className="muted small">
            {part.title} · Question {progress}
          </span>
          <span className={`timer ${speaking ? "live" : ""}`}>
            {timerLabel} {phase === "prep" || speaking ? formatTime(remaining) : ""}
          </span>
        </div>
        {(phase === "prep" || speaking) && (
          <div className="bar">
            <div style={{ width: `${Math.max(0, Math.min(100, (remaining / total) * 100))}%` }} />
          </div>
        )}
        <QuestionCard step={step} />
      </div>

      <div className="card stack">
        {phase === "prep" && (
          <>
            <p>Prepare your answer. Recording starts automatically when the preparation time ends.</p>
            <textarea rows={4} placeholder="Notes (not scored)" />
            <div className="row">
              <button onClick={beginSpeaking}>Start speaking now</button>
            </div>
          </>
        )}
        {phase === "reading" && <p>{tts ? "Listen to the question…" : "Read the question…"} Recording starts in a moment.</p>}
        {speaking && (
          <>
            <div className="row">
              <span className="rec">● Recording</span>
              <div className="meter">
                <div style={{ width: `${recorder.level * 100}%` }} />
              </div>
            </div>
            {recorder.speechSupported && (
              <p className="live-text">{recorder.liveText || <span className="muted">Start speaking…</span>}</p>
            )}
            <div className="row">
              <button className="primary" onClick={() => void finishAnswer()}>
                I&apos;ve finished my answer
              </button>
            </div>
          </>
        )}
        {phase === "saving" && <p>Saving your answer…</p>}
      </div>
    </div>
  );
}

function QuestionCard({ step }: { step: Step }) {
  return (
    <div className="question stack">
      <p className="prompt">{step.prompt}</p>
      {step.bullets && (
        <ul>
          {step.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      )}
      {step.pictures && (
        <div className="pictures">
          {step.pictures.map((p) => (
            <figure key={p.label}>
              <div className="emoji" aria-hidden>
                {p.emoji}
              </div>
              <figcaption>
                <strong>{p.label}.</strong> {p.description}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {step.forList && step.againstList && (
        <div className="lists">
          <div>
            <strong>For</strong>
            <ul>
              {step.forList.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
          <div>
            <strong>Against</strong>
            <ul>
              {step.againstList.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
