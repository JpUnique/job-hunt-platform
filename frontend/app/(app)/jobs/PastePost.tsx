"use client";
import { useState } from "react";
import type { RankedJob } from "@cv-forge/core";
import { Meter } from "@/components/ui";
import { AlertIcon, CheckIcon, ShieldIcon } from "@/components/icons";

export default function PastePost() {
  const [text, setText] = useState("");
  const [company, setCompany] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<RankedJob | null>(null);
  async function check() {
    setBusy(true);
    const res = await fetch("/api/check-post", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, company: company || undefined, url: url || undefined }) });
    setR(await res.json());
    setBusy(false);
  }
  return (
    <section className="card">
      <div className="card-head"><h2>Is this post real?</h2><ShieldIcon width={18} height={18} className="quiet" /></div>
      <p className="quiet small">Paste a recruiter post from X, LinkedIn, WhatsApp or email. It runs the same scam, ghost-job, location and fit checks.</p>
      <div className="stack" style={{ gap: 8 }}>
        <textarea style={{ minHeight: 130 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the post" />
        <input placeholder="Company, if known" value={company} onChange={(e) => setCompany(e.target.value)} />
        <input placeholder="Link to the post (optional)" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className="btn" onClick={check} disabled={!text.trim() || busy}>{busy ? "Checking..." : "Check post"}</button>
      </div>
      {r && (
        <div className="stack mt" style={{ gap: 10 }}>
          {r.hidden
            ? <div className="callout bad"><AlertIcon /><div><b>Skip it.</b> {r.hiddenReason}</div></div>
            : <div className="callout good"><CheckIcon /><div><b>Looks real enough to consider.</b></div></div>}
          <Meter label="Trust" value={r.trust.score} />
          <Meter label="Skill fit" value={r.fit.score} />
          {r.trust.reasons.length > 0 && <p className="small quiet">{r.trust.reasons.join(" ")}</p>}
          <p className="small quiet">{r.eligibility.reason}</p>
        </div>
      )}
    </section>
  );
}
