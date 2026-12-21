"use client";
import { useEffect, useState } from "react";
import { STATUSES, type Application, type Status } from "@cv-forge/core/tracker";
import { ClockIcon, ExternalIcon } from "@/components/icons";
import { ago } from "@/components/ui";

interface Data { apps: Application[]; due: { followUp: Application[]; markNoReply: Application[] }; replyRates: { source: Record<string, number> } }

const COLUMNS: { title: string; statuses: Status[] }[] = [
  { title: "Saved", statuses: ["saved"] },
  { title: "Applied", statuses: ["applied"] },
  { title: "Replied", statuses: ["replied"] },
  { title: "Interview", statuses: ["interview"] },
  { title: "Offer", statuses: ["offer"] },
  { title: "Closed", statuses: ["rejected", "no-reply", "withdrawn"] },
];
const SOURCES = ["greenhouse", "lever", "ashby", "careers-page", "remotive", "hn", "pasted", "referral", "founder-outreach"];

export default function Board() {
  const [data, setData] = useState<Data | null>(null);
  const [form, setForm] = useState({ company: "", title: "", url: "", source: "greenhouse" });
  const load = async () => setData(await (await fetch("/api/applications")).json());
  useEffect(() => { void load(); }, []);
  const post = async (body: object) => {
    await fetch("/api/applications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    await load();
  };
  if (!data) return <p className="quiet">Loading...</p>;
  const dueIds = new Set(data.due.followUp.map((a) => a.id));
  const rates = Object.entries(data.replyRates.source);

  return (
    <div className="stack">
      {data.due.followUp.length > 0 && (
        <div className="callout warn"><ClockIcon /><div><b>Follow up today:</b> {data.due.followUp.map((a) => `${a.title} at ${a.company}`).join("; ")}. Add something new: a link, a fix, a result.</div></div>
      )}
      {data.due.markNoReply.length > 0 && (
        <div className="callout info"><ClockIcon /><div className="row">No reply after 3 weeks:{data.due.markNoReply.map((a) => (
          <button key={a.id} className="btn ghost sm" onClick={() => post({ action: "status", id: a.id, status: "no-reply" })}>Close {a.company}</button>
        ))}</div></div>
      )}

      <section className="card">
        <h2>Add an application</h2>
        <div className="row">
          <input style={{ flex: "1 1 160px" }} placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          <input style={{ flex: "1 1 160px" }} placeholder="Role" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input style={{ flex: "2 1 220px" }} placeholder="Link" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <select style={{ flex: "0 0 160px" }} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} aria-label="Source">
            {SOURCES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn" disabled={!form.company || !form.title} onClick={async () => { await post({ action: "add", ...form, status: "applied" }); setForm({ ...form, company: "", title: "", url: "" }); }}>Add as applied</button>
        </div>
      </section>

      {data.apps.length === 0 ? (
        <div className="empty"><h3>No applications yet</h3>Add one above, or save one from the Tailor screen.</div>
      ) : (
        <div className="board">
          {COLUMNS.map((col) => {
            const items = data.apps.filter((a) => col.statuses.includes(a.status)).reverse();
            return (
              <div key={col.title} className="col">
                <div className="col-head"><span>{col.title}</span><span className="badge">{items.length}</span></div>
                {items.map((a) => (
                  <div key={a.id} className="tile">
                    <div className="row between">
                      <span className="tile-title">{a.company}</span>
                      {a.url && <a href={a.url} target="_blank" rel="noreferrer" aria-label="Open posting"><ExternalIcon width={14} height={14} /></a>}
                    </div>
                    <div className="small">{a.title}</div>
                    <div className="quiet small">{a.source}{a.appliedAt && ` · applied ${ago(a.appliedAt)}`}</div>
                    {dueIds.has(a.id) && <span className="badge warn" style={{ marginTop: 6 }}>follow up</span>}
                    <select value={a.status} onChange={(e) => post({ action: "status", id: a.id, status: e.target.value as Status })} aria-label="Status">
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    {a.status === "applied" && (
                      <button className="btn ghost sm" style={{ marginTop: 6, width: "100%", justifyContent: "center" }} onClick={() => post({ action: "status", id: a.id, status: a.status, note: "Followed up" })}>I followed up</button>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {rates.length > 0 && (
        <section className="card">
          <h2>What gets replies</h2>
          <div className="row">{rates.sort((a, b) => b[1] - a[1]).map(([s, r]) => <span key={s} className="badge">{s}: {Math.round(r * 100)}%</span>)}</div>
        </section>
      )}
    </div>
  );
}
