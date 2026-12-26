---
version: 1
created: 2026-12-23T10:58Z
updated: 2026-12-26T15:30Z
project: calculator-screenplay-bdd
type: implementation-plan
item: CAL-26
status: implemented
approved: "2026-12-23"
approved-by: Gary Brooks
merge-authority: owner
delivered: "2026-12-26"
language: en-GB
---

# Implementation plan: CAL-26 - XPS-01 Tranche 3 narrow post-closure remediation, contract correctness, fail-closed gates and CI hardening (v1)

Read the [Development Workflow](../../README.md#development-workflow),
[canonical backlog](../backlog.md), [plan index](_index.md),
[workflow decision](2026-12-10_lifecycle-p7-b3-workflow.md),
[provider decisions](../adr/README.md) (especially
[ADR 0002](../adr/0002-consume-screenplay-provider-via-pinned-release.md) and
[ADR 0003](../adr/0003-bound-provider-portability-proof.md)),
[architecture guide](../project-structure-and-test-architecture.md),
[closure log](../implementation-logs/2026-08-19_cal-22-25-provider-switching-closeout.md),
and the merged
[Antigravity Gemini 4 v1 code review](../../.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z/00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md).
This local child implementation plan operates under the owner-approved portfolio
umbrella programme `XPS-01 v1` (approved 2026-12-14 by Gary Brooks; Decisions D1,
D2 and D6 apply) and scopes one bounded, consolidated Tranche 3 maintenance pull
request against `main` at `9ceb45741fa228cd300bec4b0809a2ff30177239` (`9ceb457`).

## Goal, scope, exclusions and acceptance criteria

**Goal.** Briefly reopen closed, resting repository `calculator-screenplay-bdd`
for one narrow maintenance pull request (`CAL-26`, incorporating and closing
unauthorised candidate `CAL-C1`) that preserves the immutable
`hand-baked-screenplay-pattern` `v0.3.0` release pin and ADR 0003 bounded proof,
repairs every verified actionable correctness, API-reference, fixture, and UI
state-transition finding from PR #46 (`R-01`, `R-02`, `R-03`, `R-05`, and bounded
`R-06`/`R-09` reliability edges per Decision `C-3`), proves all verification,
report and build scripts fail closed via `CAL-C1` negative-control tests (`R-07`),
establishes the portfolio-standard weekly scheduled dependency-audit workflow and
policy (`XPS-01` D6) with SHA-pinned Node 24 Actions, digest-pinned Playwright CI
container and explicit Node LTS pin (`R-08`), reconciles all post-Phase-2
documentation, changelog and backlog drift (`R-04`), and returns the project to
its closed and resting posture with zero outstanding items.

### In scope

  - **Workstream A (Theme 1 and Theme 5, `XPS-01` D6 and Review `R-08` - Audit policy, weekly audit workflow, Node LTS pin and CI supply-chain hardening):**
    - Preserve the immutable `hand-baked-screenplay-pattern` `v0.3.0` release tarball URL, published SHA-256 (`ac5bd1f6d9bddf95c9a42f99f05f093c7875b1835ecd3ae0d5ca2385e810c36d`) and npm SHA-512 lockfile integrity in [package.json](../../package.json) and [package-lock.json](../../package-lock.json) completely untouched (ADR 0002; aligned with sibling provider plan `HBSP-36` Decision `H-2(a)`). Under recommended `C-4(a)`, keep all locked dependency versions unchanged (`0` prod / `0` total live vulnerabilities).
    - Add `docs/dependency-audit-policy.md` defining zero-tolerance production audits (`--package-lock-only --omit=dev`), `high`/`critical` dev blocking, weekly cadence, least-privilege workflow permissions, and fail-closed JSON validation.
    - Add zero-dependency ESM validator `scripts/check-dependency-audit.mjs` (plus `"audit:ci": "node scripts/check-dependency-audit.mjs --run"` in [package.json](../../package.json)) that captures or reads `--package-lock-only` prod and full `npm audit --json` reports, fails closed on missing, empty or malformed JSON, fails on `prod > 0` or `full (high + critical) > 0`, and writes a Markdown summary for `$GITHUB_STEP_SUMMARY`.
    - Add `.github/workflows/dependency-audit.yml` (`XPS-01` D6): `schedule` (`cron: '0 6 * * 1'`, Mondays 06:00 UTC), `workflow_dispatch`, and path-filtered `pull_request`; `permissions: { contents: read }`; `concurrency: { group: dependency-audit-${{ github.ref }}, cancel-in-progress: false }`; `timeout-minutes: 10`; `persist-credentials: false`; SHA-pinned Node 24 native Actions; lockfile-only JSON capture and 7-day artefact upload (`if: always()`, `if-no-files-found: error`).
    - Commit `.nvmrc` pinned to `24` (per Decision `C-2(a)`), point `actions/setup-node` in [pages.yml](../../.github/workflows/pages.yml) and `dependency-audit.yml` at `node-version-file: '.nvmrc'`, and run a two-cell matrix `[20, 24]` in [ci.yml](../../.github/workflows/ci.yml) (`name: verify (Node ${{ matrix.node }})`) so active GitHub Ruleset `18941252` (`required_status_checks: ["verify (Node 20)"]`) stays satisfied automatically without merge deadlock while also gating active Node 24 LTS.
    - Pin every GitHub Action across [ci.yml](../../.github/workflows/ci.yml), [pages.yml](../../.github/workflows/pages.yml) and `.github/workflows/dependency-audit.yml` to live-verified 40-character Node 24 commit SHAs with trailing version comments, digest-pin `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:5b8f294aff9041b7191c34a4bab3ac270157a28774d4b0660e9743297b697e48` in `ci.yml`, set `concurrency.cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` in `ci.yml`, keep `persist-credentials: false`, and add `timeout-minutes: 15` (`build`) and `timeout-minutes: 10` (`deploy`) to `pages.yml`.
  - **Workstream B (Theme 3, Review `R-01`, `R-02`, `R-05` and bounded `R-06` - Runtime contract correctness, derived API reference example and UI state machine):**
    - [calculatorDomain.ts](../../src/calculatorDomain.ts) (`R-01` MEDIUM): add `if (!Number.isFinite(result))` immediately after `applyOperator(...)`, throwing `UnsupportedCalculationError(['Calculation result must be a finite number.'])` (HTTP `422 Unprocessable Content` under recommended `C-1(a)`, or `400` if `C-1(b)` is selected) so valid finite inputs such as `1e308 * 10` can never return HTTP `200` with `"result": null`. Add unit tests in [domain.spec.ts](../../tests/domain.spec.ts) and a REST integration test in [api.spec.ts](../../tests/api.spec.ts).
    - [generateApiDocs.ts](../../src/apidocs/generateApiDocs.ts) and [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (`R-02` MEDIUM): replace the fabricated hardcoded `"expression": "2 add 3"` with a domain-derived illustrative response computed from `calculate({ leftOperand: 2, operator: 'add', rightOperand: 3 })` (`"2 + 3 = 5"`), passed from `generateApiDocs.ts` into pure `renderApiReference(doc, example?)` so the renderer stays schema-driven while the published GitHub Pages reference cannot drift from `calculatorDomain.ts`.
    - [index.html](../../public/index.html) and [uiController.ts](../../src/uiController.ts) (`R-05` LOW): add initial `data-state="idle"` on `<output id="calculation-result">`; set `data-state="pending"` and `aria-busy="true"` before `await fetch(...)` in `submitCalculation()`; clear `aria-busy` on settle (`success`, `error`, `reset`); track a monotonic submission sequence ID so a delayed earlier response cannot overwrite a newer calculation or reset. Add reset and delayed multi-submission state-transition tests in [uiController.spec.ts](../../tests/uiController.spec.ts).
    - [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (`R-06` LOW, per Decision `C-3(a)`): attach top-level `.catch(...)` error handling around `routeRequest(request, response)` returning `500` when `!response.headersSent`; guard `new URL(request.url, 'http://calculator.local')` to return `400 Bad Request` on malformed URL `TypeError`; resolve static assets in `assetFor()` relative to `fileURLToPath(new URL('..', import.meta.url))` instead of `process.cwd()`. Add focused tests in [api.spec.ts](../../tests/api.spec.ts) and [serverLifecycle.spec.ts](../../tests/serverLifecycle.spec.ts).
  - **Workstream C (Theme 2 and Theme 3, Review `R-03`, `CAL-C1` / `R-07`, `R-08` and bounded `R-09` - REST/browser BDD fixture split and fail-closed script negative controls):**
    - [screenplayProviderGateway.ts](../../tests/screenplay/screenplayProviderGateway.ts), [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) and [calculatorSteps.ts](../../tests/calculatorSteps.ts) (`R-03` MEDIUM and `R-09` stack preservation): split `calculatorScenario` into profile-specific Playwright fixtures `calculatorRestScenario` (depending strictly on `{ request }`, never allocating Chromium `page` or emitting blank screenshots) and `calculatorBrowserScenario` (depending strictly on `{ page }`), backed by static hand-baked `createCalculatorRestScenario` and `createCalculatorBrowserScenario` gateway helpers that still reject cross-profile requests and preserve `testInfo.error?.stack` in `outcomeFrom(testInfo)`.
    - Harden and export testable validation functions (behind Windows-safe CLI entrypoint guards) from all four repository scripts:
      - [check-api-docs.mjs](../../scripts/check-api-docs.mjs): assert that the rendered HTML contains the exact response derived from `dist/calculatorDomain.js` `calculate(...)` (`"2 + 3 = 5"`), rejects `"2 add 3"`, verifies every local `#/components/schemas/*` `$ref` resolves to a rendered `id="schema-*"` anchor, and fails closed on empty/non-deterministic/external-asset HTML.
      - [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs): scan both `src/` and `tests/` for forbidden `hand-baked-screenplay-pattern` imports; enforce the split `calculatorRestScenario` (`{ request }`, no `page`) and `calculatorBrowserScenario` (`{ page }`, no `request`) fixture contract in `calculatorFixtures.ts` and `calculatorSteps.ts`; preserve ADR 0003 alternate-provider isolation checks.
      - [check-screenplay-provider.mjs](../../scripts/check-screenplay-provider.mjs): scan all `.github/workflows/*.yml` files (including `dependency-audit.yml`); verify installed `node_modules/hand-baked-screenplay-pattern/package.json` version equals `0.3.0` when `node_modules` is present; enforce the `R-08` CI Playwright container lockfile-version and `@sha256:` digest parity guard against `package-lock.json`.
      - [generate-api-docs.mjs](../../scripts/generate-api-docs.mjs): export `writeApiDocs(outDir)` cleanly for automated verification while keeping direct CLI invocation unchanged.
    - Add `tests/contractScripts.spec.ts` (`CAL-C1`) exercising both pure validation helpers and real Node subprocess exit codes against isolated temporary bad-input fixtures for `check-api-docs.mjs`, `check-screenplay-boundary.mjs`, `check-screenplay-provider.mjs`, `generate-api-docs.mjs`, `check-dependency-audit.mjs`, and workflow SHA/permission/timeout governance.
  - **Workstream D (Theme 4 and `XPS-01` Section D, Review `R-04` - Documentation, changelog and backlog reconciliation):**
    - Rewrite pre-CAL-23 API sections of [docs/screenplay-flow-through-the-sut.md](../screenplay-flow-through-the-sut.md) and line 35/fixture prose of [SCREENPLAY.md](../../SCREENPLAY.md) to reflect the actual CAL-23+ Calculator seam (`calculatorRestScenario`, `calculatorBrowserScenario`, `screenplayProviderGateway.ts`, `send(...)`, `ensure(...)`).
    - Update [README.md](../../README.md) (update Backlog reference to `v23`, record `CAL-26` bounded maintenance and return to closed/resting, add missing `src/apidocs/`, `src/parsePort.ts`, `tests/parsePort.spec.ts`, `tests/serverLifecycle.spec.ts`, `tests/contractScripts.spec.ts` and `scripts/`, update `uiController.spec.ts` description, update exact verified test counts and Node setup, link `docs/dependency-audit-policy.md` and `npm run audit:ci`).
    - Update [docs/project-structure-and-test-architecture.md](../project-structure-and-test-architecture.md) to align file inventories, split REST/browser BDD fixtures, exact verified test counts, digest-pinned CI container, `.nvmrc` and `CAL-C1` guard coverage.
    - Reconcile [CHANGELOG.md](../../CHANGELOG.md) (add omitted `CAL-21` static API reference entry from PRs #30-#31, record `LIFECYCLE-P7-B3` PRs #43-#44, `CAL-C1`/PR #45-#46 records, and `CAL-26`, applying release-cut Decision `C-5`).
    - Reconcile [docs/backlog.md](../backlog.md) (`v22 -> v23`): update stale `Last Updated` and `Based on` headers, record post-PR #42/#43 history accurately (PRs #43, #44, #45, #46), record and close `CAL-26` (incorporating and closing `CAL-C1` and `R-01..R-08`), and return the project cleanly to **Closed / Resting** with zero outstanding items.

### Out of scope / exclusions

  - **Altering the pinned Screenplay provider artefact (`ADR 0002`):** `hand-baked-screenplay-pattern` stays pinned to immutable `v0.3.0` (`ac5bd1f6d9bddf95c9a42f99f05f093c7875b1835ecd3ae0d5ca2385e810c36d`). No sibling `file:../` reference, no provider checkout, and no upgrade to an unreleased provider commit.
  - **Provider-switching Phases 3 to 5 (`ADR 0003`):** Runtime provider hot-switching, environment-variable provider toggles, browser/BDD alternate-provider coverage, Serenity/JS or Cucumber runtime adoption, and report-byte parity remain explicitly unpromoted. `providerContractProfile.ts` protected domain descriptions remain untouched.
  - **Unforced major toolchain migrations:** Upgrading `playwright-bdd` to `10.x`, `typescript` to `7.x`, `@types/node` to `26.x`, or (under `C-4(a)`) bumping `@playwright/test` `1.61.1 -> 1.66.1` when live `npm audit` is `0` vulnerabilities.
  - **Docker Compose for local development:** Remains explicitly `N/A` (stateless dependency-free Node HTTP server).
  - **New Gherkin scenarios or altering existing business-readable feature wording:** Both [calculator-api.feature](../../features/calculator-api.feature) and [calculator-ui.feature](../../features/calculator-ui.feature) stay unchanged; overflow, multi-submission UI state, malformed URL, and script negative controls belong at the lower unit/integration/contract layers of the pyramid.
  - **Autonomous merging or cross-repository edits inside this PR:** Owner (`Gary Brooks`) retains sole merge authority on every pull request. Post-merge paired handover `v7` in `test-automation-portfolio` (`XPS-01` D2) and `portfolio-prompts/registry.yml` sync occur in separate support-repository PRs only after owner merge and exact-main verification.

### Acceptance criteria

  - `hand-baked-screenplay-pattern` remains locked to immutable `v0.3.0` with exact tarball URL, SHA-256 and SHA-512 integrity (`npm run check:screenplay-provider` PASS).
  - `npm audit --package-lock-only --omit=dev` exits `0` (`0` vulnerabilities); `npm audit --package-lock-only` exits `0` (`0` vulnerabilities); `npm run audit:ci` exits `0`.
  - `npm run verify` exits `0` with `0` skipped tests and `0` failures (`check:screenplay-provider`, `check:screenplay-boundary`, `typecheck`, `build`, `check:api-docs`, `test:provider-contract` 9/9, and expanded `unit-and-api` + `bdd` suite).
  - `POST /api/calculations` with `{ leftOperand: 1e308, operator: 'multiply', rightOperand: 10 }` returns HTTP `422` (or `400` under `C-1(b)`) with `ApiErrorResponse` and never HTTP `200` / `"result": null`.
  - `npm run docs:api` produces deterministic `docs-site/index.html` containing `"expression": "2 + 3 = 5"` (zero occurrences of `"2 add 3"`) and `docs-site/openapi.json` deep-equal to `src/openApiDocument.ts`.
  - Pure REST BDD scenarios in `features/calculator-api.feature` execute without launching Chromium and emit `0` PNG screenshots under `test-results/`, while the two browser BDD scenarios continue to emit UI teaching screenshots.
  - Every mandatory failing negative control listed in Verification fails deterministically on bad inputs (or pre-fix code) and passes after implementation.
  - Hosted PR CI runs green across both `.github/workflows/ci.yml` (satisfying Ruleset `18941252` `verify (Node 20)` plus `verify (Node 24)` under `C-2(a)`) and `.github/workflows/dependency-audit.yml` (PR path trigger uploading `.results/audit/`), with zero Node 20 Action deprecation warnings.
  - After explicit owner merge, exact-head `main` `CI` and `Pages` workflows succeed and live `https://neocognitus70.github.io/calculator-screenplay-bdd/` returns HTTP `200` rendering `"2 + 3 = 5"` beside byte-identical `openapi.json`.
  - Zero live contradictions remain across `docs/backlog.md` v23, `README.md`, `SCREENPLAY.md`, `docs/screenplay-flow-through-the-sut.md`, `docs/project-structure-and-test-architecture.md`, `docs/dependency-audit-policy.md`, and `CHANGELOG.md`.

## Evidence gathered before planning

All evidence below was collected strictly read-only on `2026-12-23` against
`calculator-screenplay-bdd` `main` at `9ceb45741fa228cd300bec4b0809a2ff30177239`
(`9ceb457`), Windows host, Node `v24.18.0`, npm `11.16.0`. No source code, tests,
lockfiles, workflows or Git state were mutated during evidence gathering.

| Check / surface | Live observed evidence on `main@9ceb457` (`2026-12-23`) | Consequence for `CAL-26` |
|---|---|---|
| Git state, remotes & open PRs | Remote `origin` is `NeoCognitus70/calculator-screenplay-bdd`; `main...origin/main` at `9ceb457`, clean working tree (`dirty=0`), `0` open PRs (`gh pr list --state open` empty). Workspace preflight reports `READY` (`0 blockers`, `0 warnings`) with current paired handover `v6` (`2026-12-23T08:17Z`). | Clean base for one bounded topic branch; zero open PR conflicts. |
| Post-PR #43 commit history | `62ae2f5` PR #43 (`LIFECYCLE-P7-B3`), `b15c03f` PR #44 (workflow delivery record), `ddee056` PR #45 (`CAL-C1` candidate, backlog v22), `9ceb457` PR #46 (`Antigravity_Gemini_4_v1` review). Zero source or dependency changes since `d043a35` (`2026-08-19`). | Every finding from the `2026-12-13` review (`ddee056`) reproduces verbatim on `9ceb457`; `docs/backlog.md` and `CHANGELOG.md` must record PRs #43 to #46 accurately. |
| Hosted `main` CI & Pages runs | `CI` run `49342012832` (`2026-12-14`, `55s`, `success`) and `Pages` run `49342012667` (`2026-12-14`, `41s`, `success`) both passed on exact head `9ceb457`. | Green baseline; post-merge verification must confirm exact-head `CI`, `Pages` and live Pages content (`"2 + 3 = 5"`). |
| Active GitHub Ruleset (`18941252`) | `gh api repos/NeoCognitus70/calculator-screenplay-bdd/rulesets/18941252`: enforcement `active` on `~DEFAULT_BRANCH`; requires PR plus exact status-check context **`verify (Node 20)`** (`bypass_actors: []`, `current_user_can_bypass: "never"`). | Renaming `verify (Node 20)` without a ruleset edit would deadlock PR merge. Decision `C-2(a)` adds `.nvmrc` (`24`) and runs matrix `[20, 24]` so both `verify (Node 20)` and `verify (Node 24)` pass cleanly. |
| Live `npm audit --package-lock-only --omit=dev` | Exit `0`: `found 0 vulnerabilities` (sole production dependency is immutable `hand-baked-screenplay-pattern@0.3.0` tarball). | Keep `hand-baked-screenplay-pattern@0.3.0` pin untouched (ADR 0002); weekly audit enforces zero-tolerance on `--omit=dev`. |
| Live `npm audit --package-lock-only` (full) | Exit `0`: `found 0 vulnerabilities` (`info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0` across 44 locked packages). | Zero live advisories to patch; `package-lock.json` requires zero security churn under `C-4(a)`. |
| Live `npm outdated --json` | `@playwright/test` `1.61.1` (latest `1.66.1`), `@types/node` `22.20.1` (wanted `22.20.8`, latest `26.6.12`), `playwright-bdd` `9.2.0` (wanted `9.2.1`, latest `10.0.0`), `typescript` `5.9.3` (latest `7.1.2`). | `@playwright/test@1.61.1` is tightly coupled to `mcr.microsoft.com/playwright:v1.61.1-noble`; keep locked under `C-4(a)` and add automated lockfile-to-image guard. |
| Live verified Action SHAs & MCR digest (`2026-12-23`) | `actions/checkout@v7.0.1` -> `3d3c42e5aac5ba805825da76410c181273ba90b1`; `actions/setup-node@v7.2.0` -> `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`; `actions/upload-artifact@v7.0.2` -> `cf430e030ddbb5b0abf93d22962f4752f3646cd9`; `actions/upload-pages-artifact@v5.0.1` -> `184611a949513b20f61dfa428290541c8711cfdf`; `actions/deploy-pages@v5.0.1` -> `368f82528645a54fb793d4d04e342629a3f51346`; `mcr.microsoft.com/playwright:v1.61.1-noble` manifest digest -> `sha256:5b8f294aff9041b7191c34a4bab3ac270157a28774d4b0660e9743297b697e48`. | Immutable 40-char Action SHAs and 64-hex container digest ready for all three workflows. |
| Direct source verification of `R-01` to `R-09` & `CAL-C1` | Confirmed verbatim on `9ceb457`: `calculatorDomain.ts:61-72` lacks `Number.isFinite(result)`; `renderApiReference.ts:176` hardcodes `'2 add 3'`; `calculatorFixtures.ts:16` destructures `{ page, request }` eagerly; `index.html:45` omits `data-state="idle"` and `uiController.ts:38-71` omits `pending` state; `calculatorHttpServer.ts:38,77,231-250` lacks `routeRequest` catch, URL `try/catch` and `import.meta.url` asset path; `tests/` never references `scripts/` (`CAL-C1`); `docs/screenplay-flow-through-the-sut.md:48-226` teaches removed pre-CAL-23 APIs; `SCREENPLAY.md:35` shows `Ensure.that`; `README.md:13` cites Backlog v21; `docs/backlog.md:75-76` still says `2026-08-19` / `d043a35730`; `CHANGELOG.md` omits `CAL-21` and PRs #43-#46. | Zero stale or already-fixed findings; every proposed workstream item targets a verified live gap. |

## Proposed design, alternatives, trade-offs and risks

### Detailed workstream design

  - **Workstream A - Audit policy, weekly audit workflow, Node LTS pin and CI hardening (`XPS-01` D6, `R-08`, Theme 1 & Theme 5):**
    - `docs/dependency-audit-policy.md`: concisely document zero runtime third-party packages beyond immutable `hand-baked-screenplay-pattern@v0.3.0` (ADR 0002), zero-tolerance `--omit=dev` production gate, `high`/`critical` dev blocking gate, weekly Monday 06:00 UTC schedule, least-privilege `contents: read` rule, fail-closed JSON validation, and remediation procedure.
    - `scripts/check-dependency-audit.mjs`: zero-dependency ESM module exporting `evaluateAuditReports({ prodReport, fullReport })` and `formatAuditSummary(evaluation)` behind a Windows-safe CLI entrypoint (`fileURLToPath(import.meta.url) === resolve(process.argv[1])`). In `--run` mode (used by `npm run audit:ci`), executes `npm audit --package-lock-only --omit=dev --json` and `npm audit --package-lock-only --json` without `shell: true` (via `process.execPath` + `process.env.npm_execpath` when available, or `--prod-report` / `--full-report` file inputs in CI). Rejects missing, empty, or non-JSON outputs, missing numeric `metadata.vulnerabilities` fields, any production vulnerability (`prod.total > 0`), or any `high`/`critical` dev vulnerability (`full.high + full.critical > 0`).
    - `.github/workflows/dependency-audit.yml`: triggers on `schedule` (`cron: '0 6 * * 1'`), `workflow_dispatch`, and `pull_request` on paths `.github/workflows/dependency-audit.yml`, `package.json`, `package-lock.json`, `docs/dependency-audit-policy.md`, `scripts/check-dependency-audit.mjs`. Runs with `permissions: { contents: read }`, `concurrency: { group: dependency-audit-${{ github.ref }}, cancel-in-progress: false }`, `timeout-minutes: 10`, SHA-pinned `actions/checkout@v7.0.1` (`persist-credentials: false`), `actions/setup-node@v7.2.0` (`node-version-file: '.nvmrc'`), captures `.results/audit/npm-audit-prod.json` and `.results/audit/npm-audit-full.json` via `--package-lock-only --json`, validates both via `node scripts/check-dependency-audit.mjs --prod-report ... --full-report ... --summary .results/audit/summary.md`, appends summary to `$GITHUB_STEP_SUMMARY`, and uploads `.results/audit/` via SHA-pinned `actions/upload-artifact@v7.0.2` (`if: always()`, `if-no-files-found: error`, `retention-days: 7`).
    - `.nvmrc`, [ci.yml](../../.github/workflows/ci.yml) and [pages.yml](../../.github/workflows/pages.yml): commit `.nvmrc` containing `24`. Under recommended `C-2(a)`, `pages.yml` and `dependency-audit.yml` use `node-version-file: '.nvmrc'`, while `ci.yml` uses `strategy: { fail-fast: false, matrix: { node: [20, 24] } }` with `name: verify (Node ${{ matrix.node }})` inside `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:5b8f294aff9041b7191c34a4bab3ac270157a28774d4b0660e9743297b697e48` (keeping `options: --user 1001`, `timeout-minutes: 15`, `persist-credentials: false`, `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`, and SHA-pinned Actions; failure artefact name includes `node${{ matrix.node }}` to avoid matrix upload collisions). Add `timeout-minutes: 15` to `pages.yml` `build` and `timeout-minutes: 10` to `pages.yml` `deploy`, and pin all five Actions to the verified 40-character SHAs.
  - **Workstream B - Domain overflow guard, derived API reference example, UI state machine and server edge hardening (`R-01`, `R-02`, `R-05`, `R-06`):**
    - [calculatorDomain.ts](../../src/calculatorDomain.ts): immediately after `const result = applyOperator(...)`, check:
      ```ts
      if (!Number.isFinite(result)) {
        throw new UnsupportedCalculationError(['Calculation result must be a finite number.']);
      }
      ```
      Under `C-1(a)`, [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) already maps `UnsupportedCalculationError` to HTTP `422 Unprocessable Content` with `{ error: 'Unprocessable Content', details: ['Calculation result must be a finite number.'] }`, matching the documented `422` domain-rejection path (or `CalculationValidationError` / `400` if the owner chooses `C-1(b)`).
    - [generateApiDocs.ts](../../src/apidocs/generateApiDocs.ts) and [renderApiReference.ts](../../src/apidocs/renderApiReference.ts): define exported `ILLUSTRATIVE_CALCULATION_REQUEST: CalculationRequest = { leftOperand: 2, operator: 'add', rightOperand: 3 }` in `generateApiDocs.ts`, compute `const response = calculate(ILLUSTRATIVE_CALCULATION_REQUEST)`, and pass `{ request: ILLUSTRATIVE_CALCULATION_REQUEST, response }` into `renderApiReference(openApiDocument, example)`. Give `renderApiReference(doc, example?)` an optional `IllustrativeCalculationExample` parameter (defaulting cleanly to `calculate({ leftOperand: 2, operator: 'add', rightOperand: 3 })` or omitted when `/api/calculations` `post` is absent) so `renderApiReference.ts` remains pure, deterministic and zero-I/O, while emitting `"expression": "2 + 3 = 5"` derived directly from `calculatorDomain.ts`. Update the illustrative-example subtitle so it truthfully notes the example is derived from domain rules and not executed against a live server.
    - [index.html](../../public/index.html) and [uiController.ts](../../src/uiController.ts): add `data-state="idle"` to `<output id="calculation-result">`. In `uiController.ts`, add `let submissionSequence = 0;`: increment on each `submitCalculation()` and on `form` `reset`; transition to `showPending()` (`dataset.state = 'pending'`, `setAttribute('aria-busy', 'true')`) before `await fetch(...)`; ignore stale completions when `sequence !== submissionSequence`; clear `aria-busy` in `showResult`, `showError` and `reset`.
    - [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (under `C-3(a)`): wrap `routeRequest(request, response)` in `.catch(...)` sending `500 Internal Server Error` if `!response.headersSent` (otherwise ending the response safely); extract `parseRequestPathname(rawUrl)` catching `URL` `TypeError` and returning `400 Bad Request` (`['Request URL is malformed.']`); compute `const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');` so `assetFor()` locates `dist/uiController.js` and `public/*` reliably regardless of `process.cwd()`.
  - **Workstream C - Split REST/browser BDD fixtures and `CAL-C1` fail-closed contract scripts (`R-03`, `CAL-C1` / `R-07`, `R-08`, `R-09`):**
    - [screenplayProviderGateway.ts](../../tests/screenplay/screenplayProviderGateway.ts): keep static `const selectedProvider: CalculatorScreenplayProvider = new HandBakedScreenplayProvider();` unchanged. Export two profile-specific factories:
      - `createCalculatorRestScenario({ description, apiClient })` providing `rest: [requestAbilityProvider(apiClient), memoryAbilityProvider()]` and guarding against `'browser'` actor requests cleanly.
      - `createCalculatorBrowserScenario({ description, page })` providing `browser: [provideCalculatorAbility(BrowseTheWeb.token, () => BrowseTheWeb.using(page)), memoryAbilityProvider()]` and guarding against `'rest'` actor requests cleanly.
      Guard invalid cross-profile `actor(name, wrongProfile)` calls on the returned scenario wrapper with a clear error message preserving ADR 0003's no-profile-mixing guarantee.
    - [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) and [calculatorSteps.ts](../../tests/calculatorSteps.ts): replace the single `{ page, request }` `calculatorScenario` fixture with:
      - `calculatorRestScenario: async ({ request }, use, testInfo) => { ... }` (zero dependency on `page`), used by the REST `When` step;
      - `calculatorBrowserScenario: async ({ page }, use, testInfo) => { ... }` (zero dependency on `request`), used by the browser `When` step.
      Preserve `testInfo.error?.stack` inside `outcomeFrom(testInfo)` when constructing the failure `Error` (under `C-3(a)`). Keep [calculator-api.feature](../../features/calculator-api.feature) and [calculator-ui.feature](../../features/calculator-ui.feature) untouched.
    - Hardened scripts and `CAL-C1` tests:
      - Export `checkApiDocs({ artefacts, document, expectedResponse })` from [check-api-docs.mjs](../../scripts/check-api-docs.mjs), adding (i) domain-derived example assertion (`expectedResponse.expression === '2 + 3 = 5'` present and `'2 add 3'` absent) and (ii) local `#/components/schemas/<Name>` `$ref` -> `id="schema-<Name>"` anchor resolution check.
      - Export `checkScreenplayBoundary(repoRoot)` from [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs), extending the forbidden provider-import scan to cover both `src/` and `tests/` and checking the split `calculatorRestScenario` / `calculatorBrowserScenario` fixture separation (explicitly verifying `calculatorRestScenario` does not destructure `page` and `calculatorBrowserScenario` does not destructure `request`).
      - Export `checkScreenplayProvider(repoRoot)` from [check-screenplay-provider.mjs](../../scripts/check-screenplay-provider.mjs), extending workflow checks across all `.github/workflows/*.yml` files, verifying `node_modules/hand-baked-screenplay-pattern/package.json` version equals `0.3.0` when `node_modules` exists, and enforcing `ci.yml`'s Playwright container tag version matches `package-lock.json`'s `packages['node_modules/@playwright/test'].version` with a 64-character `@sha256:` digest.
      - Export `writeApiDocs(outDir)` from [generate-api-docs.mjs](../../scripts/generate-api-docs.mjs) behind a Windows-safe CLI entrypoint guard.
      - Add `tests/contractScripts.spec.ts` (automatically included in `unit-and-api`, `npm run test:unit`, and `npm run verify`, and typechecked by `npm run typecheck`) running both pure negative-control cases and real Node CLI subprocess invocations against isolated temp copies in `os.tmpdir()` (cleaned in `finally`) to verify non-zero exit codes on every bad-input fixture plus workflow SHA/permission/timeout governance.
  - **Workstream D - Documentation, changelog and canonical backlog reconciliation (`R-04`, Theme 4, Section D):**
    - Update [docs/screenplay-flow-through-the-sut.md](../screenplay-flow-through-the-sut.md) and [SCREENPLAY.md](../../SCREENPLAY.md) so every snippet, diagram and prose callout matches CAL-23+ and the split `calculatorRestScenario` / `calculatorBrowserScenario` fixtures.
    - Update [README.md](../../README.md) and [docs/project-structure-and-test-architecture.md](../project-structure-and-test-architecture.md) with complete file inventories, `uiController.spec.ts` full scope, `tests/contractScripts.spec.ts`, exact verified test counts, `.nvmrc` / CI matrix notes, and `docs/dependency-audit-policy.md`.
    - Reconcile [CHANGELOG.md](../../CHANGELOG.md) (adding omitted `CAL-21`, post-PR #43 history, and `CAL-26` per Decision `C-5`) and [docs/backlog.md](../backlog.md) (`v22 -> v23`, updating stale `Last Updated` / `Based on` headers, recording PRs #43 to #46 accurately, resolving `CAL-26` and `CAL-C1`, and returning the project cleanly to closed and resting with zero outstanding items).

### Alternatives considered

  - **Option 1 (Recommended): One bounded, consolidated Tranche 3 maintenance PR (`CAL-26`) on branch `maint/cal-26-xps-01-tranche-3-remediation` with six scoped commits, then return to closed/resting.**
    - *Pros:* Honours `XPS-01` Decision D1, repairs all public-facing defects (overflow HTTP `200`/`null`, live Pages `"2 add 3"`, blank REST BDD screenshots, stale walkthrough prose), closes `CAL-C1` and `XPS-01` D6 in one clean PR with atomic commit-level rollback, and preserves closed-project discipline.
    - *Cons:* Touches runtime, tests, scripts, workflows and docs inside one PR (mitigated by strict per-commit boundaries, unchanged `v0.3.0` provider pin, zero new third-party dependencies, and full local + hosted PR CI verification).
  - **Option 2: Split into two PRs (PR 1: runtime/fixture/script fixes; PR 2: weekly audit, SHA-pinned CI and docs reconciliation).**
    - *Pros:* Smaller per-PR diff.
    - *Cons:* Doubles owner review/merge overhead, triggers duplicate `docs/backlog.md` and GitHub Pages builds, and separates `check-screenplay-provider.mjs`'s Playwright container-digest guard from the `ci.yml` digest pin it validates.
  - **Option 3: Docs-only reconciliation without code or workflow changes.**
    - *Rejected:* Leaves HTTP `200` `"result": null` overflow, live published `"expression": "2 add 3"`, blank REST screenshots, zero script negative controls (`CAL-C1`), and missing weekly audit (`XPS-01` D6) unresolved.

### Key risks and mitigations

  - **Risk 1 - GitHub Ruleset `18941252` requires exact status check context `verify (Node 20)`:** Renaming the CI job to `verify (Node 24)` without a manual ruleset change would block PR merge indefinitely. *Mitigation:* Under `C-2(a)`, run `strategy.matrix.node: [20, 24]` with `name: verify (Node ${{ matrix.node }})` so `verify (Node 20)` continues to report cleanly alongside `verify (Node 24)`.
  - **Risk 2 - `check-screenplay-boundary.mjs` and `playwright-bdd` codegen coupling on fixture split (`R-03`):** Splitting `calculatorScenario` into `calculatorRestScenario` and `calculatorBrowserScenario` changes generated specs under `features/.features-gen/`. *Mitigation:* Regenerate with `npm run bddgen`, verify generated `calculator-api.feature.spec.js` references only `calculatorRestScenario` (zero `page` fixture), run `npm run verify`, and empirically verify `test-results/` contains zero PNG screenshots for REST BDD scenarios.
  - **Risk 3 - Digest-pinned Playwright container image (`v1.61.1-noble@sha256:...`) resolution on GitHub Actions `ubuntu-latest`:** An invalid or single-arch manifest digest would fail container pull in CI. *Mitigation:* Resolved live from MCR v2 manifest-index endpoint (`sha256:5b8f294aff9041b7191c34a4bab3ac270157a28774d4b0660e9743297b697e48`, multi-arch index); verified live on PR CI before merge.
  - **Risk 4 - Windows vs Linux path handling in `CAL-C1` subprocess tests and `import.meta.url` asset resolution:** Path separators and Windows `file://` URL decoding (`fileURLToPath`) can diverge between Windows local runs and Linux CI containers. *Mitigation:* Use `fileURLToPath`, `node:path` (`resolve`/`join`), `process.execPath` (no `shell: true`), and `os.tmpdir()` temp folders; verify locally on Windows Node 24 and on Linux Node 20/24 in hosted PR CI.
  - **Risk 5 - Scope creep violating ADR 0002 / ADR 0003 closed-project posture:** *Mitigation:* Keep `hand-baked-screenplay-pattern@v0.3.0`, `providerContractProfile.ts` invariants, and both `.feature` files strictly unchanged; enforce invariants with `npm run check:screenplay-provider` and `npm run check:screenplay-boundary`.

## Steps (ordered scoped commits)

All steps below execute only after explicit owner approval of `CAL-26 v1`
(including decisions `C-1` through `C-5`).

1. **Commit 1 - Approval record alone (mandatory gate):**
   - Confirm `main` is clean at `9ceb457` (or fetch/fast-forward if updated) and create branch `maint/cal-26-xps-01-tranche-3-remediation`.
   - Record the owner's verbatim decision, identity, UTC date, scope, merge authority and answers to `C-1..C-5` in this plan (`status: approved`, `approved: "<UTC date>"`), update [docs/implementation-plans/_index.md](_index.md), and commit ONLY these two planning files before any code, config, script or workflow edit.
2. **Commit 2 - Isolated dependency / audit-policy & manifest commit (`Workstream A`):**
   - Add `docs/dependency-audit-policy.md`, `.nvmrc` (per `C-2`), and `scripts/check-dependency-audit.mjs`; add `"audit:ci": "node scripts/check-dependency-audit.mjs --run"` to [package.json](../../package.json).
   - Under recommended `C-4(a)` and `C-5(a)`, leave all dependency versions and [package-lock.json](../../package-lock.json) completely untouched (immutable `hand-baked-screenplay-pattern@v0.3.0` untouched in all options). Only if `C-4(b)` or `C-5(b)` is chosen, apply the isolated lockfile/version refresh in this commit.
   - Verify `npm ci`, `npm audit --package-lock-only --omit=dev` (`0`), `npm audit --package-lock-only` (`0`), and `npm run audit:ci` immediately.
3. **Commit 3 - Runtime correctness, API reference derivation, UI state machine & server edges (`Workstream B`):**
   - Add failing regression tests first (capturing pre-fix failure evidence) and implement fixes across [src/calculatorDomain.ts](../../src/calculatorDomain.ts), [src/apidocs/generateApiDocs.ts](../../src/apidocs/generateApiDocs.ts), [src/apidocs/renderApiReference.ts](../../src/apidocs/renderApiReference.ts), [public/index.html](../../public/index.html), [src/uiController.ts](../../src/uiController.ts), and (per `C-3(a)`) [src/calculatorHttpServer.ts](../../src/calculatorHttpServer.ts).
   - Add regression tests in [tests/domain.spec.ts](../../tests/domain.spec.ts), [tests/api.spec.ts](../../tests/api.spec.ts), [tests/uiController.spec.ts](../../tests/uiController.spec.ts), and [tests/serverLifecycle.spec.ts](../../tests/serverLifecycle.spec.ts).
   - Run `npm run typecheck`, `npm run build`, `npm run docs:api`, and `npm run test:unit`.
4. **Commit 4 - REST/browser BDD fixture split, hardened contract scripts & `CAL-C1` negative controls (`Workstream C`):**
   - Update [tests/screenplay/screenplayProviderGateway.ts](../../tests/screenplay/screenplayProviderGateway.ts), [tests/calculatorFixtures.ts](../../tests/calculatorFixtures.ts), and [tests/calculatorSteps.ts](../../tests/calculatorSteps.ts) to split `calculatorRestScenario` (`{ request }`) and `calculatorBrowserScenario` (`{ page }`).
   - Refactor and harden [scripts/check-api-docs.mjs](../../scripts/check-api-docs.mjs), [scripts/check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs), [scripts/check-screenplay-provider.mjs](../../scripts/check-screenplay-provider.mjs), and [scripts/generate-api-docs.mjs](../../scripts/generate-api-docs.mjs).
   - Add `tests/contractScripts.spec.ts` proving fail-closed negative controls (pure helpers plus real subprocess exit codes) for all five scripts and workflow governance.
   - Run full `npm run verify` and confirm `test-results/` contains zero PNG screenshots for REST BDD scenarios.
5. **Commit 5 - CI & Pages workflow hardening + weekly scheduled audit (`Workstream A` / `Theme 5`):**
   - Create `.github/workflows/dependency-audit.yml` (`XPS-01` D6).
   - Update [.github/workflows/ci.yml](../../.github/workflows/ci.yml) and [.github/workflows/pages.yml](../../.github/workflows/pages.yml) with live-verified 40-character Node 24 Action SHAs, digest-pinned Playwright container image, Node pin strategy (`C-2`), `persist-credentials: false`, `cancel-in-progress` refinement, and `timeout-minutes` on every job.
   - Re-run `npm run verify` (confirming `check-screenplay-provider` and `tests/contractScripts.spec.ts` validate all three workflows cleanly).
6. **Commit 6 - Documentation, changelog, backlog reconciliation & records (`Workstream D`):**
   - Update [docs/screenplay-flow-through-the-sut.md](../screenplay-flow-through-the-sut.md), [SCREENPLAY.md](../../SCREENPLAY.md), [README.md](../../README.md), [docs/project-structure-and-test-architecture.md](../project-structure-and-test-architecture.md), [CHANGELOG.md](../../CHANGELOG.md), and [docs/backlog.md](../backlog.md) (`v22 -> v23`).
   - Author immutable implementation log `docs/implementation-logs/<date>_cal-26-xps-01-tranche-3-remediation.md` and walkthrough `docs/walkthroughs/<date>_cal-26-xps-01-tranche-3-remediation.md`.
   - Run full local verification (`npm ci`, `npm run audit:ci`, `npm run verify`, `npm run docs:api`), push branch, open ONE unmerged pull request on `NeoCognitus70/calculator-screenplay-bdd`, verify hosted PR CI (`CI` + `Dependency audit`) 100% green, and STOP for explicit owner merge authority.
7. **Post-merge closure (only after explicit owner merge):**
   - Confirm exact-head `main` `CI` and `Pages` workflows succeed; fetch live `https://neocognitus70.github.io/calculator-screenplay-bdd/` and `/openapi.json` to confirm HTTP `200`, `"2 + 3 = 5"` (zero `"2 add 3"`), and byte-identical `openapi.json`.
   - Record delivery evidence in `Outcome` and `_index.md` (`status: implemented`, `delivered: "<UTC date>"`) if required in a docs-only closure update, and coordinate paired handover `v7` in `test-automation-portfolio` (`XPS-01` D2) plus `portfolio-prompts/registry.yml` sync in separate support-repository PRs.

## Verification (including mandatory failing negative controls)

### Positive verification checks (all must exit `0`)

  - **Clean install & provider pin:** `npm ci` and `npm run check:screenplay-provider` (proves immutable `hand-baked-screenplay-pattern@0.3.0` tarball URL, SHA-256, SHA-512, installed `node_modules` version, all workflows clean, and `ci.yml` Playwright image matches locked `@playwright/test` `1.61.1` with 64-hex `@sha256:` digest).
  - **Dependency security audit:** `npm audit --package-lock-only --omit=dev` (`0`), `npm audit --package-lock-only` (`0`), and `npm run audit:ci` (`0`).
  - **Full project gate:** `npm run verify` (`check:screenplay-provider`, `check:screenplay-boundary`, `typecheck`, `build`, `check-api-docs`, `test:provider-contract` 9/9, `npm test` all `unit-and-api` + `bdd` tests with `0` failures and `0` skips).
  - **API documentation generation:** `npm run docs:api` writes byte-stable `docs-site/index.html` (containing `"2 + 3 = 5"`, zero `"2 add 3"`, zero external URLs) and `docs-site/openapi.json` deep-equal to `src/openApiDocument.ts`.
  - **REST BDD fixture isolation evidence:** Inspect `features/.features-gen/features/calculator-api.feature.spec.js` (uses `calculatorRestScenario`, never `page`) and confirm `test-results/` contains `0` PNG files for the two REST API BDD scenarios while retaining the `2` UI PNG screenshots for `calculator-ui.feature`.
  - **Hosted PR CI:** `.github/workflows/ci.yml` passes `verify (Node 20)` (satisfying Ruleset `18941252`) and `verify (Node 24)` (under `C-2(a)`); `.github/workflows/dependency-audit.yml` passes on PR path trigger and uploads `.results/audit/` artefact; zero Node 20 Action deprecation warnings.
  - **Post-merge exact-main & Pages check (after owner merge):** exact-head `main` `CI` and `Pages` green; live `https://neocognitus70.github.io/calculator-screenplay-bdd/` HTTP `200` showing `"2 + 3 = 5"` and byte-identical `/openapi.json`.

### Mandatory failing negative controls

Every repaired oracle, guard, fixture boundary and script MUST be proven with an
automated failing control:

| Target (`item` / `Risk`) | Mandatory failing negative control | Required failing behaviour |
|---|---|---|
| `src/calculatorDomain.ts` & `POST /api/calculations` (`R-01`) | Submit `{ leftOperand: 1e308, operator: 'multiply', rightOperand: 10 }`, `-1e308 * 10`, `1e308 / 1e-10` and `1e308 + 1e308` to `calculate()` and `POST /api/calculations` (pre-fix returns HTTP `200` / `"result": null`). | `calculate()` throws `UnsupportedCalculationError` (or `CalculationValidationError` under `C-1(b)`); API returns HTTP `422` (or `400`) with `ApiErrorResponse`; never HTTP `200` or `"result": null`. |
| `src/apidocs/renderApiReference.ts` & `scripts/check-api-docs.mjs` (`R-02`, `CAL-C1`) | Feed `check-api-docs.mjs` (both pure helper and subprocess) mutated artefacts containing: (1) fabricated `"expression": "2 add 3"`, (2) external `https://cdn.example/x.css` or `src=`, (3) `fetch('/api/calculations')`, (4) broken `#/components/schemas/MissingSchema` `$ref` without matching anchor, (5) non-deterministic bytes, and (6) invalid `openapi.json`. | Every case fails / exits non-zero naming the exact violation. |
| `tests/calculatorFixtures.ts` & `screenplayProviderGateway.ts` (`R-03`) | (1) Assert generated `calculator-api.feature.spec.js` does not request Playwright's `page` fixture and produces `0` screenshots in `test-results/`; (2) request `scenario.actor('Ada', 'browser')` on a `createCalculatorRestScenario(...)` instance (and `'rest'` on a browser scenario); (3) pass a mutated `calculatorFixtures.ts` with `{ page, request }` on `calculatorRestScenario` to `check-screenplay-boundary.mjs`. | Cross-profile actor request throws; `check-screenplay-boundary.mjs` exits non-zero when `page` leaks into the REST fixture. |
| `src/uiController.ts` & `public/index.html` (`R-05`) | Submit a valid calculation (`success`), then submit a second calculation whose `/api/calculations` response is held open via a Playwright route gate; assert `data-state` immediately transitions to `"pending"` (`aria-busy="true"`) while in flight and never matches settled `[data-state="success"], [data-state="error"]` until the second response resolves; also verify an older slow response cannot overwrite a newer submission or reset. | Pre-fix controller stayed at `"success"` and satisfied the settled locator immediately with stale text; post-fix waits accurately for the second outcome and ignores stale responses. |
| `src/calculatorHttpServer.ts` (`R-06`, under `C-3(a)`) | (1) Send a malformed request target that causes `new URL(...)` to throw `TypeError` (via raw socket or unit test); (2) instantiate `createCalculatorServer` with a different working directory and request `GET /` and `GET /uiController.js`. | Malformed URL returns HTTP `400` without crashing the server process (no unhandled rejection); static assets return HTTP `200` regardless of `process.cwd()`. |
| `scripts/check-screenplay-boundary.mjs` (`CAL-C1`, `R-07`) | Run subprocess against temp repo copies with: (1) a forbidden `import ... from 'hand-baked-screenplay-pattern'` in `tests/calculatorTasks.ts`, (2) a forbidden provider import in `src/calculatorDomain.ts`, (3) `process.env` toggle in `screenplayProviderGateway.ts`, and (4) `PromiseNativeScreenplayProvider` leaked into `screenplayProviderGateway.ts`. | Every subprocess invocation exits non-zero (`1`) with diagnostic stderr. |
| `scripts/check-screenplay-provider.mjs` (`CAL-C1`, `R-07`, `R-08`) | Run subprocess against temp repo copies with: (1) tampered `hand-baked-screenplay-pattern` tarball URL or `file:../` in `package.json`, (2) altered `integrity` hash in `package-lock.json`, (3) mismatched `node_modules/hand-baked-screenplay-pattern/package.json` version (`0.2.0`), (4) `repository: NeoCognitus70/hand-baked-screenplay-pattern` in `dependency-audit.yml`, and (5) `ci.yml` Playwright image tag mismatched against `package-lock.json` (`v1.60.0-noble`) or missing `@sha256:` digest. | Every subprocess invocation exits non-zero (`1`) naming the exact drift. |
| `scripts/generate-api-docs.mjs` (`CAL-C1`) | Pass an unwritable output path (an existing regular file path as `outDir`) to `generate-api-docs.mjs` subprocess. | Exits non-zero (`1`) without silently succeeding. |
| `scripts/check-dependency-audit.mjs` & workflow governance (`XPS-01` D6, `R-08`) | Feed (1) missing report file, (2) empty `""` stdout, (3) malformed JSON, (4) missing `metadata.vulnerabilities`, (5) synthetic prod `low: 1`, and (6) synthetic dev `high: 1` to `check-dependency-audit.mjs`; test workflow governance validator with a floating `@v7` tag, missing `persist-credentials: false`, missing `timeout-minutes`, or `pages: write` on `dependency-audit.yml`. | Every case fails closed (exit `1` / throws). |

## Delivery and rollback

### Delivery

  - **Repository:** `NeoCognitus70/calculator-screenplay-bdd` only (no cross-repo commits inside this PR).
  - **Branch and PR:** Single topic branch `maint/cal-26-xps-01-tranche-3-remediation` cut from clean `main@9ceb457`, opened as one unmerged pull request after all local checks and negative controls pass.
  - **Merge authority:** Owner (`Gary Brooks`) retains sole merge authority after reviewing green PR CI evidence across `.github/workflows/ci.yml` and `.github/workflows/dependency-audit.yml`.
  - **Cross-repository follow-up (separate support-repo PRs after owner merge and exact-main + live Pages verification):**
    - Author paired handover `v7` (`session-notes/calculator-screenplay-bdd_session-notes_v7_*.{md,html}`) and rebuild `session-notes/manifest.json` in `test-automation-portfolio` (`XPS-01` D2), recording the return to closed/resting status.
    - Sync `portfolio-prompts/registry.yml` notes (recording `CAL-26` / `CAL-C1` closure, updated verified test counts, weekly `dependency-audit.yml`, and return to closed/resting) and regenerate `portfolio-prompts/README.md`.

### Rollback and recovery verification

  - **Withdrawal before merge:** Close the unmerged PR and delete branch `maint/cal-26-xps-01-tranche-3-remediation`; `main@9ceb457` and live GitHub Pages remain untouched.
  - **Full rollback after integration:** Propose a reviewed revert PR using `git revert -m 1 <merge-sha>` on `main`; preserve decision history in `docs/implementation-plans/` and `docs/backlog.md`; verify recovery with `npm ci && npm run verify && npm run docs:api`, green `CI` and `Pages` runs on `main`, and live HTTP `200` check on GitHub Pages.
  - **Partial rollback:** Because Commit 2 isolates manifest/policy changes, Commit 3 isolates runtime/API-docs/UI fixes, Commit 4 isolates BDD fixture split and scripts, and Commit 5 isolates workflows, any single workstream can be reverted cleanly without discarding unrelated verified fixes.

## Decisions put to the owner

Umbrella decisions **D1** (consolidated per-repo child plan and PR, owner merges),
**D2** (post-merge paired handover refresh), and **D6** (weekly scheduled
dependency-audit workflow) were approved in `XPS-01 v1` (2026-12-14, Gary Brooks)
and are carried forward without re-asking. Five bounded local decisions are put to
the owner alongside approval of `CAL-26 v1`:

  - **C-1 (Numeric overflow HTTP status code and domain error in `calculate()`, `R-01`):**
    - `(a)` (Recommended) Throw `UnsupportedCalculationError(['Calculation result must be a finite number.'])`, returning **HTTP `422 Unprocessable Content`** with `ApiErrorResponse`. Matches the documented CAL-02 boundary (`400` = malformed JSON or invalid input contract; `422` = valid finite inputs whose calculation is unsupported, alongside division by zero) with zero HTTP routing changes.
    - `(b)` Throw `CalculationValidationError`, returning **HTTP `400 Bad Request`**.
  - **C-2 (Explicit Node LTS pin `.nvmrc` and active GitHub Ruleset `18941252` `verify (Node 20)` compatibility, Theme 5 / `R-08`):**
    - `(a)` (Recommended) Commit `.nvmrc` pinned to `24` and use `node-version-file: '.nvmrc'` in `pages.yml` and `dependency-audit.yml`; run a parallel two-cell matrix `[20, 24]` in `ci.yml` (`name: verify (Node ${{ matrix.node }})`) so active Ruleset `18941252` (`required_status_checks: ["verify (Node 20)"]`) stays satisfied automatically without merge deadlock while also gating active Node 24 LTS and honestly proving `"engines": { "node": ">=20" }`.
    - `(b)` Commit `.nvmrc` (`24`) and run a single `verify (Node 24)` job in `ci.yml` (owner updates GitHub Ruleset `18941252` required status check from `verify (Node 20)` to `verify (Node 24)` and raises `"engines": { "node": ">=24" }`).
    - `(c)` Commit `.nvmrc` (`20`) and remain on Node 20 only across all workflows (no ruleset change, keeps April 2026 EOL runtime).
  - **C-3 (Scope of `R-06` HTTP server edge hardening and `R-09` stack preservation under closed/resting posture):**
    - `(a)` (Recommended) Include surgical, zero-dependency reliability fixes in `src/calculatorHttpServer.ts` (top-level `.catch(...)` on `routeRequest`, malformed URL `400`, and `import.meta.url`-relative asset resolution) plus preserving `testInfo.error?.stack` in `tests/calculatorFixtures.ts`, while leaving `/health` OpenAPI schema, `405` routing, and `providerContractProfile.ts` protected `ensure()` strings untouched.
    - `(b)` Strict minimum: omit `R-06` and `R-09` completely and deliver only `R-01`, `R-02`, `R-03`, `R-04`, `R-05`, `CAL-C1`/`R-07`, `R-08` and `XPS-01` D6.
    - `(c)` Include `(a)` plus `/health` response schema and `additionalProperties: false` on `CalculationRequest` in `src/openApiDocument.ts`.
  - **C-4 (Dev-dependency freshness vs zero-churn lockfile posture when live `npm audit` is `0`):**
    - `(a)` (Recommended) Keep `package.json` dependency versions and `package-lock.json` locked versions completely unchanged (`0` prod / `0` total vulnerabilities across all 44 packages; immutable `hand-baked-screenplay-pattern@v0.3.0` untouched per ADR 0002; `@playwright/test@1.61.1` remains aligned with digest-pinned `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:5b8f294a...`).
    - `(b)` Refresh in-range devDependencies (`@playwright/test` `1.61.1 -> 1.66.1`, `@types/node` `22.20.1 -> 22.20.8`, `playwright-bdd` `9.2.0 -> 9.2.1`) and move `ci.yml` to digest-pinned `mcr.microsoft.com/playwright:v1.66.1-noble@sha256:...` in Commit 2 (still keeping `hand-baked-screenplay-pattern@v0.3.0` untouched).
  - **C-5 (`CHANGELOG.md` release cut and version metadata policy, Review Q2 / `R-04`):**
    - `(a)` (Recommended) Keep `package.json`, `package-lock.json` root and `src/openApiDocument.ts` at `"0.2.0"`, add omitted `CAL-21`, post-PR #43 records (`LIFECYCLE-P7-B3`, `CAL-C1`, PR #46 review) and `CAL-26` cleanly under `## [Unreleased]`, and document explicitly that `0.2.0` remains the latest cut version while the repository returns to closed/resting status.
    - `(b)` Cut closing version `0.3.0` dated on merge day in `CHANGELOG.md`, bumping `package.json`, `package-lock.json` root fields and `src/openApiDocument.ts` `info.version` together in Commit 2 (honouring CAL-15/16 single-source policy).

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **C-1 - Overflow HTTP status code (`R-01`)** | `(a)` `UnsupportedCalculationError` -> HTTP `422 Unprocessable Content`; `(b)` `CalculationValidationError` -> HTTP `400 Bad Request` | **(a)** HTTP `422` (matches CAL-02 domain-rejection contract) | `C-1(a)` (Gary Brooks, 2026-12-23) |
| **C-2 - Node LTS `.nvmrc` & Ruleset `18941252`** | `(a)` `.nvmrc` = `24`, `pages.yml`/`dependency-audit.yml` use `.nvmrc`, `ci.yml` matrix `[20, 24]` preserving `verify (Node 20)`; `(b)` Single `verify (Node 24)` + manual Ruleset edit; `(c)` `.nvmrc` = `20` everywhere | **(a)** `.nvmrc` = `24` + `ci.yml` `[20, 24]` matrix (zero ruleset deadlock) | `C-2(a)` (Gary Brooks, 2026-12-23) |
| **C-3 - `R-06` server edges & `R-09` stack trace** | `(a)` Surgical `routeRequest` catch, malformed URL `400`, `import.meta.url` asset path, stack preservation; `(b)` Omit `R-06`/`R-09`; `(c)` `(a)` plus `/health` schema & `additionalProperties: false` | **(a)** Surgical server reliability + stack preservation | `C-3(a)` (Gary Brooks, 2026-12-23) |
| **C-4 - Dev-dependency lockfile posture** | `(a)` Keep locked devDependencies unchanged (`0` vulnerabilities, zero lockfile churn); `(b)` Bump in-range devDependencies + Playwright `1.66.1` container | **(a)** Zero lockfile churn (`0` live advisories) | `C-4(a)` (Gary Brooks, 2026-12-23) |
| **C-5 - `CHANGELOG.md` release cut** | `(a)` Keep `"0.2.0"`, add `CAL-21` + post-PR #43 + `CAL-26` under `[Unreleased]`; `(b)` Cut `0.3.0` across `package.json`, lockfile and OpenAPI | **(a)** Keep `"0.2.0"` with complete `[Unreleased]` record | `C-5(a)` (Gary Brooks, 2026-12-23) |

## Owner authorisation

> Approved `CAL-26 v1` on `2026-12-23` with options `C-1(a)`, `C-2(a)`, `C-3(a)`,
> `C-4(a)`, and `C-5(a)`. Merge authority remains with the owner (`Gary Brooks`).

  - **Approved by:** Gary Brooks (project owner)
  - **Approval date:** `2026-12-23`
  - **Approved version and scope:** `CAL-26 v1` (`XPS-01` Tranche 3 narrow post-closure remediation, contract correctness, fail-closed gates and CI hardening) with all recommended `(a)` decisions (`C-1(a)` through `C-5(a)`).
  - **Merge authority:** Owner (`Gary Brooks`) retains sole merge authority on the resulting pull request.

## Outcome

Implemented, merged on owner authority in [PR 47](https://github.com/NeoCognitus70/calculator-screenplay-bdd/pull/47) at `main@a982cc4` (`2026-12-26`), and verified green on exact-head `main` (`CI` run [`51967223345`](https://github.com/NeoCognitus70/calculator-screenplay-bdd/actions/runs/51967223345) PASS, `Pages` run [`51967223437`](https://github.com/NeoCognitus70/calculator-screenplay-bdd/actions/runs/51967223437) PASS; live API reference HTTP `200`, `8,063` B at <https://neocognitus70.github.io/calculator-screenplay-bdd/>). Returned to closed/resting posture with `0` open items and `0/0` audit.
