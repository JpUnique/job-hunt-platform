import { NextResponse } from "next/server";
import type { RankedJob } from "@cv-forge/core";
import { loadShortlist } from "@/lib/data";

/** One shortlisted job by key, so the Tailor screen can start from it without copy and paste. */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  const r = loadShortlist<RankedJob>().find((x) => x.key === key);
  if (!r) return NextResponse.json({ error: "Job not found in the current shortlist." }, { status: 404 });
  const { title, company, url, location, description } = r.job;
  return NextResponse.json({ title, company, url, location, posting: `${title} at ${company}\n${location}\n\n${description}` });
}
