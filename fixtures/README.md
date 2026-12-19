# Golden fixtures

Inputs and the exact outputs of the TypeScript backend (`legacy/core`), used to prove the Python port behaves the same.

- `profile.json`: frozen copy of `data/profile.json`, so editing your profile does not break the cases.
- `cases/*.json`: `{ name, fn, input, expected }`. `expected` is plain JSON: fields TypeScript left `undefined` are absent, so the Python port must omit them too; `null` stays `null`.
- Regenerate with `pnpm fixtures:export`, only for an intended behaviour change.
