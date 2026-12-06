import { NextResponse } from "next/server";

// Optional server-side speech-to-text. Enabled only when OPENAI_API_KEY is
// set; otherwise the client falls back to the browser's speech recognition.

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BYTES = 25 * 1024 * 1024; // OpenAI's upload limit

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "Server transcription is not configured." }, { status: 501 });
  }

  const form = await request.formData();
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "No audio received." }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return NextResponse.json({ error: "Recording is too large." }, { status: 413 });
  }

  const upstream = new FormData();
  const type = audio.type || "audio/webm";
  const ext = type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : "webm";
  upstream.append("file", audio, `answer.${ext}`);
  upstream.append("model", process.env.TRANSCRIBE_MODEL || "gpt-4o-transcribe");
  upstream.append("language", "en");
  // Ask for a verbatim transcript so hesitations and errors stay visible to the assessor.
  upstream.append(
    "prompt",
    "Verbatim transcript of an English learner in a speaking exam. Keep fillers (um, uh), repetitions and grammar mistakes exactly as spoken.",
  );

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: upstream,
  });
  if (!res.ok) {
    console.error("Transcription failed", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "Transcription failed." }, { status: 502 });
  }
  const data = (await res.json()) as { text?: string };
  return NextResponse.json({ text: data.text ?? "" });
}
