"use client";
import { useState } from "react";
import type { RankedJob } from "@cv-forge/core";

export default function PastePost() {
  const [text, setText] = useState("");
  const [company, setCompany] = useState("");
  const [url, setUrl] = useState("");
  const [r, setR] = useState<RankedJob | null>(null);
  async function check() {
    const res = await fetch("/api/check-post", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, company: company || undefined, url: url || undefined }) });
    setR(await res.json());
  }
  return (
    <div className="card">
      <b>Check a recruiter or HR post</b>
      <p className="quiet">Paste a post from X, LinkedIn, WhatsApp or email. It goes through the same scam, ghost, location and fit checks.</p>
      <textarea style={{ minHeight: 120 }} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row" style={{ marginTop: 8 }}>
        <input style={{ flex: 1 }} placeholder="Company (if known)" value={company} onChange={(e) => setCompany(e.target.value)} />
        <input style={{ flex: 2 }} placeholder="Link to the post (optional)" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button onClick={check} disabled={!text.trim()}>Check</button>
      </div>
      {r && (
        <div style={{ marginTop: 10 }}>
          <div className={r.hidden ? "violation" : "ok"}>{r.hidden ? `Skip it: ${r.hiddenReason}` : "Looks real enough to consider."}</div>
          <div>Trust {r.trust.score}: {r.trust.reasons.join(" ") || "no red flags"}</div>
          <div>Fit {r.fit.score}: has {r.fit.matched.join(", ") || "none"}{r.fit.missing.length > 0 && `; missing ${r.fit.missing.join(", ")}`}</div>
          <div className="quiet">{r.eligibility.reason}</div>
        </div>
      )}
    </div>
  );
}
