import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { AssessRequest, AssessmentError, assess } from "@/lib/assessment";

export const runtime = "nodejs";
// Scoring with adaptive thinking can take a minute or two.
export const maxDuration = 300;

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return NextResponse.json(
      { error: "The server has no ANTHROPIC_API_KEY. Add it to .env.local and restart." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = AssessRequest.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request.", details: parsed.error.issues }, { status: 400 });
  }

  try {
    const result = await assess(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AssessmentError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({ error: "The Anthropic API key was rejected." }, { status: 500 });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Too many requests right now. Wait a minute and try again." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Anthropic API error", err.status, err.message);
      return NextResponse.json({ error: "The scoring service failed. Please try again." }, { status: 502 });
    }
    console.error(err);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
