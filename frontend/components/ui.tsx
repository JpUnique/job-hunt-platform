import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}

const tone = (v: number) => (v >= 70 ? "var(--good)" : v >= 45 ? "var(--warn)" : "var(--bad)");

/** Horizontal 0-100 bar with a label and value. */
export function Meter({ label, value }: { label: string; value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="meter">
      <span className="quiet">{label}</span>
      <div className="meter-track"><div className="meter-fill" style={{ width: `${v}%`, background: tone(v) }} /></div>
      <span className="meter-val">{v}</span>
    </div>
  );
}

/** Circular 0-100 score. */
export function Ring({ value, title }: { value: number; title?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="ring" title={title} style={{ ["--v" as string]: v, ["--c" as string]: tone(v) }}>
      <span>{v}</span>
    </div>
  );
}

/** "3h ago", "2d ago" from an ISO date; null when unknown. */
export function ago(iso: string | null | undefined, now = Date.now()): string | null {
  if (!iso) return null;
  const ms = now - new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  const h = Math.floor(ms / 3_600_000);
  if (h < 1) return "just now";
  if (h < 48) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function hoursSince(iso: string | null | undefined, now = Date.now()): number | null {
  if (!iso) return null;
  const ms = now - new Date(iso).getTime();
  return Number.isNaN(ms) ? null : ms / 3_600_000;
}
