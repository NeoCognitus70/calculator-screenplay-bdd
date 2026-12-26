# CAL-26: XPS-01 Tranche 3 narrow post-closure remediation, contract correctness, fail-closed gates and CI hardening — 2026-12-23

## Session Summary

Briefly reopened closed, resting repository `calculator-screenplay-bdd` under owner-approved child
plan `CAL-26 v1` (`XPS-01` Tranche 3; approved 2026-12-23 by Gary Brooks with Decisions `C-1(a)`
through `C-5(a)`). Delivered six scoped commits on branch
`maint/cal-26-xps-01-tranche-3-remediation` addressing every verified actionable finding from the
Antigravity Gemini 4 v1 code review (`R-01` to `R-08` plus bounded `R-06`/`R-09`), incorporating
and closing `CAL-C1`, establishing weekly fail-closed lockfile dependency auditing (`XPS-01` D6),
and returning the repository cleanly to closed/resting posture with `67/67` passing Playwright
tests and `0/0` live audit vulnerabilities.

---

## Objectives

1. ✅ Commit the owner approval record for `CAL-26 v1` (`C-1(a)` to `C-5(a)`) and `_index.md` alone first (`ab2188b`).
2. ✅ Add `.nvmrc` (`24`), `docs/dependency-audit-policy.md`, and fail-closed `scripts/check-dependency-audit.mjs` (`npm run audit:ci`) with zero lockfile churn and untouched `hand-baked-screenplay-pattern@v0.3.0` (`03f283b`).
3. ✅ Repair runtime overflow (`422`), API reference example derivation (`"2 + 3 = 5"`), browser UI state machine (`idle`/`pending`/`aria-busy`/reset/monotonic sequence guard), and surgical HTTP server edges (`routeRequest` `.catch(...)`, malformed URL `400`, `import.meta.url` asset path) with red-before-green regression tests (`8d4f2d4`).
4. ✅ Split REST vs browser BDD fixtures (`calculatorRestScenario` `{ request }` vs `calculatorBrowserScenario` `{ page }`, preserving `testInfo.error?.stack`), harden all four existing scripts, and add `tests/contractScripts.spec.ts` (`CAL-C1` subprocess + pure negative controls) (`a57fb1a`).
5. ✅ Add weekly `.github/workflows/dependency-audit.yml` (`XPS-01` D6) and harden `.github/workflows/ci.yml` (`[20, 24]` matrix preserving Ruleset `18941252` `verify (Node 20)`, SHA-pinned Node 24 Actions, digest-pinned Playwright container) and `.github/workflows/pages.yml` (`.nvmrc`, SHA pins, job timeouts) (`9232047`).
6. ✅ Reconcile `docs/screenplay-flow-through-the-sut.md`, `SCREENPLAY.md`, `README.md`, `docs/project-structure-and-test-architecture.md`, `CHANGELOG.md`, and `docs/backlog.md` (`v22 -> v23`), and record this implementation log and batch walkthrough.

---

## Test Results

| Stack | Suite | Before | After | Status |
|---|---|---|---|---|
| Node 24 / Playwright | `unit-and-api` (pre-fix red phase) | 38/38 passing | 8 failed (new regression tests), 38 passed | ✅ Red-phase proven |
| Node 24 / Playwright | `provider-contract` (`npm run test:provider-contract`) | 9/9 | 9/9 (0 skipped) | ✅ PASS |
| Node 24 / Playwright | `unit-and-api` + `bdd` (`npm test`) | 42/42 (38 unit-and-api + 4 bdd) | 58/58 (54 unit-and-api + 4 bdd, 0 skipped) | ✅ PASS |
| Node 24 / Playwright | Full local gate (`npm run verify`) | 51/51 | 67/67 (0 failed, 0 skipped) | ✅ PASS |
| Node 24 / Playwright | REST BDD screenshot isolation (`test-results/*.png`) | 2 blank REST PNGs + 2 UI PNGs | 0 REST PNGs + 2 UI PNGs (`calculator-ui.feature` only) | ✅ PASS |
| npm | Lockfile audit (`npm run audit:ci`, `--omit=dev` & full) | 0 prod / 0 full (no script gate) | 0 prod / 0 full across 44 locked packages (`audit:ci` PASS) | ✅ PASS |

---

## Changes Implemented

### Commit 1 (`ab2188b`) — CAL-26 v1 owner approval record alone

**Files changed:**
- `docs/implementation-plans/2026-12-23_cal-26-xps-01-tranche-3-remediation.md` — recorded `status: approved`, `approved: "2026-12-23"`, `approved-by: Gary Brooks`, `C-1(a)` through `C-5(a)`, and owner merge authority.
- `docs/implementation-plans/_index.md` — updated `CAL-26` decision row to approved.

### Commit 2 (`03f283b`) — Isolated dependency policy, `.nvmrc`, and audit validator

**Files changed:**
- `.nvmrc` — pinned active Node `24` LTS (`C-2(a)`).
- `docs/dependency-audit-policy.md` — documented zero-tolerance `--omit=dev` production gate, `0` high/critical dev gate, weekly cadence, fail-closed JSON validation, and remediation/exception schema.
- `scripts/check-dependency-audit.mjs` — zero-dependency ESM validator exporting `evaluateAuditReports` and `formatAuditSummary`, supporting `--run` (no `shell: true`) and `--prod-report`/`--full-report`/`--summary`.
- `package.json`, `.gitignore` — added `"audit:ci": "node scripts/check-dependency-audit.mjs --run"` and ignored `.results/`; `package-lock.json` and `hand-baked-screenplay-pattern@v0.3.0` untouched (`0` lockfile churn).

### Commit 3 (`8d4f2d4`) — Runtime correctness, derived API reference, UI state machine and server edges

**Files changed:**
- `src/calculatorDomain.ts` — added `Number.isFinite(result)` guard throwing `UnsupportedCalculationError(['Calculation result must be a finite number.'])` (HTTP `422` per `C-1(a)`).
- `src/apidocs/generateApiDocs.ts`, `src/apidocs/renderApiReference.ts` — derived illustrative example response from `calculate(ILLUSTRATIVE_CALCULATION_REQUEST)` (`"2 + 3 = 5"`), removing hardcoded `"2 add 3"`.
- `public/index.html`, `src/uiController.ts` — added initial `data-state="idle"`, in-flight `data-state="pending"` + `aria-busy="true"`, reset cleanup, and monotonic `submissionSequence` guard.
- `src/calculatorHttpServer.ts` — added top-level `routeRequest` `.catch(...)` (`500` when unsent), `parseRequestPathname` malformed-URL `400`, and `import.meta.url`-relative asset resolution (`C-3(a)`).
- `tests/domain.spec.ts`, `tests/api.spec.ts`, `tests/uiController.spec.ts`, `tests/serverLifecycle.spec.ts` — added 8 regression tests verified failing before fix and passing after fix.

### Commit 4 (`a57fb1a`) — Split REST/browser BDD fixtures, hardened guard scripts and `CAL-C1` negative controls

**Files changed:**
- `tests/screenplay/screenplayProviderGateway.ts`, `tests/calculatorFixtures.ts`, `tests/calculatorSteps.ts` — replaced unified `calculatorScenario` with `calculatorRestScenario` (`{ request }`) and `calculatorBrowserScenario` (`{ page }`), rejecting cross-profile actor requests and preserving `testInfo.error?.stack` in `outcomeFrom(testInfo)`.
- `scripts/check-api-docs.mjs`, `scripts/check-screenplay-boundary.mjs`, `scripts/check-screenplay-provider.mjs`, `scripts/generate-api-docs.mjs` — exported pure helpers behind Windows-safe CLI guards; added domain-example and local schema `$ref` anchor checks, `src/` + `tests/` boundary scan, split-fixture enforcement, multi-workflow scan, `node_modules` provider version verification, and Playwright container version parity.
- `tests/contractScripts.spec.ts` — added 8 test groups proving pure and real Node subprocess negative controls across all five scripts, fixture profile isolation, stack preservation, and workflow governance.

### Commit 5 (`9232047`) — Weekly dependency-audit workflow and CI/Pages hardening

**Files changed:**
- `.github/workflows/dependency-audit.yml` — weekly Monday `06:00 UTC` + `workflow_dispatch` + path-filtered `pull_request` lockfile audit (`contents: read`, `timeout-minutes: 10`, `.nvmrc`, SHA-pinned Actions, 7-day `.results/audit/` upload).
- `.github/workflows/ci.yml` — `[20, 24]` Node matrix (`verify (Node ${{ matrix.node }})`), SHA-pinned Node 24 Actions, digest-pinned `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:5b8f294aff9041b7191c34a4bab3ac270157a28774d4b0660e9743297b697e48`, non-main `cancel-in-progress`.
- `.github/workflows/pages.yml` — explicit `timeout-minutes` (`15` / `10`), `node-version-file: calculator-screenplay-bdd/.nvmrc`, and SHA-pinned Actions.
- `scripts/check-screenplay-provider.mjs`, `tests/contractScripts.spec.ts` — enforced mandatory 64-character `@sha256:` digest on `ci.yml`'s Playwright container image and verified all three live `.github/workflows/*.yml` files against workflow governance invariants.

### Commit 6 — Documentation, changelog, backlog v23 reconciliation and records

**Files changed:**
- `docs/screenplay-flow-through-the-sut.md`, `SCREENPLAY.md`, `README.md`, `docs/project-structure-and-test-architecture.md`, `CHANGELOG.md`, `docs/backlog.md`, `docs/implementation-logs/2026-12-23_cal-26-xps-01-tranche-3-remediation.md`, `docs/walkthroughs/2026-12-23_cal-26-xps-01-tranche-3-remediation.md`.

---

## Technical Decisions

| Decision | Rationale | Alternatives rejected |
|---|---|---|
| `C-1(a)` — Overflow throws `UnsupportedCalculationError` (HTTP `422`) | Matches CAL-02 boundary (`400` = invalid input contract; `422` = valid finite inputs producing unsupported calculation) without changing HTTP routing. | `C-1(b)` HTTP `400` via `CalculationValidationError`. |
| `C-2(a)` — `.nvmrc` = `24` + `ci.yml` `[20, 24]` matrix | Preserves active GitHub Ruleset `18941252` required check `verify (Node 20)` without merge deadlock while gating active Node 24 LTS and verifying `"engines": ">=20"`. | `C-2(b)` manual Ruleset rewrite; `C-2(c)` Node 20 only. |
| `C-3(a)` — Surgical `calculatorHttpServer.ts` edge hardening + `testInfo.error?.stack` preservation | Eliminates unhandled URL/route rejections, cwd-fragile asset paths, and lost BDD failure stacks with zero schema or protected-profile churn. | `C-3(b)` omitting reliability fixes; `C-3(c)` OpenAPI schema changes. |
| `C-4(a)` — Zero lockfile churn | Live `npm audit` reports `0/0` vulnerabilities across 44 locked packages; keeps immutable `v0.3.0` provider pin and Playwright `1.61.1` container parity clean. | `C-4(b)` speculative devDependency bump. |
| `C-5(a)` — Keep `"0.2.0"` with reconciled `[Unreleased]` | Avoids unnecessary version bump while closing the repository cleanly and documenting `CAL-21`, PRs #43–#46, and `CAL-26`. | `C-5(b)` cutting `0.3.0`. |

---

## Documentation Updates

- `docs/screenplay-flow-through-the-sut.md` — replaced pre-CAL-23 API snippets and diagrams with CAL-23+/CAL-26 split fixtures and seam calls (`calculatorRestScenario`, `calculatorBrowserScenario`, `send(...)`, `ensure(...)`).
- `SCREENPLAY.md` — replaced `Ensure.that(...)` and `calculatorScenario` prose with `ensure(...)` and split fixtures; updated test counts (`9` + `58` = `67`).
- `README.md` — updated Backlog reference (`v23`), full `src/`/`scripts/`/`tests/` inventories, `uiController.spec.ts` scope, Node `.nvmrc` / `[20, 24]` CI notes, `npm run audit:ci`, and `docs/dependency-audit-policy.md`.
- `docs/project-structure-and-test-architecture.md` — aligned project inventories, split BDD fixtures, verified `67`-test counts, digest-pinned CI container, and weekly dependency audit.
- `CHANGELOG.md` — added `CAL-26`, retroactively documented `CAL-21`, and recorded PRs #43–#46 under `[Unreleased]` while keeping `0.2.0` as latest cut version.
- `docs/backlog.md` — bumped `v22 -> v23`, updated `Last Updated`/`Based on` headers, resolved `CAL-26` (incorporating `CAL-C1`), and returned to closed/resting with `0` outstanding items.

---

## Lessons Learned

- Sequencing the Playwright container `@sha256:` digest guard into Commit 5 (alongside the `ci.yml` digest pin) kept every intermediate commit (`1` through `6`) independently green on `npm run verify`.
- Because `renderApiReference.ts` HTML-escapes JSON inside `<pre>` (`&quot;`), API-reference contract checks must validate against the escaped JSON payload as well as the literal domain expression (`2 + 3 = 5`).
- In `tests/contractScripts.spec.ts`, dynamically constructing the injected provider package specifier avoids tripping the repo's own `check-screenplay-boundary.mjs` regex while still writing the exact literal import into isolated `os.tmpdir()` negative-control fixtures.
- `pages.yml` checks out into `path: calculator-screenplay-bdd`, so `actions/setup-node` must reference `node-version-file: calculator-screenplay-bdd/.nvmrc` rather than root `.nvmrc`.

---

## Recommendations / Next Steps

- [ ] Review hosted PR CI (`CI` Node 20 + Node 24 and `Dependency audit`) and decide merge of the `CAL-26` pull request — owner (`Gary Brooks`), sole merge authority.
- [ ] After explicit owner merge, verify exact-head `main` `CI` and `Pages` runs plus live `https://neocognitus70.github.io/calculator-screenplay-bdd/` (`"2 + 3 = 5"` and byte-identical `openapi.json`) — post-merge verification.
- [ ] Coordinate paired handover `v7` and `portfolio-prompts/registry.yml` sync in separate support-repository PRs after merge (`XPS-01` D2).

---

*Session logged: 2026-12-23. Author: Antigravity under owner authority.*
