<!--
  AUDIENCE: Engineers, AI agents, and consumers tracking what changed between versions.
  PURPOSE:  Provide a human-readable history of all notable changes. Append only — never
            edit or delete past entries.
  LOCATION: CHANGELOG.md (repository root)
  TEMPLATE: test-automation-portfolio/templates/changelog.template.md
  FORMAT:   Based on https://keepachangelog.com/en/1.0.0/
            Versioning follows https://semver.org/spec/v2.0.0.html
-->

# Changelog

All notable changes to calculator-screenplay-bdd will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

> Release-cut policy (`CAL-26` Decision `C-5(a)`, 2026-12-23): `0.2.0` remains the latest cut
> version across `package.json`, `package-lock.json`, and `src/openApiDocument.ts` while the
> repository returns to closed/resting status after `CAL-26`.

### Added

- Added portfolio-standard dependency audit governance and `CAL-C1` negative-control tests
  (`CAL-26` / `XPS-01` Tranche 3, owner-approved 2026-12-23 with `C-1(a)` through `C-5(a)`):
  `.nvmrc` pinned to Node `24` LTS, `docs/dependency-audit-policy.md`, zero-dependency fail-closed
  validator `scripts/check-dependency-audit.mjs` (`npm run audit:ci`), weekly scheduled
  `.github/workflows/dependency-audit.yml` (`cron: '0 6 * * 1'`, `contents: read`, SHA-pinned
  Actions, 7-day `.results/audit/` artefact upload), and `tests/contractScripts.spec.ts` proving
  all five repository scripts and workflow governance fail closed via pure helpers and real
  subprocess exit codes.
- Recorded post-Phase-2 governance additions from PRs #43 to #46:
  `LIFECYCLE-P7-B3` local development workflow, plan index, and plan template (PRs #43 and #44,
  2026-12-10); `CAL-C1` verdict-script negative-control candidate recorded in backlog v22 (PR #45,
  2026-12-13, now promoted and resolved inside `CAL-26`); and the Antigravity Gemini 4 v1 code
  review (PR #46, 2026-12-13).
- Added the deterministic, self-contained static API reference (`CAL-21`, PRs #30 and #31,
  2026-08-04, retroactively recorded here for completeness): pure `src/apidocs/renderApiReference.ts`
  and `src/apidocs/generateApiDocs.ts`, `scripts/generate-api-docs.mjs`, `scripts/check-api-docs.mjs`,
  and `.github/workflows/pages.yml` publishing `https://neocognitus70.github.io/calculator-screenplay-bdd/`.

### Changed

- Hardened BDD fixtures, guard scripts, workflows, and documentation in `CAL-26` (`R-03`, `R-04`,
  `R-07`, `R-08`, `R-09`):
  - Split `calculatorScenario` into profile-specific Playwright fixtures `calculatorRestScenario`
    (`{ request }`, zero Chromium launch or blank screenshots) and `calculatorBrowserScenario`
    (`{ page }`), backed by `createCalculatorRestScenario` and `createCalculatorBrowserScenario`
    with cross-profile rejection and `testInfo.error?.stack` preservation on failure.
  - Hardened `scripts/check-api-docs.mjs` (domain-derived `"2 + 3 = 5"` assertion, rejection of
    `"2 add 3"`, local `#/components/schemas/*` anchor resolution),
    `scripts/check-screenplay-boundary.mjs` (`src/` + `tests/` provider-import scan, split fixture
    enforcement), `scripts/check-screenplay-provider.mjs` (all `.github/workflows/*.yml`,
    installed `node_modules` version `0.3.0`, Playwright container version and `@sha256:` digest
    parity), and `scripts/generate-api-docs.mjs` (exported `writeApiDocs(outDir)`).
  - Updated `.github/workflows/ci.yml` to a `[20, 24]` Node matrix (keeping Ruleset `18941252`
    `verify (Node 20)` satisfied alongside Node 24 LTS), 40-character SHA-pinned Node 24 Actions,
    digest-pinned `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:5b8f294a...`, and branch-scoped
    concurrency cancellation; pinned Actions, `.nvmrc`, and explicit job timeouts in
    `.github/workflows/pages.yml`.
  - Preserved `hand-baked-screenplay-pattern@v0.3.0` and all locked dependencies untouched (`0`
    lockfile churn; `0` prod / `0` total live audit vulnerabilities).
  - Reconciled `docs/screenplay-flow-through-the-sut.md`, `SCREENPLAY.md`, `README.md`,
    `docs/project-structure-and-test-architecture.md`, and `docs/backlog.md` (`v22 -> v23`). Suite
    grew from 51 to 67 tests (`9` `provider-contract` + `58` remaining `unit-and-api`/`bdd`, `0`
    skipped).
- Completed provider-switching Phase 2 (CAL-22..25) after green implementation-head and merged-main
  evidence. The required CI job now runs in the version-matched Playwright 1.61.1 Noble container,
  avoiding the GitHub-hosted runner's degraded Ubuntu package mirror; the redundant host
  `playwright install --with-deps` bootstrap is removed and a 15-minute job timeout prevents an
  infrastructure stall from consuming the six-hour platform maximum.
- Added the permanent bounded provider-contract gate (CAL-25):
  `npm run test:provider-contract` now isolates the 9 dual-provider checks in their own Playwright
  project, while `npm test` runs the unchanged 42-test remainder. `npm run verify` and the required
  Node 20 CI job execute both exactly once. Executable profile metadata locks two provider IDs, the
  two approved REST case IDs, their semantics and protected domain descriptions; ADR 0003 records
  the static gateway, evidence boundary, limitations and explicit non-goals.
- Added the bounded alternate-provider REST proof (CAL-24). A deliberately small Calculator-owned
  Promise-native adapter now runs beside hand-baked only in dedicated provider tests, with no new
  runtime dependency and no change to the static browser/BDD default. Both adapters pass the four
  exported v0.3.0 conformance cases, and the same Calculator REST Tasks, Questions and assertions
  prove equivalent accepted, rejected and deliberate assertion-failure observations. Native
  lifecycle events are truthfully translated at each adapter boundary, preserving order,
  descriptions, original errors and exactly-once outcomes. Nine focused provider checks grow the
  suite from 42 to 51 tests.
- Introduced one Calculator-owned Screenplay composition gateway (CAL-23). A scenario-scoped
  Playwright fixture now owns provider lifecycle and Actor requests for both REST and browser
  profiles; domain Tasks, Questions, interactions and adapters consume structural Calculator
  contracts instead of importing native provider classes. The statically selected hand-baked v0.3.0
  adapter is the sole runtime adapter import, maps typed abilities and lifecycle to its native Stage,
  and rejects profile mixing. A deterministic boundary guard enforces those constraints without
  changing the then-42-test suite or Gherkin wording.
- Pinned `hand-baked-screenplay-pattern` to its immutable v0.3.0 GitHub release artefact (CAL-22),
  replacing the moving sibling `file:../` dependency and both workflows' floating provider `main`
  checkout. A standalone Calculator checkout now installs with `npm ci`; ADR 0002 records the exact
  release URL, published SHA-256 and local-development policy. The deterministic
  `check:screenplay-provider` gate protects the manifest, lockfile, workflows, README and decision
  evidence from drift, and the retired sibling preflight/build path has been removed.

### Fixed

- Hardened runtime domain overflow, API reference derivation, browser UI state machine, and HTTP
  server edges (`CAL-26`, review findings `R-01`, `R-02`, `R-05`, `R-06` under Decisions `C-1(a)`
  and `C-3(a)`):
  - `src/calculatorDomain.ts`: check `Number.isFinite(result)` after arithmetic evaluation and
    throw `UnsupportedCalculationError(['Calculation result must be a finite number.'])` (HTTP
    `422 Unprocessable Content`) so overflowing finite inputs such as `1e308 * 10` never return
    HTTP `200` with `"result": null`.
  - `src/apidocs/generateApiDocs.ts` and `src/apidocs/renderApiReference.ts`: derive the
    illustrative response example directly from `calculate({ leftOperand: 2, operator: 'add',
    rightOperand: 3 })` (`"2 + 3 = 5"`), replacing the fabricated hardcoded `"2 add 3"`.
  - `public/index.html` and `src/uiController.ts`: add initial `data-state="idle"`, set
    `data-state="pending"` and `aria-busy="true"` before awaiting `fetch(...)`, clear `aria-busy`
    on `success`/`error`/`reset`, and guard concurrent or reset submissions with a monotonic
    submission sequence counter so stale responses never overwrite newer results or resets.
  - `src/calculatorHttpServer.ts`: attach top-level `.catch(...)` error handling around
    `routeRequest` (`500` when headers are unsent), catch malformed URL `TypeError` to return
    HTTP `400 Bad Request`, and resolve static assets relative to `import.meta.url` instead of
    `process.cwd()`.
- Single-sourced the release version (CAL-16, Codex review v1 Risk 1): `package-lock.json`'s two
  root version fields and the OpenAPI `info.version` (`src/openApiDocument.ts`) were still `0.1.0`
  while `package.json` declared `0.2.0`. The lockfile was refreshed via npm tooling and the OpenAPI
  version aligned to the package release (the confirmed policy). A deterministic drift test
  (`tests/api.spec.ts`) now fails if `package.json`, the lockfile root, and the OpenAPI version ever
  diverge. No dependency resolution changed.
- Reject blank browser operands instead of silently calculating them as zero (CAL-17, Codex review
  v1 Risk 2): `readNumber` in `src/uiController.ts` now treats an empty or whitespace-only operand
  as *missing input* — previously `Number('')`/`Number('   ')` were `0`, so a blank field produced a
  silent zero result. Numeric zero, negatives and decimals still reach the API. The `novalidate`
  form means the controller's accessible `data-state` feedback owns validation; a new decision-table
  browser test (`tests/uiController.spec.ts`) covers blank-left, blank-right, zero and decimal
  operands. The local UI operator list is tied to the shared `CalculatorOperator` type via
  `satisfies` (the browser entry module is served standalone, so it cannot import the runtime guard).
- Centralised strict port parsing (CAL-18, Codex review v1 Risk 3): the app (`src/environment.ts`)
  and `playwright.config.ts` previously parsed `CALCULATOR_PORT` two incompatible ways — both with
  `Number.parseInt`, which accepts a numeric prefix (`3100abc` → `3100`) and truncates fractions and
  exponents (`1.5`/`1e3` → `1`), and the config did not range-check at all. A new shared
  `src/parsePort.ts` accepts only a full string of digits naming an integer in `[1, 65535]` and both
  call sites now use it; its error states the accepted format. Table-driven tests
  (`tests/parsePort.spec.ts`) cover `1`, `65535`, `0`, `65536`, `1.5`, `1e3`, `3100abc`, blank and
  whitespace. Default port `3100` and the `CALCULATOR_BASE_URL` override are unchanged.
- Enforced the JSON media type on `POST /api/calculations` with a `415` contract path (CAL-19, Codex
  review v1 Risk 4): the endpoint now accepts `application/json` case-insensitively (with an optional
  `charset` parameter) and returns `415 Unsupported Media Type` — using the standard `ApiErrorResponse`
  shape, before the body is read — for a missing or unsupported `Content-Type`. Documented in
  `src/openApiDocument.ts`; focused tests in `tests/api.spec.ts` cover plain JSON, JSON with charset,
  a missing type and `text/plain`. The existing `400`/`413`/`422` paths are untouched and stay green.
- Made `CalculatorServer.listen()` reject a failed bind (CAL-20, Codex review v1 Risk 5): it
  previously resolved unconditionally and left a bind failure (e.g. `EADDRINUSE`) to surface as an
  uncaught `'error'` event. It now attaches one-shot `listening`/`error` listeners (each removing the
  other), so a failed bind rejects the advertised promise and neither listener leaks past startup. A
  lifecycle test (`tests/serverLifecycle.spec.ts`) binds an ephemeral port, attempts a colliding
  second bind and asserts the controlled rejection with no leaked server.

## [0.2.0] — 2026-07-19

### Added

- Added a request-body size cap (TRIAGE-02, review v2 Risk 2): `readJsonBody` in
  `src/calculatorHttpServer.ts` now counts bytes while streaming and rejects a body over 10 KiB
  with `413 Payload Too Large` (the standard `ApiErrorResponse` shape), before `JSON.parse` runs.
  The response is documented in `src/openApiDocument.ts` alongside the endpoint's existing
  `400`/`422` entries. Suite grew 18 → 19.
- Added a [publication-readiness audit](./docs/audits/2026-07-14_public-readiness.md) covering
  source and GitHub history, licences, generated and large artefacts, documentation/CI safety,
  dependency state, and clean bootstrap evidence. The repository remains private pending explicit
  owner approval.
- Added failure-only retention of Playwright reports, traces, and screenshots in CI.
- Added the canonical Apache License 2.0 terms, aligned package metadata, and a README boundary
  distinguishing this project from its separately licensed sibling Screenplay provider
  (portfolio P-04 / D-05).
- Added `scripts/preflight-screenplay.mjs`, run before `prepare:screenplay` and `verify`
  (`--built`), which fails fast with the exact clone remedy when the sibling
  `hand-baked-screenplay-pattern` checkout is missing or unbuilt.
- Added [ADR 0001](./docs/adr/0001-consume-screenplay-library-via-sibling-checkout.md)
  recording the decision to keep the `file:../` sibling-checkout convention (with its
  revisit trigger), resolving backlog Risk #1.
- Added this `CHANGELOG.md`, scaffolded from the portfolio changelog template.
- Added a CI workflow (`.github/workflows/ci.yml`) running `npm run verify` on pull requests
  and pushes to `main` (Node 20, npm cache). Per [ADR 0001](./docs/adr/0001-consume-screenplay-library-via-sibling-checkout.md)
  it checks out the now-public sibling `hand-baked-screenplay-pattern` (its `main`) side by
  side, so the `file:../` dependency and `prepare:screenplay` resolve as they do locally.
  Resolves backlog Risk #2.
- Added bottom-of-pyramid edge-coverage tests (review Risk 5 / CAL-05): `tests/api.spec.ts`
  now covers the malformed-JSON 400 path and an unknown-route 404; `tests/domain.spec.ts` adds
  ISTQB boundary-value cases (negative operands across zero, a large product, a finite but
  non-terminating division) backing the README's boundary-value claim. The BDD layer is
  unchanged.
- Added a contract-drift guard test (CAL-06): `tests/api.spec.ts` now asserts the operator
  `enum` published at `/openapi.json` (`src/openApiDocument.ts`) is set-equal to
  `calculatorOperators` (`src/calculatorContracts.ts`), so an operator added or removed in one
  place without the other fails the suite. Suite grew 16 → 17.

### Fixed

- Fixed the README's "Public-readiness status" section stating the repository "remains private"
  (TRIAGE-01, review v2 Risk 1): the repository was actually made public on 2026-07-14T16:49:29Z,
  with every publication-runbook post-change check passed. The section now states the real status,
  dated, with a link to the audit. `docs/backlog.md` bumped v9 → v10 recording the closure and
  correcting a stale "Based on" header reference (review v2 Risk 5).
- Fixed the UI controller's `data-state` contract being non-total (CAL-11): `submitCalculation`
  in `src/uiController.ts` now wraps its `fetch`/`response.json()` call in `try/catch`, routing
  a network failure or unparseable response through the existing `showError(...)` path ("The
  calculator service could not be reached."). Every submission now settles to `success` or
  `error`; previously a failed fetch left an unhandled rejection and the element stuck at
  `data-state="idle"`. Verified by a new `tests/uiController.spec.ts` that aborts the
  `/api/calculations` route and asserts the settled error state. Suite grew 17 → 18.
- Fixed the write-only `Remember` loop (CAL-12): added `TheRememberedCalculation`
  (`tests/calculatorQuestions.ts`), which recalls `lastCalculationRequest` via `Recall.the(...)`
  and passes it through the same pure `calculate()` the server/UI use. The "the API result
  should be" and "the displayed result should be" Then steps now assert the recalled/derived
  value matches the observed outcome, so `Remember` is exercised, not just written.
  `SCREENPLAY.md`'s scenario-memory claim is now true. No reduction in scenario coverage;
  suite count unchanged (18).
- Fixed `prepare:screenplay` mutating the sibling repository. `npm --prefix ../hand-baked-screenplay-pattern install`
  resolved this project's `file:../` reference from the *consumer's* directory and injected a
  circular `"calculator-screenplay-bdd": "file:../calculator-screenplay-bdd"` dependency into the
  sibling's `package.json`/`package-lock.json` on every run. The script now `cd`s into the sibling
  before `npm install && npm run build`, leaving the sibling's tree clean.
- Fixed a flaky displayed-message question: `TheDisplayedCalculation.message()` read
  `#calculation-result` with a one-shot `textContent()` that raced the UI controller's async
  render and read the idle prompt on fast CI runners. It now waits for the controller's settled
  `data-state` (`success`/`error`) before reading.

### Changed

- Updated the README and `docs/project-structure-and-test-architecture.md` to name all three
  `tests/*.spec.ts` files — `api.spec.ts`, `domain.spec.ts`, and `uiController.spec.ts` — and
  describe the last as browser-backed (TRIAGE-03, review v2 Risk 3); the docs previously named
  only the first two and described `unit-and-api` as non-browser, drift left behind by CAL-11.
  Added a comment on `unit-and-api` in `playwright.config.ts` explaining the deliberately absent
  `devices['Desktop Chrome']` profile.
- Updated the CI actions to their current v7 majors and disabled persisted checkout credentials.
- Raised the documented and machine-readable Node.js floor to 20, matching the sibling project and
  CI, and made `npm ci` the reproducible Calculator install command.
- Made `prepare:screenplay` use `npm ci` so preparing a clean sibling checkout does not rewrite its
  tracked lockfile.
- Upgraded `playwright-bdd` from v8 to v9 and removed unused `tsx`, clearing six dev-only dependency
  advisories without changing the application dependency surface.
- Changed the README prerequisites from "the sibling project must be present" to an explicit
  clone-both-repositories-side-by-side quick-start linking ADR 0001.
- Set `fullyParallel: false` in `playwright.config.ts` to match reality: there is a single
  shared `webServer` with no per-test data isolation, and every test script already pins
  `--workers=1`. The config previously advertised `fullyParallel: true`, an isolation guarantee
  the scripts silently overrode. A comment records what must change (per-test state isolation or
  a server-per-worker) before parallelism is safe.
- Documented the REST rejection-contract convention in the `features/calculator-api.feature`
  header: "reject the calculation with ..." denotes a well-formed but unsupported request (HTTP
  422), distinct from a malformed request (HTTP 400) covered at the API-integration layer. This
  surfaces the 400-vs-422 distinction at the business-readable BDD layer, which previously only
  lived in the Screenplay task `Calculate.shouldHaveBeenRejectedAsUnsupported()`.
- Moved the `screenshot: 'on'` trade-off next to the setting in `playwright.config.ts`: an
  inline comment now points at the README "Screenshots" guidance to switch to
  `only-on-failure` for larger suites. The config is the most-copied file, so the caveat
  travels with it.
- Recorded a dated review-log entry in [ADR 0001](./docs/adr/0001-consume-screenplay-library-via-sibling-checkout.md):
  the CI sibling checkout's floating `ref: main` was reviewed 2026-06-17 (review Risk 4 / CAL-04)
  and deferral reaffirmed — no CI pin added; the pin-to-tag remedy stays gated on the ADR's
  external-consumers trigger.

---

## [0.1.0] — 2026-06-11

The initial release: a pedagogical calculator application and a test suite that climbs the
test pyramid from unit checks to Screenplay-backed Gherkin scenarios.

### Added

- **Application**: a pure calculator domain (`src/calculatorDomain.ts`), a dependency-free
  Node HTTP server with static asset serving (`src/calculatorHttpServer.ts`), a hand-written
  OpenAPI document served at `/openapi.json`, and a static browser UI (`public/`).
- **Test suite**: Playwright `unit-and-api` project (domain and REST integration specs under
  `tests/`) and a `bdd` project generating specs from Gherkin (`features/`) via playwright-bdd,
  with Screenplay tasks, interactions, questions, and abilities consuming the sibling
  `hand-baked-screenplay-pattern` library (`file:../`).
- **Screenplay guide**: `SCREENPLAY.md` mapping the core primitives to the calculator examples,
  plus always-on screenshots as teaching evidence in browser-backed tests.
- **Documentation**: `docs/screenplay-flow-through-the-sut.md`, a pedagogical walkthrough of the
  Screenplay flow through the system under test (PR #1).
- **Process**: `docs/backlog.md` as the project's source of truth for outstanding work, added
  when the project was onboarded to the portfolio prompt conventions (PR #2).
