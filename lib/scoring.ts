// Pure scoring helpers. No imports, so they run in the browser, on the
// server and under `node --test`.

export const CRITERIA = [
  "fluency_coherence",
  "lexical_resource",
  "grammatical_range_accuracy",
  "pronunciation",
] as const;

export type Criterion = (typeof CRITERIA)[number];

export const CRITERION_LABELS: Record<Criterion, string> = {
  fluency_coherence: "Fluency and coherence",
  lexical_resource: "Lexical resource",
  grammatical_range_accuracy: "Grammatical range and accuracy",
  pronunciation: "Pronunciation",
};

/**
 * IELTS overall speaking band: the mean of the four criteria rounded to the
 * nearest half band. A mean ending in .25 rounds up to .5, and .75 rounds up
 * to the next whole band.
 */
export function ieltsOverall(bands: number[]): number {
  if (bands.length === 0) return 0;
  const mean = bands.reduce((a, b) => a + b, 0) / bands.length;
  return Math.round(mean * 2) / 2;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * CEFR Multilevel score bands on the 0 to 75 scale. These are the cut-offs
 * commonly published for the Uzbekistan Multilevel exam; edit them here if the
 * official bands change.
 */
export const CEFR_BANDS: { min: number; level: string }[] = [
  { min: 65, level: "C1" },
  { min: 51, level: "B2" },
  { min: 38, level: "B1" },
  { min: 0, level: "Below B1" },
];

export function cefrLevel(score: number): string {
  const s = clamp(Math.round(score), 0, 75);
  return CEFR_BANDS.find((b) => s >= b.min)!.level;
}

/** CEFR overall: the mean of the criterion scores (each 0 to 75), rounded. */
export function cefrOverall(scores: number[]): number {
  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/** Rough IELTS-band to CEFR mapping, as published by IELTS. */
export function ieltsToCefr(band: number): string {
  if (band >= 8.5) return "C2";
  if (band >= 7) return "C1";
  if (band >= 5.5) return "B2";
  if (band >= 4) return "B1";
  return "A2 or below";
}

export interface AnswerMetrics {
  wordCount: number;
  speakingSeconds: number;
  wordsPerMinute: number;
}

export function answerMetrics(transcript: string, speakingSeconds: number): AnswerMetrics {
  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
  const minutes = speakingSeconds / 60;
  return {
    wordCount,
    speakingSeconds: Math.round(speakingSeconds),
    wordsPerMinute: minutes > 0 ? Math.round(wordCount / minutes) : 0,
  };
}
