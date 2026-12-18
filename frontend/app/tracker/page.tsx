"use client";
import { useEffect, useState } from "react";
import { STATUSES, type Application, type Status } from "@cv-forge/core/tracker";

interface Data { apps: Application[]; due: { followUp: Application[]; markNoReply: Application[] }; replyRates: { source: Record<string, number> } }

export default function TrackerPage() {
  const [data, setData] = useState<Data | null>(null);
  const [form, setForm] = useState({ company: "", title: "", url: "", source: "greenhouse" });
  const load = async () => setData(await (await fetch("/api/applications")).json());
  useEffect(() => { void load(); }, []);
  const post = async (body: object) => {
    await fetch("/api/applications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    await load();
  };
  if (!data) return <p>Loading...</p>;
  return (
    <>
      <h1>Applications</h1>
      {data.due.followUp.length > 0 && (
        <div className="card warning">Follow up today: {data.due.followUp.map((a) => `${a.title} at ${a.company}`).join("; ")}</div>
      )}
      {data.due.markNoReply.length > 0 && (
        <div className="card quiet">No reply after 3 weeks: {data.due.markNoReply.map((a) => (
          <button key={a.id} className="secondary" style={{ marginLeft: 6 }} onClick={() => post({ action: "status", id: a.id, status: "no-reply" })}>Mark {a.company} as no reply</button>
        ))}</div>
      )}
      <div className="card">
        <b>Add an application</b>
        <div className="row" style={{ marginTop: 8 }}>
          <input style={{ flex: 1 }} placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          <input style={{ flex: 1 }} placeholder="Role" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input style={{ flex: 2 }} placeholder="Link" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <select style={{ width: 140 }} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
            {["greenhouse", "lever", "ashby", "careers-page", "remotive", "hn", "pasted", "referral"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <button disabled={!form.company || !form.title} onClick={() => post({ action: "add", ...form, status: "applied" })}>Add as applied</button>
        </div>
      </div>
      <table>
        <thead><tr><th>Role</th><th>Applied</th><th>Status</th></tr></thead>
        <tbody>
          {data.apps.slice().reverse().map((a) => (
            <tr key={a.id}>
              <td>{a.url ? <a href={a.url} target="_blank" rel="noreferrer">{a.title}</a> : a.title} at {a.company}<div className="quiet">{a.source}</div></td>
              <td>{a.appliedAt?.slice(0, 10) ?? "-"}</td>
              <td>
                <select value={a.status} onChange={(e) => post({ action: "status", id: a.id, status: e.target.value as Status })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button className="secondary" style={{ marginTop: 4 }} onClick={() => post({ action: "status", id: a.id, status: a.status, note: "Followed up" })}>I followed up</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {Object.keys(data.replyRates.source).length > 0 && (
        <p className="quiet">Reply rate by source: {Object.entries(data.replyRates.source).map(([s, r]) => `${s} ${Math.round(r * 100)}%`).join(", ")}</p>
      )}
    </>
  );
}
