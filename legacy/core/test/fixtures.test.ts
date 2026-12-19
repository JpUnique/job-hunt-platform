import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { FIXTURES, run, type Case } from "./fixtureRunner";

const cases = new URL("cases/", FIXTURES);

describe("golden fixtures", () => {
  for (const file of readdirSync(cases).filter((f) => f.endsWith(".json"))) {
    for (const c of JSON.parse(readFileSync(new URL(file, cases), "utf8")) as Case[]) {
      it(`${file}: ${c.name}`, () => expect(run(c)).toEqual(c.expected));
    }
  }
});
