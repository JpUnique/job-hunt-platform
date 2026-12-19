/** Polite HTTP: identifies itself, waits between calls to the same host, honours robots.txt for pages. */
const UA = "cv-forge/0.1 (personal job search tool; one request per board per day)";
const lastCall = new Map<string, number>();
const MIN_GAP_MS = 1500;

async function pace(url: string) {
  const host = new URL(url).host;
  const wait = (lastCall.get(host) ?? 0) + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall.set(host, Date.now());
}

export async function getJson<T>(url: string): Promise<T> {
  await pace(url);
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
  return (await res.json()) as T;
}

export async function getText(url: string): Promise<string> {
  await pace(url);
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
  return await res.text();
}

const robotsCache = new Map<string, string[]>();

/** True when robots.txt allows any user agent to fetch this path. Fails closed on errors other than 404. */
export async function robotsAllows(url: string): Promise<boolean> {
  const u = new URL(url);
  let disallow = robotsCache.get(u.origin);
  if (!disallow) {
    disallow = [];
    try {
      const res = await fetch(`${u.origin}/robots.txt`, { headers: { "user-agent": UA } });
      if (res.status >= 500) return false;
      if (res.ok) disallow = parseRobots(await res.text());
    } catch {
      return false;
    }
    robotsCache.set(u.origin, disallow);
  }
  return !disallow.some((rule) => rule && u.pathname.startsWith(rule));
}

/** Disallow rules for "User-agent: *". */
export function parseRobots(txt: string): string[] {
  const rules: string[] = [];
  let applies = false;
  for (const raw of txt.split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    const [k, ...rest] = line.split(":");
    const key = k?.toLowerCase().trim();
    const val = rest.join(":").trim();
    if (key === "user-agent") applies = val === "*";
    else if (applies && key === "disallow") rules.push(val);
  }
  return rules;
}
