"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Change, Finding, TailorPlan } from "@cv-forge/core";
import { AlertIcon, CheckIcon, CopyIcon, DownloadIcon } from "@/components/icons";

interface Result {
  plan: TailorPlan;
  findings: Finding[];
  changes: Change[];
  model: string;
  usage: { input_tokens: number; output_tokens: number };
}

function Steps({ at }: { at: 1 | 2 | 3 }) {
  const names = ["Paste the posting", "Review changes", "Download and apply"];
  return (
    <div className="steps">
      {names.map((n, i) => (
        <div key={n} className="row" style={{ gap: 8 }}>
          {i > 0 && <span className="step-sep" />}
          <span className={`step${i + 1 <= at ? " on" : ""}`}><b>{i + 1}</b>{n}</span>
        </div>
      ))}
    </div>
  );
}

export default function TailorFlow() {
  const params = useSearchParams();
  const jobKey = params.get("job");
  const [posting, setPosting] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const [pages, setPages] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!jobKey) return;
    void fetch(`/api/job?key=${encodeURIComponent(jobKey)}`).then(async (res) => {
      if (!res.ok) return;
      const j = (await res.json()) as { posting: string; url: string };
      setPosting(j.posting);
      setJobUrl(j.url);
    });
  }, [jobKey]);

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    setPages(null);
    setSaved(false);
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

  async function saveToTracker() {
    if (!result) return;
    const p = result.plan.posting;
    await fetch("/api/applications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "add", company: p.company, title: p.title, url: jobUrl, source: jobKey ? "shortlist" : "pasted", status: "saved" }),
    });
    setSaved(true);
  }

  async function copyNote() {
    if (!result) return;
    await navigator.clipboard.writeText(`${result.plan.coverNote.subject}\n\n${result.plan.coverNote.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const toggle = (id: string) => setAccepted((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  const violations = result?.findings.filter((f) => f.severity === "violation") ?? [];
  const warnings = result?.findings.filter((f) => f.severity !== "violation") ?? [];

  return (
    <>
      <Steps at={!result ? 1 : pages === null ? 2 : 3} />

      <section className="card">
        <label className="field">
          Job posting
          <textarea value={posting} onChange={(e) => setPosting(e.target.value)} placeholder="Paste the whole posting: title, company, responsibilities and requirements." />
        </label>
        <div className="row between mt">
          <span className="quiet small">{posting.trim().length < 200 ? "Paste at least a few paragraphs." : `${posting.trim().split(/\s+/).length} words`}</span>
          <button className="btn" onClick={run} disabled={busy || posting.trim().length < 200}>
            {busy ? <><span className="spinner" />Tailoring, about a minute</> : result ? "Tailor again" : "Tailor my CV"}
          </button>
        </div>
        {error && <div className="callout bad mt"><AlertIcon /><div>{error}</div></div>}
      </section>

      {result && (
        <div className="split mt">
          <div className="stack">
            <section className="card">
              <div className="card-head">
                <h2>Proposed changes</h2>
                <span className="badge brand">{accepted.size} of {result.changes.length} accepted</span>
              </div>
              {result.changes.length === 0 && <p className="quiet">No changes proposed; your master CV already fits.</p>}
              <div className="stack">
                {result.changes.map((c) => (
                  <div key={c.id} className={`change${accepted.has(c.id) ? "" : " off"}`}>
                    <label className="row" style={{ cursor: "pointer" }}>
                      <input type="checkbox" checked={accepted.has(c.id)} onChange={() => toggle(c.id)} />
                      <b>{c.where}</b> <span className="badge">{c.kind}</span>
                    </label>
                    <div className="diff">
                      <div className="before"><span className="diff-label">Now</span>{c.before}</div>
                      <div className="after"><span className="diff-label">Proposed</span>{c.after}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2>Cover note</h2>
                <button className="btn ghost sm" onClick={copyNote}><CopyIcon />{copied ? "Copied" : "Copy"}</button>
              </div>
              <p><b>Subject:</b> {result.plan.coverNote.subject}</p>
              <p style={{ whiteSpace: "pre-wrap", color: "var(--ink-2)" }}>{result.plan.coverNote.body}</p>
              <p className="quiet small">Edit it in your own words before you send.</p>
            </section>
          </div>

          <aside className="stack sticky">
            <section className="card">
              <h2>{result.plan.posting.title}</h2>
              <p className="quiet small" style={{ marginTop: -8 }}>{result.plan.posting.company}</p>
              <div className="stack" style={{ gap: 8 }}>
                <button className="btn" onClick={download}><DownloadIcon />Download PDF</button>
                <button className="btn ghost" onClick={saveToTracker} disabled={saved}>{saved ? "Saved to applications" : "Save to applications"}</button>
                {pages !== null && (
                  <span className={`badge ${pages > 2 ? "bad" : "good"}`}>{pages} pages{pages > 2 ? ": reject a few bullets to get back to two" : ""}</span>
                )}
              </div>
            </section>

            <section className="card">
              <h2>Truth check</h2>
              {result.findings.length === 0 ? (
                <div className="callout good"><CheckIcon /><div>No problems found.</div></div>
              ) : (
                <div className="stack" style={{ gap: 8 }}>
                  {violations.map((f, i) => <div key={`v${i}`} className="callout bad small"><AlertIcon /><div><b>Reverted.</b> {f.where}: {f.message}</div></div>)}
                  {warnings.map((f, i) => <div key={`w${i}`} className="callout warn small"><AlertIcon /><div><b>Check.</b> {f.where}: {f.message}</div></div>)}
                </div>
              )}
            </section>

            <section className="card">
              <h2>Gaps</h2>
              {result.plan.gaps.length === 0 ? <p className="quiet small">Nothing the posting asks for is missing.</p> : (
                <div className="list">
                  {result.plan.gaps.map((g, i) => <div key={i} className="list-item small"><div><b>{g.requirement}</b><div className="quiet">{g.note}</div></div></div>)}
                </div>
              )}
            </section>
            <p className="quiet small">{result.model}, {result.usage.input_tokens.toLocaleString()} in / {result.usage.output_tokens.toLocaleString()} out tokens.</p>
          </aside>
        </div>
      )}
    </>
  );
}
