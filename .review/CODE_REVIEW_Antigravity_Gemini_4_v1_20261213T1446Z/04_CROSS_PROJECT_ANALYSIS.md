# Cross-Cutting Analysis

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Within-repository cross-cutting analysis (SUT vs test suite vs Screenplay gateway vs scripts vs CI/Pages vs docs)

---

## Tool-Agnostic Tests

- **Domain and Gherkin portability:** [calculatorDomain.ts](../../src/calculatorDomain.ts) and [parsePort.ts](../../src/parsePort.ts) are pure TypeScript modules tested without HTTP or browser dependencies, and both Gherkin files ([calculator-api.feature](../../features/calculator-api.feature), [calculator-ui.feature](../../features/calculator-ui.feature)) contain zero Playwright, HTTP, or CSS selector terms.
- **Screenplay provider independence (bounded):** [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) decouples domain Tasks ([calculatorTasks.ts](../../tests/calculatorTasks.ts)), Questions ([calculatorQuestions.ts](../../tests/calculatorQuestions.ts)), and steps ([calculatorSteps.ts](../../tests/calculatorSteps.ts)) from `hand-baked-screenplay-pattern`, verified by running the REST slice on both [handBakedScreenplayProvider.ts](../../tests/screenplay/handBakedScreenplayProvider.ts) and [promiseNativeScreenplayProvider.ts](../../tests/screenplay/promiseNativeScreenplayProvider.ts).
- **Playwright runner coupling:** Even pure unit tests ([domain.spec.ts](../../tests/domain.spec.ts), [parsePort.spec.ts](../../tests/parsePort.spec.ts), [serverLifecycle.spec.ts](../../tests/serverLifecycle.spec.ts)) run under `@playwright/test` and trigger Playwright's shared `webServer` startup ([playwright.config.ts](../../playwright.config.ts) lines 39-48) -- an intentional single-toolchain teaching trade-off, though it adds server boot latency to pure unit runs.
- **Browser mechanics properly isolated:** Playwright `Page` and `APIRequestContext` calls are confined to [calculatorInteractions.ts](../../tests/calculatorInteractions.ts), [calculatorQuestions.ts](../../tests/calculatorQuestions.ts), [screenplayApiClient.ts](../../tests/screenplayApiClient.ts), [screenplayBrowseTheWeb.ts](../../tests/screenplayBrowseTheWeb.ts), and [uiController.spec.ts](../../tests/uiController.spec.ts) -- except for the eager `page` fixture leak into REST BDD scenarios in [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (line 16, R-03).

---

## Code-Agnostic Tests

- **N/A - Single-language TypeScript repository:** Both the SUT and test suite are written in TypeScript on Node.js (`>=20`); cross-language parity (as in multi-stack portfolio repos) is not a goal of `calculator-screenplay-bdd`.
- **Contract-level black-box alignment:** The REST integration suite ([api.spec.ts](../../tests/api.spec.ts)) and Gherkin feature files exercise the HTTP and browser surfaces purely through public JSON/DOM contracts, so a server rewritten in another language honouring [openApiDocument.ts](../../src/openApiDocument.ts) and [index.html](../../public/index.html) could pass the HTTP and UI suites without modification.

---

## Single Source of Truth

- **Strong mechanical single-sourcing in three areas:**
  - Port parsing is single-sourced in [parsePort.ts](../../src/parsePort.ts) and shared by [environment.ts](../../src/environment.ts) (line 23) and [playwright.config.ts](../../playwright.config.ts) (line 15).
  - Release version parity across `package.json`, `package-lock.json` (both root fields), and `/openapi.json` (`info.version`) is asserted by [api.spec.ts](../../tests/api.spec.ts) (lines 181-201).
  - Operator-enum parity between `calculatorOperators` and `/openapi.json` is asserted by [api.spec.ts](../../tests/api.spec.ts) (lines 152-179), and `uiOperators` in [uiController.ts](../../src/uiController.ts) (line 22) is compile-time checked via `satisfies`.
  - Bounded provider-proof scope lives in [providerContractProfile.ts](../../tests/screenplay/providerContractProfile.ts) and is asserted directly in [calculatorProviderContract.spec.ts](../../tests/calculatorProviderContract.spec.ts) (lines 23-40).
- **Single-source breaks identified by this review:**
  - [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (line 176) hand-writes the illustrative response instead of calling `calculate(...)`, producing the wrong `"2 add 3"` expression (R-02).
  - [ci.yml](../../.github/workflows/ci.yml) (line 36) duplicates the Playwright version (`v1.61.1-noble`) without checking it against `package-lock.json` (R-08).
  - `docs/backlog.md`, `README.md`, `docs/screenplay-flow-through-the-sut.md`, and `CHANGELOG.md` duplicate file inventories, version numbers, and Screenplay API signatures that have drifted (R-04).

---

## API Contract Compliance

- **Well-aligned error taxonomy on core paths:** `POST /api/calculations` consistently returns the `ApiErrorResponse` shape (`{ error, details }`) across `400` (malformed JSON / schema validation), `413` (>10 KiB body cap), `415` (missing/non-JSON `Content-Type`), `422` (division by zero), and `404` (unknown route), all documented in [openApiDocument.ts](../../src/openApiDocument.ts) (lines 44-95) and verified in [api.spec.ts](../../tests/api.spec.ts).
- **Numeric contract violation on overflow (R-01):** [calculatorDomain.ts](../../src/calculatorDomain.ts) (lines 66-71) emits `Infinity` on floating-point overflow, which serialises to `{"result":null,...}` under HTTP `200`, breaching `CalculationSuccessResponse.result: { type: 'number' }`.
- **Untyped auxiliary endpoints and loose request schema (R-06):** `/health` and `/openapi.json` omit `content` response schemas in [openApiDocument.ts](../../src/openApiDocument.ts) (lines 21-30, 98-107), `CalculationRequest` omits `additionalProperties: false`, and wrong-method calls (e.g. `GET /api/calculations`) return `404` rather than `405`.
- **Published API reference example mismatch (R-02):** The static HTML reference published to GitHub Pages shows `"expression": "2 add 3"` instead of `"2 + 3 = 5"`.

---

## Screenplay Parity

- **Faithful dual-adapter conformance on the covered surface:** Both [handBakedScreenplayProvider.ts](../../tests/screenplay/handBakedScreenplayProvider.ts) and [promiseNativeScreenplayProvider.ts](../../tests/screenplay/promiseNativeScreenplayProvider.ts) pass all four exported v0.3.0 conformance cases (ability/memory isolation, sync/async Questions, ordered execution + exactly-once lifecycle, stop-on-failure + original error preservation) and produce identical normalised lifecycle events on the bounded REST contract profile ([calculatorProviderContract.spec.ts](../../tests/calculatorProviderContract.spec.ts) line 72).
- **Clear profile-mixing protection:** Both adapters reject switching from `rest` to `browser` (or vice versa) within a single scenario ([handBakedScreenplayProvider.ts](../../tests/screenplay/handBakedScreenplayProvider.ts) lines 90-95; [promiseNativeScreenplayProvider.ts](../../tests/screenplay/promiseNativeScreenplayProvider.ts) lines 124-129).
- **Subtle edge divergence on zero-actor scenarios (R-09):** `HandBakedScenarioAdapter.start()` throws before `actor(...)` and `finish()` no-ops when `!this.stage`, whereas `PromiseNativeScenario` allows `start()`/`finish()` with zero actors and records scene events.
- **Boundary enforcement:** [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs) verifies that `hand-baked-screenplay-pattern` is imported only by `handBakedScreenplayProvider.ts` and `calculatorProviderConformance.spec.ts`, and that the alternate provider cannot enter the default BDD gateway.

---

## Batch File Design

- **N/A - No Windows `.bat`/`.ps1` batch scripts exist in this repository:** All automation entry points are cross-platform npm scripts in [package.json](../../package.json) (lines 11-25) invoking Node `.mjs` helpers in `scripts/`.
- **Minor script ergonomics note:** Every TypeScript and Playwright npm script in [package.json](../../package.json) (lines 14-21) passes `node --max-old-space-size=4096 ./node_modules/...`, which is portable across Windows and Linux containers and avoids npm binary shim overhead, though 4 GiB heap allocation is larger than necessary for a 10-file project (harmless, likely a workspace standard).

---

## Documentation Alignment

- **Strong ADR and closure governance:** [docs/adr/README.md](../../docs/adr/README.md), [ADR 0001](../../docs/adr/0001-consume-screenplay-library-via-sibling-checkout.md), [ADR 0002](../../docs/adr/0002-consume-screenplay-provider-via-pinned-release.md), [ADR 0003](../../docs/adr/0003-bound-provider-portability-proof.md), and the implementation plan ([2026-12-10_lifecycle-p7-b3-workflow.md](../../docs/implementation-plans/2026-12-10_lifecycle-p7-b3-workflow.md)) form a coherent decision trail.
- **Active drift against `docs/backlog.md` v22 (R-04):**
  - [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) still teaches pre-CAL-23 APIs (`actorWhoCanUseTheBrowser`, `MakeRequests`, `ManageData`, `Send.a`, `Ensure.that`).
  - [README.md](../../README.md) (line 13) references Backlog v21 instead of v22, and its layout tree (lines 75-102) plus [project-structure-and-test-architecture.md](../../docs/project-structure-and-test-architecture.md) (lines 25-56, 120-128) omit `src/apidocs/`, `src/parsePort.ts`, `tests/parsePort.spec.ts`, `tests/serverLifecycle.spec.ts`, and CAL-17's UI validation specs.
  - [backlog.md](../../docs/backlog.md) (lines 75-76) retains `Last Updated: 2026-08-19` and `Based on: d043a35730` despite the Version 22 update on `2026-12-13` (`ddee056`).
  - [CHANGELOG.md](../../CHANGELOG.md) (lines 20-93) keeps CAL-16..20 and CAL-22..25 under `[Unreleased]` and omits CAL-21 entirely.

---

## Logging Alignment

- **Minimal, clean console logging in SUT and scripts:** [startServer.ts](../../src/startServer.ts) (line 17) logs one startup line (`Calculator running at http://...`), and the three guard scripts emit concise `PASS`/`FAIL` diagnostic lines with explicit failure bullet lists.
- **Consistent Screenplay lifecycle events:** Both provider adapters emit the five normalised event types defined in [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) (lines 57-79: `activity:starts`, `activity:finishes`, `activity:fails`, `scene:starts`, `scene:finishes`) with original `Error` preservation.
- **Diagnostic precision gaps (R-09):** `ensure()` in [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) (line 162) omits the question's description (`#actor ensures that the value does ...`), and `outcomeFrom()` in [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (lines 34-40) discards `testInfo.error?.stack` when constructing failure errors.
- **Playwright reporting trade-off:** [playwright.config.ts](../../playwright.config.ts) (lines 31, 36-37) configures `list` + `html` (`open: 'never'`), `screenshot: 'on'`, and `trace: 'on-first-retry'`. Always-on screenshots are explicitly justified in README for browser teaching, but currently leak blank PNGs onto REST BDD scenarios (R-03).

---

## Test Coverage Metrics

- **Verified test distribution (51 total, 0 skipped, 0 failing):**
  - Pure unit tests (`unit-and-api`): 19 tests (6 in [domain.spec.ts](../../tests/domain.spec.ts) + 13 in [parsePort.spec.ts](../../tests/parsePort.spec.ts)) -- 37.3%.
  - Lifecycle & REST integration (`unit-and-api`): 14 tests (2 in [serverLifecycle.spec.ts](../../tests/serverLifecycle.spec.ts) + 12 in [api.spec.ts](../../tests/api.spec.ts)) -- 27.5%.
  - Browser controller integration (`unit-and-api`): 5 tests in [uiController.spec.ts](../../tests/uiController.spec.ts) -- 9.8%.
  - Provider portability contract (`provider-contract`): 9 checks (8 conformance in [calculatorProviderConformance.spec.ts](../../tests/calculatorProviderConformance.spec.ts) + 1 dual-provider REST proof in [calculatorProviderContract.spec.ts](../../tests/calculatorProviderContract.spec.ts)) -- 17.6%.
  - Business-readable BDD (`bdd`): 4 scenarios (2 REST + 2 browser) -- 7.8%.
- **Static & contract gates:** 3 deterministic Node scripts (`check-screenplay-provider`, `check-screenplay-boundary`, `check-api-docs`) + strict `tsc --noEmit` + `tsc -p tsconfig.build.json`.
- **Unmeasured / missing metrics:** No line/branch code-coverage collector (e.g. V8/c8) is configured (accepted as non-promoted INFO in [backlog.md](../../docs/backlog.md) line 439), and the three `scripts/*.mjs` contract guards have 0% automated negative-control test coverage (`CAL-C1`, R-07).

---

[<- Previous: Project Review](03_PROJECT_REVIEWS/PROJECT_001_calculator-screenplay-bdd.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)
