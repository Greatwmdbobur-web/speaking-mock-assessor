"use client";

import Link from "next/link";
import type { AssessmentResult } from "@/lib/assessment";
import { EXAMS, type ExamId, type Step } from "@/lib/exams";
import { CRITERION_LABELS } from "@/lib/scoring";

interface AnswerLike {
  step: Step;
  transcript: string;
  recording: { url: string | null };
}

export function Results({ result, answers, exam }: { result: AssessmentResult; answers: AnswerLike[]; exam: ExamId }) {
  const info = EXAMS[exam];
  const isIelts = exam === "ielts";
  const overallLabel = isIelts ? `Band ${result.overall.toFixed(1)}` : `${result.overall} / 75`;

  return (
    <div className="stack">
      <div className="card stack">
        <div className="muted small">{info.name} · mock result</div>
        <div className="overall">
          <div>
            <div className="big">{overallLabel}</div>
            <div className="muted">{isIelts ? `About CEFR ${result.level}` : `CEFR level: ${result.level}`}</div>
          </div>
        </div>
        <p>{result.summary}</p>
        <div className="row no-print">
          <button onClick={() => window.print()}>Print or save as PDF</button>
          {/* Full page load so a fresh random test is built. */}
          <a href={`/test/${exam}`}>Take another test</a>
          <Link href="/">Home</Link>
        </div>
      </div>

      <div className="criteria">
        {result.criteria.map((c) => (
          <div className="card stack" key={c.criterion}>
            <div className="row spread">
              <strong>{CRITERION_LABELS[c.criterion]}</strong>
              <span className="score">{isIelts ? c.score : `${c.score}/75`}</span>
            </div>
            <div className="bar">
              <div style={{ width: `${(c.score / result.scale) * 100}%` }} />
            </div>
            {c.strengths && (
              <p>
                <strong>Strengths: </strong>
                {c.strengths}
              </p>
            )}
            {c.weaknesses && (
              <p>
                <strong>To work on: </strong>
                {c.weaknesses}
              </p>
            )}
            {c.how_to_improve.length > 0 && (
              <ul>
                {c.how_to_improve.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
            {c.criterion === "pronunciation" && result.pronunciation_reliability !== "high" && (
              <p className="muted small">
                Pronunciation is estimated from the transcript and timing, not from the audio itself, so treat this
                score as a rough guide (reliability: {result.pronunciation_reliability}).
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="card stack">
        <h2>Your next steps</h2>
        <ol>
          {result.next_steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </div>

      <h2>Answer by answer</h2>
      {answers.map((a) => {
        const fb = result.answers.find((x) => x.step_id === a.step.id);
        return (
          <div className="card stack" key={a.step.id}>
            <div className="muted small">{info.parts.find((p) => p.id === a.step.partId)?.title}</div>
            <strong>{a.step.prompt}</strong>
            {a.recording.url && <audio className="no-print" controls src={a.recording.url} />}
            <blockquote>{a.transcript || <em>No speech recognised.</em>}</blockquote>
            {fb && (
              <>
                <p>{fb.comment}</p>
                {fb.corrections.length > 0 && (
                  <table className="corrections">
                    <thead>
                      <tr>
                        <th>You said</th>
                        <th>Better</th>
                        <th>Why</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fb.corrections.map((c, i) => (
                        <tr key={i}>
                          <td className="wrong">{c.original}</td>
                          <td className="right">{c.corrected}</td>
                          <td>{c.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {fb.better_version && (
                  <details>
                    <summary>See a stronger version</summary>
                    <p>{fb.better_version}</p>
                  </details>
                )}
              </>
            )}
          </div>
        );
      })}

      <p className="muted small">
        This is an AI estimate for practice, not an official score. Scored by {result.model}.
      </p>
    </div>
  );
}
