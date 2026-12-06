import { NextResponse } from "next/server";
import { join } from "node:path";
import { Tracker, type Status } from "@cv-forge/core";
import { DATA_DIR } from "@/lib/data";

const tracker = () => new Tracker(join(DATA_DIR, "applications.json"));

export async function GET() {
  const t = tracker();
  return NextResponse.json({ apps: t.apps, due: t.due(), replyRates: t.replyRates() });
}

export async function POST(req: Request) {
  const body = (await req.json()) as
    | { action: "add"; company: string; title: string; url: string; source: string; status?: Status; cvFile?: string; contact?: string }
    | { action: "status"; id: string; status: Status; note?: string };
  const t = tracker();
  if (body.action === "add") {
    const { action: _action, ...app } = body;
    t.add(app);
  }
  else t.setStatus(body.id, body.status, body.note);
  t.save();
  return NextResponse.json({ ok: true });
}
