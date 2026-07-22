# Contributing

## Local checks

Run before opening a pull request:

```bash
npm ci
npm run quality
npm run build
npm pack --dry-run
```

## Public API rule

Do not expose internal helpers from `public-api.ts` unless they are intentionally supported for consumers.

## Backward compatibility

Prefer additive props and callbacks. Breaking changes require:

- CHANGELOG entry
- migration note
- updated examples
- updated tests

## Code quality rules

- Do not hardcode AG Grid Enterprise license keys.
- Do not render untrusted HTML.
- Keep saved views backward-compatible.
- Keep telemetry optional.
- Avoid direct browser API usage without SSR-safe guards.
- Add validation warnings for new risky configuration combinations.

## Security contribution rules

Do not introduce `latest`, wildcard, `file:` or git-based dependency ranges. Do not commit AG Grid Enterprise license keys. Run `npm run quality:security` before opening release PRs.
