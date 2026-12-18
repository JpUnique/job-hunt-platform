"use client";
import { useState } from "react";
import type { Change, Finding, TailorPlan } from "@cv-forge/core";

interface Result {
  plan: TailorPlan;
  findings: Finding[];
  changes: Change[];
  model: string;
  usage: { input_tokens: number; output_tokens: number };
}

export default function TailorPage() {
  const [posting, setPosting] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const [pages, setPages] = useState<number | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    const res = await fetch("/api/tailor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ posting }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error);
    setResult(data);
    setAccepted(new Set((data.changes as Change[]).map((c) => c.id)));
  }

  async function download() {
    if (!result) return;
    const p = result.plan.posting;
    const res = await fetch("/api/render", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ plan: result.plan, accepted: [...accepted], filename: `Johnpaul_Nwaekwu_CV_${p.company}_${p.title}` }),
    });
    setPages(Number(res.headers.get("x-page-count")));
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = res.headers.get("content-disposition")?.match(/filename="(.+)"/)?.[1] ?? "cv.pdf";
    a.click();
    URL.revokeObjectURL(url);
  }

  const toggle = (id: string) => setAccepted((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  return (
    <>
      <h1>Tailor a CV</h1>
      <p className="quiet">Paste the whole posting. Nothing is added that is not in your profile; every change below is yours to accept or reject.</p>
      <textarea value={posting} onChange={(e) => setPosting(e.target.value)} placeholder="Paste the job posting here" />
      <div className="row" style={{ marginTop: 10 }}>
        <button onClick={run} disabled={busy || posting.trim().length < 200}>{busy ? "Tailoring, about a minute..." : "Tailor"}</button>
        {error && <span className="violation">{error}</span>}
      </div>

      {result && (
        <>
          <h2>{result.plan.posting.title} at {result.plan.posting.company}</h2>

          <h2>Truth check</h2>
          {result.findings.length === 0 ? <p className="ok">No problems found.</p> : result.findings.map((f, i) => (
            <div key={i} className={f.severity}>{f.severity === "violation" ? "Fixed: " : "Check: "}{f.where}: {f.message}</div>
          ))}

          <h2>What the posting wants that your profile does not show</h2>
          {result.plan.gaps.length === 0 ? <p>Nothing missing.</p> : result.plan.gaps.map((g, i) => (
            <div key={i} className="card"><b>{g.requirement}</b>: {g.note}</div>
          ))}

          <h2>Proposed changes ({accepted.size} of {result.changes.length} accepted)</h2>
          {result.changes.map((c) => (
            <div key={c.id} className="card">
              <label className="row">
                <input type="checkbox" style={{ width: "auto" }} checked={accepted.has(c.id)} onChange={() => toggle(c.id)} />
                <b>{c.where}</b> <span className="pill">{c.kind}</span>
              </label>
              <div className="diff"><div className="before">{c.before}</div><div className="after">{c.after}</div></div>
            </div>
          ))}

          <div className="row" style={{ margin: "16px 0" }}>
            <button onClick={download}>Download PDF</button>
            {pages !== null && <span className={pages > 2 ? "violation" : "ok"}>{pages} pages{pages > 2 ? ": reject a few bullets to get back to two" : ""}</span>}
          </div>

          <h2>Cover note (edit before you send)</h2>
          <div className="card">
            <p><b>Subject:</b> {result.plan.coverNote.subject}</p>
            <p style={{ whiteSpace: "pre-wrap" }}>{result.plan.coverNote.body}</p>
            <button className="secondary" onClick={() => navigator.clipboard.writeText(`${result.plan.coverNote.subject}\n\n${result.plan.coverNote.body}`)}>Copy</button>
          </div>
          <p className="quiet">{result.model}, {result.usage.input_tokens} input and {result.usage.output_tokens} output tokens.</p>
        </>
      )}
    </>
  );
}
