import "server-only";
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseProfile, Tracker, type Profile } from "@cv-forge/core";

export const DATA_DIR = resolve(process.env.CV_FORGE_DATA ?? join(process.cwd(), "../data"));
export const OUT_DIR = resolve(process.env.CV_FORGE_OUT ?? join(process.cwd(), "../legacy/core/out"));

export function loadProfile(): Profile {
  return parseProfile(JSON.parse(readFileSync(join(DATA_DIR, "profile.json"), "utf8")));
}

export function loadShortlist<T>(): T[] {
  const p = join(OUT_DIR, "shortlist.json");
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T[]) : [];
}

export function loadTracker(): Tracker {
  return new Tracker(join(DATA_DIR, "applications.json"));
}
