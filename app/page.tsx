import Link from "next/link";
import { EXAMS } from "@/lib/exams";

export default function Home() {
  return (
    <div className="stack">
      <div className="card stack">
        <h1>Practise your speaking test</h1>
        <p className="muted">
          Take a full mock speaking test with real exam timing. Your answers are recorded, transcribed and scored
          against the official criteria: fluency and coherence, vocabulary, grammar and pronunciation. You get a score
          and detailed written feedback.
        </p>
      </div>
      <div className="exams">
        {Object.values(EXAMS).map((e) => (
          <Link key={e.id} href={`/test/${e.id}`} className="card exam stack">
            <h2>{e.name}</h2>
            <p className="muted">{e.description}</p>
            <span className="cta">Start {e.shortName} mock →</span>
          </Link>
        ))}
      </div>
      <p className="muted small">
        Works best in Chrome or Edge on a computer. Scores are AI estimates for practice, not official results.
      </p>
    </div>
  );
}
