# Risks and Issues

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_calculator-screenplay-bdd.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Full repository code review (`main` at `ddee056`, against `docs/backlog.md` v22)

## Severity Legend

- **HIGH:** Likely security flaw, data loss, secret exposure, or core suite/build failure requiring immediate remediation.
- **MEDIUM:** User-visible correctness defect, contract violation, misleading public artefact, or substantive architecture/documentation drift.
- **LOW:** Bounded robustness gap, latent test/lifecycle race, or supply-chain/maintainability hardening opportunity.
- **INFO:** Diagnostic or subtle behavioural observation with no current failure impact.

**No HIGH findings were identified.** All 51 tests in `npm run verify` passed locally and `npm audit --audit-level=low` reported 0 vulnerabilities. Findings below are ordered from highest to lowest priority.

---

## Risk 1 [MEDIUM]: Non-finite arithmetic overflow returns HTTP 200 with `"result": null`, violating the OpenAPI and TypeScript contracts

- **Risk Description/Explanation:**
  `validateCalculationRequest` verifies that both input operands are finite numbers, and `calculate()` rejects division by zero (`rightOperand === 0`), but `calculate()` never checks whether the computed `result` is finite. For valid finite IEEE-754 operands whose product, sum, difference, or quotient overflows `Number.MAX_VALUE` (for example `1e308 * 10` or `1e308 / 1e-10`), `applyOperator()` returns `Infinity` or `-Infinity`. When `calculatorHttpServer.ts` passes that object to `JSON.stringify(...)`, JavaScript silently serialises `Infinity` to `null` while returning HTTP `200 OK`.

- **Evidence Outline:**
  - [calculatorDomain.ts](../../src/calculatorDomain.ts) (lines 61-72): `calculate()` returns `{ result, expression }` directly without checking `Number.isFinite(result)`.
  - [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (lines 140-143, 217-225): `handleCalculation()` sends `calculate(calculationRequest)` with status `200` via `JSON.stringify(body)`.
  - [openApiDocument.ts](../../src/openApiDocument.ts) (lines 120-127): `CalculationSuccessResponse` requires `result` of OpenAPI type `number` (non-nullable).
  - [calculatorContracts.ts](../../src/calculatorContracts.ts) (lines 20-23): `CalculationSuccessResponse` declares `readonly result: number`.
  - [domain.spec.ts](../../tests/domain.spec.ts) (lines 71-86): boundary tests stop at `1_000_000 * 1_000_000` and `1 / 3`; overflow is untested.
  - Verified empirically against built `dist/calculatorDomain.js`:
    ```text
    raw:  { result: Infinity, expression: '1e+308 * 10 = Infinity' }
    json: {"result":null,"expression":"1e+308 * 10 = Infinity"}
    ```

- **Impact Analysis:**
  - Valid requests that pass input validation silently breach both the published OpenAPI 3.1 contract (`result: number`) and the TypeScript response contract (`CalculationSuccessResponse`), returning `"result": null` with HTTP `200 OK`.
  - Any schema-validating API client or consumer treating `200` responses as numeric will fail or propagate `null`.
  - Weakens the repository's ISTQB boundary-value analysis claim in [README.md](../../README.md) (line 71) and [domain.spec.ts](../../tests/domain.spec.ts) (lines 53-55).

- **Refactor Recommendation and Strategy:**
  - Add a finiteness guard in [calculatorDomain.ts](../../src/calculatorDomain.ts) immediately after `applyOperator(...)`:
    ```ts
    // src/calculatorDomain.ts (lines 66-72)
    const result = applyOperator(request.operator, request.leftOperand, request.rightOperand);
    if (!Number.isFinite(result)) {
      throw new UnsupportedCalculationError(['Calculation result must be a finite number.']);
    }
    ```
  - Because `UnsupportedCalculationError` already maps to HTTP `422 Unprocessable Content` in [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (lines 169-175), no HTTP routing changes are needed.
  - Add overflow cases (`1e308 * 10`, `-1e308 * 10`, `1e308 / 1e-10`) in [domain.spec.ts](../../tests/domain.spec.ts) and a `422` integration test in [api.spec.ts](../../tests/api.spec.ts).

---

## Risk 2 [MEDIUM]: Published static API reference displays a fabricated response `expression` (`"2 add 3"`) that contradicts the actual API and backlog CAL-21 claims

- **Risk Description/Explanation:**
  The static API reference rendered from `src/openApiDocument.ts` and deployed to GitHub Pages (`https://neocognitus70.github.io/calculator-screenplay-bdd/`) hardcodes an illustrative `200 OK` response for `POST /api/calculations` with `{ "result": 5, "expression": "2 add 3" }`. The real calculator API never emits that format: it formats expressions with operator symbols and the computed result (`"2 + 3 = 5"`).

- **Evidence Outline:**
  - [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (lines 173-177):
    ```ts
    // src/apidocs/renderApiReference.ts (lines 173-177)
    function renderIllustrativeExample(doc: OpenApiDocument): string {
      if (!doc.paths['/api/calculations']?.['post']) return '';
      const request = JSON.stringify({ leftOperand: 2, operator: 'add', rightOperand: 3 }, null, 2);
      const response = JSON.stringify({ result: 5, expression: '2 add 3' }, null, 2);
    ```
  - [calculatorDomain.ts](../../src/calculatorDomain.ts) (lines 68-71): real response format is `` `${request.leftOperand} ${symbolFor(request.operator)} ${request.rightOperand} = ${result}` ``.
  - [api.spec.ts](../../tests/api.spec.ts) (lines 110-118): tests the exact same payload `{ leftOperand: 2, operator: 'add', rightOperand: 3 }` and asserts `{ result: 5, expression: '2 + 3 = 5' }`.
  - [check-api-docs.mjs](../../scripts/check-api-docs.mjs) (lines 38-64): verifies only presence of paths, methods, status codes, schema names, property names, and self-containment regexes; never checks the illustrative example against `calculate(...)`.
  - **Contradiction with `docs/backlog.md`:** [backlog.md](../../docs/backlog.md) (lines 287-294, 304-310) marks CAL-21 complete as "drift-proof" and "contract-faithful", and [README.md](../../README.md) (lines 176-186) promotes the published Pages URL as the project's public showcase artefact.

- **Impact Analysis:**
  - External visitors, API consumers, and technical reviewers reading the published GitHub Pages documentation see a response payload that directly contradicts the live server and tests.
  - Demonstrates a real drift gap in a showcase artefact explicitly advertised as drift-proof.

- **Refactor Recommendation and Strategy:**
  - Replace the hand-typed response object in [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (line 176) with `'2 + 3 = 5'`, or better yet pass a domain-derived example from [generateApiDocs.ts](../../src/apidocs/generateApiDocs.ts) using `calculate({ leftOperand: 2, operator: 'add', rightOperand: 3 })` so `renderApiReference.ts` remains pure and schema-driven while the published example cannot drift from `calculatorDomain.ts`.
  - Add an assertion in [check-api-docs.mjs](../../scripts/check-api-docs.mjs) verifying the rendered HTML contains the exact `calculate(...)` expression (`2 + 3 = 5`) for the illustrative request.

---

## Risk 3 [MEDIUM]: `calculatorScenario` fixture eagerly allocates a Chromium `page` for pure REST BDD scenarios, hurting isolation/speed and emitting blank screenshots

- **Risk Description/Explanation:**
  In [calculatorFixtures.ts](../../tests/calculatorFixtures.ts), the single `calculatorScenario` Playwright fixture declares `{ page, request }` in its dependency signature. Because Playwright resolves all declared fixture dependencies before invoking the fixture body, every generated BDD test that uses `calculatorScenario` -- including pure REST API scenarios in [calculator-api.feature](../../features/calculator-api.feature) -- spins up a Chromium browser context and blank `Page`. Combined with `screenshot: 'on'` in [playwright.config.ts](../../playwright.config.ts), every REST BDD scenario also captures and stores a blank `about:blank` PNG screenshot.

- **Evidence Outline:**
  - [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (lines 15-28):
    ```ts
    // tests/calculatorFixtures.ts (lines 15-22)
    export const test = bddTest.extend<CalculatorFixtures>({
      calculatorScenario: async ({ page, request }, use, testInfo) => {
        const scenario = createCalculatorScenario({
          description: testInfo.titlePath.join(' ... '),
          apiClient: new PlaywrightApiClient(request),
          page,
        });
    ```
  - Generated spec `features/.features-gen/features/calculator-api.feature.spec.js` (lines 8, 17): both REST API scenarios request `{ When, Then, calculatorScenario }`.
  - [playwright.config.ts](../../playwright.config.ts) (lines 36, 68-74): `screenshot: 'on'` applies to the entire `bdd` project.
  - Observed empirically during `npm run verify`:
    - `Add two numbers through the REST API` took `1.7s` (cold Chromium startup) compared with `22ms` for the equivalent REST test in [api.spec.ts](../../tests/api.spec.ts) (line 28).
    - Playwright wrote two identical 4,254-byte blank screenshots:
      `test-results/features-calculator-api.fe-f9742-umbers-through-the-REST-API-bdd/test-finished-1.png`
      `test-results/features-calculator-api.fe-57907-y-zero-through-the-REST-API-bdd/test-finished-1.png`
  - Contradicts [README.md](../../README.md) (lines 222-226), which describes screenshots as evidence for "browser-backed tests" showing "what the Screenplay actor saw".

- **Impact Analysis:**
  - Violates Interface Segregation (ISP) at the fixture composition layer: API scenarios pay browser-launch latency and memory overhead for an ability (`BrowseTheWeb`) they are forbidden from requesting.
  - Pollutes Playwright HTML reports and CI failure artefacts with meaningless blank white screenshots on REST scenarios, confusing learners inspecting the test evidence.
  - Undermines the test-pyramid message that API BDD scenarios avoid browser cost.

- **Refactor Recommendation and Strategy:**
  - Split scenario fixtures by profile in [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) -- `calculatorRestScenario` depending only on `{ request }` and `calculatorBrowserScenario` depending only on `{ page }` (or pass a lazy browser factory only from the browser When step) -- while keeping both backed by [screenplayProviderGateway.ts](../../tests/screenplay/screenplayProviderGateway.ts) and preserving the single-profile-per-scenario guarantee.
  - Update [calculatorSteps.ts](../../tests/calculatorSteps.ts) (lines 35, 80) and [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs) (lines 35-39, 98-102) so REST steps no longer trigger Playwright's `page` fixture.

---

## Risk 4 [MEDIUM]: Post-Phase-2 documentation, walkthrough, layout, and release-history drift contradicts the live tree and `docs/backlog.md` v22

- **Risk Description/Explanation:**
  Several primary documentation artefacts were not updated after `CAL-17..25` and `PR #45`, leaving stale pre-Phase-2 Screenplay APIs in the main pedagogical walkthrough, stale backlog version/commit metadata, incomplete layout maps, and an unclosed `CHANGELOG.md` `[Unreleased]` section that omits `CAL-21` altogether.

- **Evidence Outline:**
  - **Pre-CAL-23 APIs taught in primary guide:** [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) (lines 48, 52, 74, 80-89, 138, 172, 196, 205, 226) still documents removed functions and classes (`actorWhoCanUseTheBrowser(actorName, page)`, `MakeRequests.using(...)`, `ManageData.usingAnEmptyStore()`, `Send.a(...)`, `Ensure.that(...)`) that were replaced in CAL-23 by `calculatorScenario.actor(...)`, `requestAbilityProvider`, `memoryAbilityProvider`, `send(...)`, and `ensure(...)` ([calculatorSteps.ts](../../tests/calculatorSteps.ts) lines 18-23, 41, 86; [calculatorTasks.ts](../../tests/calculatorTasks.ts) lines 15-35). Similarly, [SCREENPLAY.md](../../SCREENPLAY.md) (line 35) still shows `-> Ensure.that(...)` in its architecture diagram despite using `ensure(...)` at line 93.
  - **Backlog version/commit header contradiction:** [backlog.md](../../docs/backlog.md) (line 10) is **Version 22** (2026-12-13, recording `CAL-C1` in commit `b73ac92` / PR #45), yet lines 75-76 still state `**Last Updated:** 2026-08-19` and `**Based on:** main at d043a35730` (six commits behind `main` at `ddee056`). Meanwhile [README.md](../../README.md) (line 13) still states `"Calculator is closed. Backlog v21 and the terminal handover agree."`
  - **Incomplete layout and test descriptions:** [README.md](../../README.md) (lines 75-102) omits `src/apidocs/`, `src/parsePort.ts`, `tests/parsePort.spec.ts`, `tests/serverLifecycle.spec.ts`, and `scripts/`, and line 96 describes `tests/uiController.spec.ts` only as `(network-failure error state)` despite CAL-17 adding four input-validation tests ([uiController.spec.ts](../../tests/uiController.spec.ts) lines 32-64). [project-structure-and-test-architecture.md](../../docs/project-structure-and-test-architecture.md) (lines 25-31, 49-56, 120-128) carries the same omissions.
  - **Accumulated `[Unreleased]` and missing `CAL-21` in changelog:** [CHANGELOG.md](../../CHANGELOG.md) (lines 20-93) leaves ten shipped items (`CAL-16..20` and `CAL-22..25`) under `## [Unreleased]` despite the project closing on 2026-08-19, and never records `CAL-21` (the static API reference and GitHub Pages workflow merged 2026-08-04 in PRs #30-#31) or `LIFECYCLE-P7-B3` (PR #43).
  - **Contradiction with `docs/backlog.md`:** [backlog.md](../../docs/backlog.md) (line 244) marked CAL-25's documentation alignment criterion complete across README, `SCREENPLAY.md`, architecture docs, and `CHANGELOG.md`.

- **Impact Analysis:**
  - Mid-level engineers following [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) cannot find `actorWhoCanUseTheBrowser`, `MakeRequests`, `ManageData`, `Send.a`, or `Ensure.that` in the codebase, creating immediate pedagogical confusion.
  - Hiring managers or portfolio auditors cross-checking `README.md`, `CHANGELOG.md`, and `docs/backlog.md` see conflicting version numbers (`v21` vs `v22`, `0.2.0` vs `[Unreleased]`) and missing files.

- **Refactor Recommendation and Strategy:**
  - Update [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) and [SCREENPLAY.md](../../SCREENPLAY.md) (line 35) to reflect the CAL-23 Calculator-owned seam and `calculatorScenario` gateway.
  - Refresh [README.md](../../README.md) (line 13 and lines 75-102) and [project-structure-and-test-architecture.md](../../docs/project-structure-and-test-architecture.md) so every file in `src/`, `tests/`, and `scripts/` and CAL-17's validation coverage are accurately listed.
  - Synchronise [backlog.md](../../docs/backlog.md) (lines 75-76) to `2026-12-13` and `ddee056`, and with owner approval either cut a closing `0.3.0` release entry in [CHANGELOG.md](../../CHANGELOG.md) (adding the omitted `CAL-21` entry) or explicitly document why `0.2.0` remains the final tagged version.

---

## Risk 5 [LOW]: Multi-submission UI state-transition race in `uiController.ts` and `TheDisplayedCalculation.message()`

- **Risk Description/Explanation:**
  The browser output element `<output id="calculation-result">` starts with no `data-state` attribute in [index.html](../../public/index.html) (line 45). After the first calculation completes, `uiController.ts` sets `data-state="success"` or `data-state="error"`. When a subsequent calculation is submitted on the same page, `submitCalculation()` does not reset `data-state` to `pending` (or `idle`) before awaiting `fetch(...)`, nor does it prevent overlapping in-flight requests from resolving out of order.

- **Evidence Outline:**
  - [index.html](../../public/index.html) (lines 45-47): `<output id="calculation-result" class="calculation-result" aria-live="polite">` has no initial `data-state="idle"` (even though [uiController.ts](../../src/uiController.ts) line 33 sets `data-state = 'idle'` on `reset` and line 47 comments `never stay stuck at 'idle'`).
  - [uiController.ts](../../src/uiController.ts) (lines 38-71): `submitCalculation()` calls `await fetch('/api/calculations', ...)` directly without changing `resultOutput.dataset.state`.
  - [calculatorQuestions.ts](../../tests/calculatorQuestions.ts) (lines 38-56): `TheDisplayedCalculation.message()` waits on `#calculation-result[data-state="success"], #calculation-result[data-state="error"]` and immediately reads `textContent()`.

- **Impact Analysis:**
  - Currently masked because each browser test in [calculator-ui.feature](../../features/calculator-ui.feature) and [uiController.spec.ts](../../tests/uiController.spec.ts) loads a fresh page and submits only once.
  - Any future multi-step UI scenario (e.g. calculate valid expression, then divide by zero on the same page) will satisfy `settled.waitFor({ state: 'attached' })` immediately against the *first* submission's `data-state` and read stale text before the second `fetch()` completes.

- **Refactor Recommendation and Strategy:**
  - Add `data-state="idle"` to `<output id="calculation-result">` in [index.html](../../public/index.html) (line 45).
  - Set `resultOutput.dataset.state = 'pending'` (and `aria-busy="true"`, cleared on settle) at the start of `submitCalculation()` in [uiController.ts](../../src/uiController.ts) before `await fetch(...)`, optionally tracking a monotonic request sequence ID so stale responses cannot overwrite newer ones.
  - Add a two-submission browser test with a delayed route response in [uiController.spec.ts](../../tests/uiController.spec.ts) proving `TheDisplayedCalculation` (or `data-state` locator) waits for the second outcome.

---

## Risk 6 [LOW]: Unhardened HTTP server edges (unhandled `routeRequest` rejection, `process.cwd()` asset paths, incomplete OpenAPI health/contract schemas)

- **Risk Description/Explanation:**
  [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) omits a top-level rejection handler around `void routeRequest(request, response)`, resolves static files relative to `process.cwd()` rather than module location, aborts oversized streaming reads without closing/draining the connection cleanly, and returns `404` for unsupported HTTP methods on existing paths. Alongside this, [openApiDocument.ts](../../src/openApiDocument.ts) omits response schemas for `/health` and `/openapi.json` and omits `additionalProperties: false` on `CalculationRequest`.

- **Evidence Outline:**
  - [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (lines 37-39, 75-78):
    ```ts
    // src/calculatorHttpServer.ts (lines 37-39, 75-78)
    const server = createServer((request, response) => {
      void routeRequest(request, response);
    });
    // ...
    const path = request.url
      ? new URL(request.url, 'http://calculator.local').pathname
      : '/';
    ```
    If `new URL(...)` throws a `TypeError` on a malformed request target (e.g. `//[::1`), the rejected promise is unhandled (terminating Node 20+ by default) and no HTTP response is written.
  - [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (lines 231-250): `assetFor()` uses `join(process.cwd(), 'dist', 'uiController.js')` and `join(process.cwd(), 'public', ...)` -- starting `node dist/startServer.js` from another working directory returns `404` for `/`, `/styles.css`, and `/uiController.js`.
  - [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (lines 196-215): `readJsonBody()` throws `RequestBodyTooLargeError` mid-stream without setting `connection: 'close'` or destroying the unread body stream cleanly.
  - [openApiDocument.ts](../../src/openApiDocument.ts) (lines 21-30, 98-107, 111-119): `/health` and `/openapi.json` omit `content: { 'application/json': { schema: ... } }`; `CalculationRequest` omits `additionalProperties: false`.
  - [startServer.ts](../../src/startServer.ts) (lines 12-17): no `SIGINT`/`SIGTERM` handler calling `calculatorServer.close()`.

- **Impact Analysis:**
  - Low operational impact because the server binds to `127.0.0.1` as a local teaching SUT, not a public service.
  - As a REST/SOLID portfolio example, an unhandled async rejection in the HTTP request callback and CWD-coupled asset paths are straightforward engineering edges worth tightening if maintenance is opened.

- **Refactor Recommendation and Strategy:**
  - Attach `.catch(...)` to `routeRequest(request, response)` returning `500` when `!response.headersSent`, and guard `new URL(...)` with a `400 Bad Request` response on `TypeError`.
  - Resolve `public/` and `dist/` relative to `fileURLToPath(new URL('..', import.meta.url))` in `assetFor()`.
  - Document the `/health` `{ status: 'ok' }` JSON schema in [openApiDocument.ts](../../src/openApiDocument.ts).

---

## Risk 7 [LOW]: Verification contract scripts lack negative-control tests (`CAL-C1`) and rely on fragile substring/regex matching

- **Risk Description/Explanation:**
  `npm run verify` relies on three custom Node `.mjs` guard scripts to protect the pinned provider, the Screenplay import/gateway boundary, and the static API reference. None of the three scripts is exercised by any negative-control test (confirming they actually fail on mutated/missing inputs -- already flagged as unauthorised candidate `CAL-C1` in [backlog.md](../../docs/backlog.md) lines 660-671), and their string/regex checks have structural blind spots.

- **Evidence Outline:**
  - [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs) (lines 15-20, 31-74): scans only `tests/` (never `src/`), and uses substring checks such as `!steps.includes('new Actor(')`, `!gateway.includes('process.env')`, and `!restProof.includes('BrowseTheWeb')` which can be tripped by comments or bypassed by aliases/re-exports.
  - [check-screenplay-provider.mjs](../../scripts/check-screenplay-provider.mjs) (lines 29-52): validates `package.json`, `package-lock.json`, workflows, ADRs, and README, but never checks that `node_modules/hand-baked-screenplay-pattern/package.json` actually resolves to `0.3.0` on disk.
  - [check-api-docs.mjs](../../scripts/check-api-docs.mjs) (lines 40-64): checks only substring presence (`html.includes(path)`, `html.includes(propName)`) -- it passed while the rendered example returned `"2 add 3"` (R-02), and does not validate that every `$ref` target resolves to a rendered schema anchor.
  - [backlog.md](../../docs/backlog.md) (lines 660-671): independently records `CAL-C1` (LOW candidate, not authorised) from the 2026-12-12 portfolio verdict-script survey.
  - [tsconfig.json](../../tsconfig.json) (line 18): `scripts/*.mjs` is outside TypeScript's `include` set, so syntax/API issues in guard scripts are caught only at runtime.

- **Impact Analysis:**
  - A refactor that silently weakens or breaks a guard (for example changing a filename checked by `.includes(...)` or emptying `filesBelow`) could keep passing `npm run verify` with false green confidence.

- **Refactor Recommendation and Strategy:**
  - If the owner promotes `CAL-C1`, refactor each script to export a pure check function accepting a target root or in-memory fixtures, and add one fast negative-control test per script asserting non-zero failure on missing/drifted inputs (e.g. broken provider integrity, stray `hand-baked-screenplay-pattern` import in `calculatorTasks.ts`, or external `https://` URL / mismatched example in generated HTML).

---

## Risk 8 [LOW]: CI supply-chain pinning and unguarded Playwright image-to-lockfile version coupling

- **Risk Description/Explanation:**
  The CI workflow pins its container to a mutable image tag (`mcr.microsoft.com/playwright:v1.61.1-noble`) without a `@sha256:` digest, pins GitHub Actions to mutable major tags (`@v7`, `@v5`), has no automated guard keeping the `ci.yml` Playwright image tag aligned with `package-lock.json`'s `@playwright/test` version, and omits `timeout-minutes` on the Pages workflow jobs.

- **Evidence Outline:**
  - [ci.yml](../../.github/workflows/ci.yml) (lines 36, 43, 49, 63):
    - Line 36: `image: mcr.microsoft.com/playwright:v1.61.1-noble` (mutable tag, no `@sha256:` digest).
    - Lines 43, 49, 63: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7` (major tags, not full commit SHAs).
  - [pages.yml](../../.github/workflows/pages.yml) (lines 27-80): `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5` (major tags), and neither `build` nor `deploy` defines `timeout-minutes` (whereas [ci.yml](../../.github/workflows/ci.yml) line 31 sets `timeout-minutes: 15`).
  - [package.json](../../package.json) (lines 30-33) vs [package-lock.json](../../package-lock.json) (lines 158, 184, 379, 519): `@playwright/test` is `^1.53.0` locked at `1.61.1` (latest `1.66.0`), `@types/node` locked `22.20.1` (latest `26.6.12`), `playwright-bdd` locked `9.2.0` (latest `9.2.1`), `typescript` locked `5.9.3` (latest `7.0.2`). No script verifies `ci.yml`'s `v1.61.1-noble` matches `package-lock.json`'s `1.61.1`.
  - Security baseline verified: `npm audit --audit-level=low` returned **0 vulnerabilities**; secret scan returned **0 hits**; `ci.yml` uses `contents: read` and `persist-credentials: false`; `pages.yml` scopes `pages: write`/`id-token: write` to the `deploy` job only.

- **Impact Analysis:**
  - A routine Dependabot or developer bump of `@playwright/test` in `package-lock.json` without manually editing `ci.yml` line 36 will immediately fail CI with a Playwright browser-binary mismatch.
  - Mutable container and action tags leave a small supply-chain surface compared with digest-pinned sibling portfolio projects.

- **Refactor Recommendation and Strategy:**
  - Add a digest pin (`@sha256:...`) to the Playwright container image in [ci.yml](../../.github/workflows/ci.yml) and add `timeout-minutes: 15` to [pages.yml](../../.github/workflows/pages.yml).
  - Add a lightweight check ensuring the Playwright version in [ci.yml](../../.github/workflows/ci.yml) equals `package-lock.json`'s `packages['node_modules/@playwright/test'].version`.
  - Optionally pin GitHub Actions to full 40-character commit SHAs with trailing version comments (recorded as owner question Q3).

---

## Risk 9 [INFO]: Subtle lifecycle divergence between the two provider adapters on zero-actor scenarios and generic `ensure()` activity descriptions

- **Risk Description/Explanation:**
  Three minor diagnostic/edge-case roughness points exist in the Screenplay harness with zero current failure impact:
  1. `HandBakedScenarioAdapter.start()` throws if called before `actor(...)` and `finish()` silently no-ops when `!this.stage`, whereas `PromiseNativeScenario.start()` succeeds without an actor and `finish()` emits `scene:starts` + `scene:finishes` even if no actor was ever requested.
  2. `outcomeFrom(testInfo)` in [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) creates a new `Error(testInfo.error?.message ?? ...)` that drops the original error stack trace and classifies `skipped`/`interrupted` Playwright outcomes as `'failure'`.
  3. `ensure(actual, expectation)` in [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) formats the activity description as `#actor ensures that the value does ${expectation.description}` without naming `actual.description`, so multiple `ensure(...)` assertions in a single `Then` step (such as API result vs recalled result) produce identical activity descriptions in lifecycle traces.

- **Evidence Outline:**
  - [handBakedScreenplayProvider.ts](../../tests/screenplay/handBakedScreenplayProvider.ts) (lines 115-138) vs [promiseNativeScreenplayProvider.ts](../../tests/screenplay/promiseNativeScreenplayProvider.ts) (lines 141-176).
  - [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (lines 18, 31-41).
  - [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) (lines 157-172) and [calculatorSteps.ts](../../tests/calculatorSteps.ts) (lines 55-62, 100-106).
  - Note: [providerContractProfile.ts](../../tests/screenplay/providerContractProfile.ts) (lines 104-105) intentionally pins `"#actor ensures that the value does include 'provider comparison sentinel'"` under ADR 0003, so changing `ensure()` wording requires a deliberate metadata update.

- **Impact Analysis:**
  - None on the current 51 passing checks; becomes relevant only if a future scenario fails before requesting an actor or if reporters display per-activity failure timelines.

- **Refactor Recommendation and Strategy:**
  - Keep as informational unless Phase 2 maintenance is reopened; if touched, align zero-actor `start()`/`finish()` semantics between the two adapters, preserve `testInfo.error?.stack` when constructing failure outcomes in `calculatorFixtures.ts`, and consider including question descriptions in `ensure()` (with an intentional update to `providerContractProfile.ts`).

---

[<- Previous: Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_calculator-screenplay-bdd.md)
