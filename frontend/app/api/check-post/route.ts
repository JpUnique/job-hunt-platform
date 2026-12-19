import { NextResponse } from "next/server";
import { fromPastedPost, rankJobs } from "@cv-forge/core";
import { loadProfile } from "@/lib/data";

/** Runs a pasted recruiter or HR post through the trust, location and fit checks. */
export async function POST(req: Request) {
  const body = (await req.json()) as { text: string; url?: string; company?: string; title?: string; poster?: string; postedAt?: string };
  if (!body.text?.trim()) return NextResponse.json({ error: "Paste the post text." }, { status: 400 });
  const [ranked] = rankJobs(loadProfile(), [fromPastedPost(body)]);
  return NextResponse.json(ranked);
}
