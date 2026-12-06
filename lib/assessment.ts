import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { EXAMS, type ExamId } from "./exams";
import { CEFR_RUBRIC, IELTS_RUBRIC } from "./rubrics";
import {
  CRITERIA,
  answerMetrics,
  cefrLevel,
  cefrOverall,
  clamp,
  ieltsOverall,
  ieltsToCefr,
  type Criterion,
} from "./scoring";

// ---------------------------------------------------------------------------
// Request and result types (shared with the client)
// ---------------------------------------------------------------------------

export const AnswerInput = z.object({
  stepId: z.string().max(100),
  partId: z.string().max(100),
  question: z.string().max(4000),
  transcript: z.string().max(20000),
  speakingSeconds: z.number().min(0).max(600),
  allowedSeconds: z.number().min(0).max(600),
  /** Average speech-recognition confidence from 0 to 1, when the browser gives one. */
  asrConfidence: z.number().min(0).max(1).nullable(),
  transcriptSource: z.enum(["server", "browser", "typed", "none"]),
});

export const AssessRequest = z.object({
  exam: z.enum(["ielts", "cefr"]),
  answers: z.array(AnswerInput).min(1).max(40),
});

export type AnswerInputT = z.infer<typeof AnswerInput>;
export type AssessRequestT = z.infer<typeof AssessRequest>;

// What Claude returns.
const CriterionFeedback = z.object({
  criterion: z.enum(CRITERIA),
  score: z.number().describe("IELTS: whole band 0-9. CEFR: integer 0-75."),
  strengths: z.string().describe("What the candidate did well, quoting their words where possible."),
  weaknesses: z.string().describe("What held the score back, quoting their words where possible."),
  how_to_improve: z.array(z.string()).describe("2 to 4 concrete, actionable tips."),
});

const AnswerFeedback = z.object({
  step_id: z.string(),
  comment: z.string().describe("One or two sentences on this answer: task response, development, notable errors."),
  corrections: z
    .array(z.object({ original: z.string(), corrected: z.string(), note: z.string() }))
    .describe("Up to 3 of the most useful corrections from this answer. Empty if none."),
  better_version: z.string().describe("A short model rewrite of part of the answer at one level higher than the candidate."),
});

const ModelAssessment = z.object({
  criteria: z.array(CriterionFeedback).describe("Exactly one entry per criterion, in the order given."),
  summary: z.string().describe("3 to 5 sentence overall summary addressed to the candidate as 'you'."),
  answers: z.array(AnswerFeedback).describe("One entry per answer, in order."),
  pronunciation_reliability: z
    .enum(["low", "medium", "high"])
    .describe("How reliable the pronunciation score is, given that only a transcript and metrics were available."),
  next_steps: z.array(z.string()).describe("3 study priorities for the next two weeks."),
});

export type ModelAssessmentT = z.infer<typeof ModelAssessment>;

export interface AssessmentResult extends ModelAssessmentT {
  exam: ExamId;
  overall: number;
  /** IELTS: 0-9. CEFR: 0-75. */
  scale: number;
  level: string;
  model: string;
}

// ---------------------------------------------------------------------------
// Prompt
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are an experienced, certified speaking examiner for IELTS and for Uzbekistan's CEFR Multilevel English exam. You score mock speaking tests and give feedback that helps candidates improve.

How to work:
- Score strictly against the rubric provided. Be calibrated like a real examiner: do not inflate scores to be encouraging, and do not punish a single slip. A candidate with an accent who is easy to understand is not penalised for the accent itself.
- You receive automatic speech-recognition (ASR) transcripts, not audio. ASR drops filler words and may silently fix or garble words. Treat odd words that sound like a plausible word as likely recognition errors, not vocabulary errors. Judge pronunciation only from indirect evidence: ASR confidence, garbled or misrecognised words, and how much of the answer was recognised. Say so in the pronunciation feedback and set pronunciation_reliability accordingly.
- Use the timing metrics for fluency: speaking time compared with time allowed, words per minute (roughly 100 to 160 wpm is natural; well below 80 suggests hesitation), and very short answers.
- An empty or near-empty transcript means the candidate did not answer or was not recognised; reflect that in task achievement and mention it.
- Quote the candidate's own words in strengths, weaknesses and corrections.
- Write feedback in clear, simple English that a B1 learner can follow. Address the candidate as "you".`;

function formatAnswers(answers: AnswerInputT[], exam: ExamId): string {
  const parts = EXAMS[exam].parts;
  return answers
    .map((a, i) => {
      const part = parts.find((p) => p.id === a.partId);
      const m = answerMetrics(a.transcript, a.speakingSeconds);
      const conf = a.asrConfidence == null ? "not available" : a.asrConfidence.toFixed(2);
      return [
        `<answer index="${i + 1}" step_id="${a.stepId}">`,
        `Part: ${part?.title ?? a.partId} (targets: ${part?.focus ?? "n/a"})`,
        `Question shown to candidate:\n${a.question}`,
        `Time allowed: ${a.allowedSeconds}s. Time spoken: ${m.speakingSeconds}s. Words: ${m.wordCount}. Words per minute: ${m.wordsPerMinute}. ASR confidence: ${conf}. Transcript source: ${a.transcriptSource}.`,
        `Transcript:\n${a.transcript.trim() || "(no speech recognised)"}`,
        `</answer>`,
      ].join("\n");
    })
    .join("\n\n");
}

export function buildUserPrompt(req: AssessRequestT): string {
  const exam = EXAMS[req.exam];
  const rubric = req.exam === "ielts" ? IELTS_RUBRIC : CEFR_RUBRIC;
  const scale =
    req.exam === "ielts"
      ? "Give each criterion a whole band from 0 to 9."
      : "Give each criterion an integer score from 0 to 75.";
  return [
    `Exam: ${exam.name}`,
    `<rubric>\n${rubric}\n</rubric>`,
    `<candidate_answers>\n${formatAnswers(req.answers, req.exam)}\n</candidate_answers>`,
    `Assess the whole test. ${scale} Return criteria in this order: ${CRITERIA.join(", ")}. Return one answers entry per answer, using its step_id.`,
  ].join("\n\n");
}

// ---------------------------------------------------------------------------
// Claude call
// ---------------------------------------------------------------------------

export const DEFAULT_MODEL = "claude-opus-5-5";

export async function assess(req: AssessRequestT, client = new Anthropic()): Promise<AssessmentResult> {
  const model = process.env.ASSESSOR_MODEL || DEFAULT_MODEL;

  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: betaZodOutputFormat(ModelAssessment) },
    // If a safety classifier declines the request, the API retries it on a
    // fallback model chosen by the server instead of failing.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(req) }],
  });

  if (response.stop_reason === "refusal") {
    throw new AssessmentError("The assessor declined to score this test. Please try again.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new AssessmentError("The assessment was cut off before it finished. Please try again.");
  }
  const parsed = response.parsed_output;
  if (!parsed) throw new AssessmentError("The assessor returned an unreadable result. Please try again.");

  return finalize(req.exam, parsed, response.model);
}

/** Clamp scores, order criteria, and compute the overall score in code. */
export function finalize(exam: ExamId, parsed: ModelAssessmentT, model: string): AssessmentResult {
  const scale = exam === "ielts" ? 9 : 75;
  const byCriterion = new Map<Criterion, (typeof parsed.criteria)[number]>();
  for (const c of parsed.criteria) {
    if (!byCriterion.has(c.criterion)) byCriterion.set(c.criterion, { ...c, score: Math.round(clamp(c.score, 0, scale)) });
  }
  const criteria = CRITERIA.map(
    (name) =>
      byCriterion.get(name) ?? {
        criterion: name,
        score: 0,
        strengths: "",
        weaknesses: "The assessor did not return a score for this criterion.",
        how_to_improve: [],
      },
  );
  const scores = criteria.map((c) => c.score);
  const overall = exam === "ielts" ? ieltsOverall(scores) : cefrOverall(scores);
  const level = exam === "ielts" ? ieltsToCefr(overall) : cefrLevel(overall);
  return { ...parsed, criteria, exam, overall, scale, level, model };
}

export class AssessmentError extends Error {}
