# AIspeak.uz: Speaking Mock Assessor

A web app for practising the **IELTS Speaking** test and the **CEFR Multilevel Speaking** exam (Uzbekistan). It runs a full mock test with real exam timing, records each answer, transcribes it, and uses Claude (`claude-opus-5-5`) to score it against the speaking criteria with written feedback.

## What it does

1. **Choose an exam.** Each test is built from a random set of questions.
   - **IELTS:** Part 1 (6 short questions, 30 s each), Part 2 (cue card, 1 min preparation, 2 min talk), Part 3 (4 discussion questions, 60 s each).
   - **CEFR Multilevel:** Part 1.1 (3 personal questions, 30 s each), Part 1.2 (compare two pictures, 45 s + 30 s + 30 s), Part 2 (3 questions together, 1 min preparation, 2 min talk), Part 3 (argument with for and against lists, 1 min preparation, 2 min talk).
2. **Take the test.** Questions can be read aloud. Preparation and speaking timers run automatically, and recording stops when time is up, as in the real exam.
3. **Review.** Listen back to each answer and fix any words the speech recognition got wrong.
4. **Get scored.** Claude scores four criteria: fluency and coherence, lexical resource, grammatical range and accuracy, and pronunciation. You get:
   - IELTS: a band from 0 to 9 for each criterion and an overall band (the mean, rounded to the nearest half band).
   - CEFR: a score from 0 to 75 for each criterion, an overall score, and a level (Below B1, B1, B2, C1).
   - Strengths, weaknesses and tips for each criterion, corrections and a stronger model version for each answer, and three study priorities.

## Setup

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env.local
# edit .env.local and set ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000 in **Chrome or Edge**. Allow microphone access when asked.

### Environment variables

| Variable | Required | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Used to score tests with Claude. Create one in the [Claude Console](https://console.anthropic.com/). |
| `ASSESSOR_MODEL` | No | Claude model for scoring. Default `claude-opus-5-5`. |
| `OPENAI_API_KEY` | No | Turns on server-side speech-to-text with OpenAI's transcription API, which is more accurate than the browser's. |
| `TRANSCRIBE_MODEL` | No | Transcription model when `OPENAI_API_KEY` is set. Default `gpt-4o-transcribe`. |

## How transcription works

- **Default:** the browser's built-in speech recognition (Web Speech API) transcribes live while you speak. It is free and needs no key, but works only in Chrome and Edge, and it sends audio to the browser vendor's speech service.
- **Optional:** with `OPENAI_API_KEY` set, each recording is also uploaded to `/api/transcribe` after the answer, and that transcript replaces the browser's one. It is asked to keep fillers and mistakes verbatim, which helps the fluency and grammar scores.
- In other browsers with no server transcription, you can type what you said on the review screen.

## How scoring works

`lib/assessment.ts` sends Claude the exam rubric (`lib/rubrics.ts`), each question as the candidate saw it, the transcript, and timing metrics (time spoken against time allowed, words per minute, speech recognition confidence). Claude returns structured JSON (validated with Zod). Scores are clamped to the scale, and the overall score and level are computed in code (`lib/scoring.ts`), not by the model.

The request uses adaptive thinking at `high` effort, and server-side refusal fallbacks (`fallbacks: "default"`), so a rare safety decline is retried on another model instead of failing.

## Limitations

- **Pronunciation is an estimate.** Claude reads a transcript, not the audio, so it judges pronunciation from indirect signs: recognition confidence, garbled words, and fluency. The results page says how reliable that score is. A future version could add an audio-based pronunciation service.
- **CEFR level cut-offs** (B1 38 to 50, B2 51 to 64, C1 65 to 75) are the commonly published Multilevel bands. They live in `CEFR_BANDS` in `lib/scoring.ts`; check them against the latest official guidance.
- **Pictures in CEFR Part 1.2** are shown as short text descriptions with an icon, not photos. Add real images to the question bank in `lib/exams.ts` if you have rights to use them.
- The rubric text is a condensed paraphrase of the public IELTS band descriptors and the CEFR Companion Volume, written for the assessor; it is not official text.
- Scores are AI estimates for practice, not official results.

## Project layout

```
app/
  page.tsx                 exam picker
  test/[exam]/page.tsx     test page (server), renders TestRunner
  api/assess/route.ts      scores a finished test with Claude
  api/transcribe/route.ts  optional server-side transcription
components/
  TestRunner.tsx           test flow: parts, timers, recording, review
  useRecorder.ts           microphone, MediaRecorder, live speech recognition
  Results.tsx              score report
lib/
  exams.ts                 exam formats and question banks
  rubrics.ts               scoring rubrics given to Claude
  assessment.ts            prompt, output schema, Claude call
  scoring.ts               band rounding, CEFR levels, metrics
```

## Scripts

- `npm run dev` starts the dev server.
- `npm run build` and `npm start` run a production build.
- `npm run typecheck` checks types.
- `npm test` runs the scoring unit tests.

## Deploying

Domenni ulash bo'yicha o'zbekcha qo'llanma: [DOMAIN_UZ.md](DOMAIN_UZ.md).

The app is a standard Next.js app and deploys to Vercel or any Node host. Set `ANTHROPIC_API_KEY` in the host's environment. Scoring can take a minute or two, so the assess route sets `maxDuration = 300`; on Vercel that needs a plan that allows it.

## Standalone site and automatic scoring

`pages/` is the static version published on the `gh-pages` branch (https://greatwmdbobur-web.github.io/speaking-mock-assessor/). It scores automatically through a small Cloudflare Worker in `worker/` that keeps the AI key (OpenAI, Gemini or Groq) secret. See [worker/README.md](worker/README.md) for setup, in English and Uzbek.
