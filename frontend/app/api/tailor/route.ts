import { NextResponse } from "next/server";
import { tailor, diffPlan } from "@cv-forge/core";
import { loadProfile } from "@/lib/data";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  const { posting } = (await req.json()) as { posting?: string };
  if (!posting || posting.trim().length < 200) {
    return NextResponse.json({ error: "Paste the full job posting (at least a few paragraphs)." }, { status: 400 });
  }
  try {
    const profile = loadProfile();
    const result = await tailor(profile, posting);
    return NextResponse.json({ ...result, changes: diffPlan(profile, result.plan) });
  } catch (e) {
    const msg = (e as Error).message;
    const friendly = /authentication|api key|apiKey/i.test(msg)
      ? "No Claude API key found. Put ANTHROPIC_API_KEY in frontend/.env.local (or run `ant auth login`) and restart."
      : msg;
    return NextResponse.json({ error: friendly }, { status: 500 });
  }
}
