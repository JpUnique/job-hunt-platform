// Usage: pnpm fixtures:export. Records what the TypeScript code returns today
// for the inputs used by the tests. Re-run only for an intended behaviour change.
import { mkdirSync, writeFileSync } from "node:fs";
import { FIXTURES, run, type Case } from "./fixtureRunner";
import { truthCases } from "./inputs/truth";
import { jobCases } from "./inputs/jobs";
import { trackerCases } from "./inputs/tracker";

mkdirSync(new URL("cases/", FIXTURES), { recursive: true });
for (const [name, list] of Object.entries({ truth: truthCases, jobs: jobCases, tracker: trackerCases })) {
  const out = (list as Case[]).map((c) => ({ ...c, expected: run(c) }));
  writeFileSync(new URL(`cases/${name}.json`, FIXTURES), JSON.stringify(out, null, 2) + "\n");
  console.log(`${name}: ${out.length} cases`);
}
