---
version: 1
created: 2026-12-23T14:31Z
project: calculator-screenplay-bdd
type: walkthrough
language: en-GB
---

# Walkthrough: CAL-26 (XPS-01 Tranche 3 narrow post-closure remediation)

## Scope and authority

- **Plan:** [`CAL-26 v1`](../implementation-plans/2026-12-23_cal-26-xps-01-tranche-3-remediation.md) under umbrella programme `XPS-01 v1` (Decisions D1, D2, D6).
- **Owner approval:** Approved by Gary Brooks on `2026-12-23` with decisions `C-1(a)`, `C-2(a)`, `C-3(a)`, `C-4(a)`, and `C-5(a)`.
- **Merge authority:** Owner (`Gary Brooks`) retains sole merge authority.
- **Branch:** `maint/cal-26-xps-01-tranche-3-remediation` cut from `main@9ceb45741fa228cd300bec4b0809a2ff30177239` (`9ceb457`).

## Ordered commits implemented

1. `ab2188b` (`docs(plan): record owner approval of CAL-26 v1 (XPS-01 Tranche 3)`): recorded approval and `C-1(a)` to `C-5(a)` in `CAL-26 v1` and `_index.md` alone before any implementation edits.
2. `03f283b` (`chore(audit): add Node 24 .nvmrc, dependency audit policy and fail-closed audit validator`): added `.nvmrc` (`24`), `docs/dependency-audit-policy.md`, zero-dependency `scripts/check-dependency-audit.mjs`, and `npm run audit:ci` with `0` lockfile churn (`package-lock.json` and `hand-baked-screenplay-pattern@v0.3.0` untouched).
3. `8d4f2d4` (`fix(runtime): guard overflow 422, derive API reference example, harden UI state and HTTP server edges`): proved 8 new regression tests failing pre-fix (`8 failed, 38 passed`), then implemented `Number.isFinite(result)` (`422`), domain-derived API reference example (`"2 + 3 = 5"`), UI `idle`/`pending`/`aria-busy`/reset/sequence state machine, and surgical HTTP server guards (`46/46` `unit-and-api` passing).
4. `a57fb1a` (`refactor(tests): split REST/browser BDD fixtures, harden guard scripts and add CAL-C1 negative controls`): split `calculatorRestScenario` (`{ request }`, `0` REST PNG screenshots) and `calculatorBrowserScenario` (`{ page }`, stack trace preserved), hardened all four existing scripts, and added `tests/contractScripts.spec.ts` (`CAL-C1`).
5. `9232047` (`ci(workflows): add weekly dependency-audit workflow, Node [20, 24] CI matrix and SHA/digest pins`): added weekly `.github/workflows/dependency-audit.yml`, hardened `ci.yml` (`[20, 24]` matrix preserving Ruleset `18941252` `verify (Node 20)`, SHA-pinned Node 24 Actions, digest-pinned Playwright 1.61.1 Noble image) and `pages.yml` (`.nvmrc`, SHA pins, explicit job timeouts), and enforced image-digest and live workflow governance checks.
6. Commit 6 (this reconciliation batch): updated `docs/screenplay-flow-through-the-sut.md`, `SCREENPLAY.md`, `README.md`, `docs/project-structure-and-test-architecture.md`, `CHANGELOG.md`, `docs/backlog.md` (`v22 -> v23`), immutable implementation log, and this walkthrough.

## Empirical verification summary

- **Clean install (`npm ci`):** passed (`added 43 packages, and audited 44 packages`, `0 vulnerabilities`, `git diff package-lock.json` empty).
- **Dependency security audits:**
  - `npm audit --package-lock-only --omit=dev`: exit `0`, `0` vulnerabilities.
  - `npm audit --package-lock-only`: exit `0`, `0` vulnerabilities across 44 locked packages.
  - `npm run audit:ci`: exit `0` (`prod total=0; full total=0, critical=0, high=0`).
- **Full verification gate (`npm run verify`):** exit `0` with `0` failed and `0` skipped:
  - `check-screenplay-provider`: PASS (`hand-baked-screenplay-pattern 0.3.0` locked, all workflows clean, Playwright container version `1.61.1` and 64-hex `@sha256:` digest verified).
  - `check-screenplay-boundary`: PASS (`src/` + `tests/` imports isolated, split REST/browser fixtures verified).
  - `typecheck` and `build`: PASS.
  - `check-api-docs`: PASS (`8063` bytes, deterministic, contract-faithful, `"2 + 3 = 5"` present, `"2 add 3"` absent, all local `$ref` anchors resolved, zero external URLs).
  - `test:provider-contract`: `9/9` passed (`10.8s`).
  - `npm test` (`unit-and-api` + `bdd`): `58/58` passed (`25.5s`) — `54` `unit-and-api` (`api.spec.ts` 14, `contractScripts.spec.ts` 8, `domain.spec.ts` 7, `parsePort.spec.ts` 13, `serverLifecycle.spec.ts` 4, `uiController.spec.ts` 8) + `4` `bdd` (`2` REST + `2` browser). Total: `67/67`.
- **REST BDD fixture isolation (`R-03`):** generated `features/.features-gen/features/calculator-api.feature.spec.js` binds only `calculatorRestScenario` (never `page`); `test-results/` contains `0` PNG files for `calculator-api.feature` and `2` PNG files for `calculator-ui.feature`.
- **Negative controls proven (all 9 plan groups):**
  1. `calculatorDomain.ts` & `POST /api/calculations` overflow (`1e308 * 10`, `-1e308 * 10`, `1e308 / 1e-10`, `1e308 + 1e308`): failed pre-fix, returns `UnsupportedCalculationError` / HTTP `422` post-fix.
  2. `renderApiReference.ts` & `check-api-docs.mjs`: pure helper + subprocess reject `"2 add 3"`, external URL/`src=`, `fetch(...)`, missing `#/components/schemas/MissingSchema` anchor, non-deterministic bytes, and invalid JSON.
  3. `calculatorFixtures.ts` & `screenplayProviderGateway.ts`: cross-profile actor calls throw; mutated `{ page, request }` on `calculatorRestScenario` fails `check-screenplay-boundary.mjs` (exit `1`); `outcomeFrom` preserves `testInfo.error.stack`.
  4. `uiController.ts` & `index.html`: failed pre-fix (stayed `success`/unset); post-fix verifies initial `idle`, in-flight `pending` + `aria-busy="true"` on held second request, reset to `idle`, and ignored stale responses.
  5. `calculatorHttpServer.ts`: failed pre-fix; post-fix returns HTTP `400` on malformed raw HTTP URL (`GET http://[::1`) without crashing and serves `/`, `/uiController.js`, and `/styles.css` HTTP `200` from `os.tmpdir()`.
  6. `check-screenplay-boundary.mjs`: subprocess exits `1` on forbidden imports in `tests/calculatorTasks.ts` and `src/calculatorDomain.ts`, `process.env`, `PromiseNativeScreenplayProvider`, and `page` leak in `calculatorRestScenario`.
  7. `check-screenplay-provider.mjs`: subprocess exits `1` on `file:../` tarball URL, altered lockfile `integrity`, mismatched `node_modules` version (`0.2.0`), mutable provider checkout in `dependency-audit.yml`, mismatched Playwright tag (`v1.60.0-noble`), and missing `@sha256:` digest.
  8. `generate-api-docs.mjs`: subprocess exits `1` when `outDir` is an existing regular file.
  9. `check-dependency-audit.mjs` & workflow governance: fails closed on missing file, empty output, malformed JSON, missing `metadata.vulnerabilities`, prod `low: 1`, dev `high: 1`, floating `@v7` tags, missing `persist-credentials: false`, missing `timeout-minutes`, and write permissions on `dependency-audit.yml`.

## Operational state and next steps

- Local branch `maint/cal-26-xps-01-tranche-3-remediation` is verified and ready for ONE unmerged pull request on `NeoCognitus70/calculator-screenplay-bdd`.
- Owner (`Gary Brooks`) reviews green hosted PR CI (`CI` Node 20 + Node 24 and `Dependency audit`) and holds sole merge authority.
- After explicit owner merge: verify exact-head `main` `CI` and `Pages` runs plus live `https://neocognitus70.github.io/calculator-screenplay-bdd/` (`"2 + 3 = 5"` and byte-identical `openapi.json`), then coordinate paired handover `v7` and `portfolio-prompts/registry.yml` sync in separate support-repository PRs.
