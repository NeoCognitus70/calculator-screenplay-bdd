# Project Review: calculator-screenplay-bdd

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Cross-Cutting Analysis ->](../04_CROSS_PROJECT_ANALYSIS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Single-repository review of `calculator-screenplay-bdd` (`main` at `ddee056`)

---

## Project Summary Assessment

- **Architecture and Screenplay provider boundary:** The repository cleanly separates a dependency-free TypeScript SUT ([calculatorDomain.ts](../../../src/calculatorDomain.ts), [calculatorHttpServer.ts](../../../src/calculatorHttpServer.ts), [uiController.ts](../../../src/uiController.ts), [openApiDocument.ts](../../../src/openApiDocument.ts)) from a layered Playwright + `playwright-bdd` + Screenplay test harness. Since `CAL-22..25`, all domain Tasks, Questions, interactions, and step definitions depend exclusively on Calculator-owned structural contracts ([calculatorScreenplay.ts](../../../tests/screenplay/calculatorScreenplay.ts)) composed through one static gateway ([screenplayProviderGateway.ts](../../../tests/screenplay/screenplayProviderGateway.ts)), confining `hand-baked-screenplay-pattern` v0.3.0 imports to [handBakedScreenplayProvider.ts](../../../tests/screenplay/handBakedScreenplayProvider.ts) and [calculatorProviderConformance.spec.ts](../../../tests/calculatorProviderConformance.spec.ts).
- **Code quality, typing, and static guards:** Strict TypeScript settings ([tsconfig.json](../../../tsconfig.json) lines 7-13) and clean file separation keep code readable and easy to navigate. Three bespoke Node guard scripts (`check-screenplay-provider`, `check-screenplay-boundary`, `check-api-docs`) automate drift checks inside `npm run verify`, though none currently has negative-control tests (`CAL-C1`, R-07) and [check-api-docs.mjs](../../../scripts/check-api-docs.mjs) failed to detect the wrong `"2 add 3"` example in [renderApiReference.ts](../../../src/apidocs/renderApiReference.ts) (line 176, R-02).
- **Test coverage and test-pyramid execution:** `npm run verify` executes 51 checks in ~43s across three non-overlapping Playwright projects: `provider-contract` (8 exported v0.3.0 conformance cases across 2 adapters + 1 dual-provider REST contract test), `unit-and-api` (12 REST integration tests, 6 pure domain tests, 13 `parsePort` table tests, 2 server lifecycle tests, 5 browser-backed `uiController` tests), and `bdd` (2 REST + 2 browser Gherkin scenarios). Key coverage gaps are floating-point overflow (R-01), multi-submission UI state transitions (R-05), malformed URL handling (R-06), and guard-script negative controls (R-07).
- **Runtime lifecycle, isolation, waits, and suite stability:** [playwright.config.ts](../../../playwright.config.ts) sets `fullyParallel: false` with `--workers=1` and a single shared `webServer` (`reuseExistingServer: !process.env.CI`), which is honest and deterministic for a stateless local server. [TheDisplayedCalculation.message()](../../../tests/calculatorQuestions.ts) (lines 39-56) properly waits on settled `data-state` (`success`/`error`) rather than racing `textContent()`, though [uiController.ts](../../../src/uiController.ts) (lines 38-71) never resets `data-state` before a second submission (R-05). Conversely, [calculatorFixtures.ts](../../../tests/calculatorFixtures.ts) (line 16) eagerly requests `page` for every BDD scenario, causing pure REST scenarios to launch Chromium and emit blank screenshots (R-03).
- **Data setup, API contracts, and auth/token assumptions:** The SUT is completely stateless with no database, authentication, or secrets; every test submits deterministic numeric operands. `POST /api/calculations` enforces `application/json` (`415`), a 10 KiB streaming body limit (`413`), JSON syntax/contract validation (`400`), and division-by-zero rejection (`422`), with single-sourced version and operator-enum drift tests in [api.spec.ts](../../../tests/api.spec.ts) (lines 152-201). However, arithmetic overflow escapes validation and returns HTTP `200` with `"result": null` (R-01), and [openApiDocument.ts](../../../src/openApiDocument.ts) leaves `/health` and `/openapi.json` response bodies untyped (R-06).
- **CI, GitHub Pages, dependencies, security, and licensing:** [ci.yml](../../../.github/workflows/ci.yml) runs `npm run verify` inside `mcr.microsoft.com/playwright:v1.61.1-noble` (Node 20, read-only `contents: read`, `persist-credentials: false`, failure-only 7-day Playwright uploads, 15-minute timeout), and [pages.yml](../../../.github/workflows/pages.yml) deploys the static API reference only on `push` to `main`/`workflow_dispatch` with deploy-only Pages permissions. `npm audit --audit-level=low` reports 0 vulnerabilities across 44 locked packages (36 MIT, 7 Apache-2.0, 1 BSD-3-Clause), zero secrets exist in the tree, and Apache-2.0 licensing with explicit provider boundaries is clean; only container/action SHA pinning, lockfile-to-image version guard, and a `pages.yml` timeout remain as LOW hardening items (R-08).
- **Documentation alignment, deferred scope, and portfolio credibility:** The repository excels in ADR discipline (`0001` superseded by `0002`, `0003` bounding the portability proof) and honest closure governance (`docs/backlog.md` v22, `docs/implementation-plans/2026-12-10_lifecycle-p7-b3-workflow.md`). However, [screenplay-flow-through-the-sut.md](../../../docs/screenplay-flow-through-the-sut.md) still teaches removed pre-CAL-23 APIs, [README.md](../../../README.md) cites Backlog v21 and omits several files, [backlog.md](../../../docs/backlog.md) headers lag behind v22 (`2026-08-19` / `d043a35730`), and [CHANGELOG.md](../../../CHANGELOG.md) leaves CAL-16..25 under `[Unreleased]` while omitting CAL-21 (R-04).

---

## Deferred, Quarantined, and Unpromoted Scope Check

Every deferred or unpromoted boundary recorded in [backlog.md](../../../docs/backlog.md) and ADRs was verified against the live codebase:

- **No quarantined or skipped tests:** Zero `.skip`, `.fixme`, `@wip`, or `@ignore` markers exist in `features/` or `tests/`; all 51 checks run and pass in `npm run verify`.
- **Provider-switching Phases 3-5 (explicitly unpromoted per [backlog.md](../../../docs/backlog.md) lines 56-57, 636-638 and [ADR 0003](../../../docs/adr/0003-bound-provider-portability-proof.md) lines 42-52):** Confirmed untouched -- no environment-variable provider toggle, no runtime registry, no Serenity/JS/Cypress/Cucumber runtime dependency, and the alternate Promise-native provider never enters browser/BDD execution (enforced by [check-screenplay-boundary.mjs](../../../scripts/check-screenplay-boundary.mjs)).
- **Unauthorised candidate `CAL-C1` ([backlog.md](../../../docs/backlog.md) lines 660-671):** Confirmed accurately characterised -- `tests/` never references `scripts/`, so none of the three contract scripts has negative-control coverage (corroborated in R-07).
- **Accepted `uiController.ts` local operator list (CAL-17, [backlog.md](../../../docs/backlog.md) lines 378-382):** Confirmed accurately implemented -- [uiController.ts](../../../src/uiController.ts) (line 22) binds `uiOperators` to `readonly CalculatorOperator[]` via `satisfies` so compile-time drift fails without breaking standalone browser ES-module loading.
- **Accepted 400-vs-422 BDD boundary (CAL-02, [calculator-api.feature](../../../features/calculator-api.feature) lines 8-15):** Confirmed accurately documented -- Gherkin covers domain `422` rejections while [api.spec.ts](../../../tests/api.spec.ts) covers protocol/contract `400`, `413`, `415`, and `404` paths.

---

## Strengths and Weaknesses Snapshot

**Strengths:**
- Clean, standalone `npm ci && npm run verify` workflow with immutable provider v0.3.0 pinning and SHA-256/SHA-512 verification.
- Genuine, disciplined dual-provider Screenplay contract proof that stays small, honest, and metadata-bounded.
- Strong unit/API/lifecycle base (38 `unit-and-api` + 9 `provider-contract` vs 4 BDD scenarios) proving test-pyramid discipline.
- Zero audit vulnerabilities, zero committed secrets, clean Apache-2.0 licence boundary, and thoughtful XSS/path-traversal/body-cap defences.

**Weaknesses:**
- Arithmetic overflow violates the HTTP `200` / OpenAPI numeric contract by emitting `"result": null` (R-01).
- Published static API reference displays `"expression": "2 add 3"` instead of `"2 + 3 = 5"` (R-02).
- REST BDD scenarios eagerly spin up Chromium and emit blank screenshots via `calculatorFixtures.ts` (R-03).
- Core pedagogical walkthrough (`docs/screenplay-flow-through-the-sut.md`), `README.md` layout/version reference, `backlog.md` metadata headers, and `CHANGELOG.md` have drifted behind the codebase (R-04).

---

[<- Previous: Risks and Issues](../02_RISKS_AND_ISSUES.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Cross-Cutting Analysis ->](../04_CROSS_PROJECT_ANALYSIS.md)
