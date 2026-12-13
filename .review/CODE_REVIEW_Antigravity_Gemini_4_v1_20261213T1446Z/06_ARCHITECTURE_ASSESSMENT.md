# Architecture Assessment

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Architecture evaluation of `calculator-screenplay-bdd` (`main` at `ddee056`)

---

## Test Pyramid

- **Alignment:** Strongly aligned in shape and test-count distribution: 19 fast unit tests ([domain.spec.ts](../../tests/domain.spec.ts), [parsePort.spec.ts](../../tests/parsePort.spec.ts)), 14 service/lifecycle integration tests ([api.spec.ts](../../tests/api.spec.ts), [serverLifecycle.spec.ts](../../tests/serverLifecycle.spec.ts)), 5 browser-controller integration tests ([uiController.spec.ts](../../tests/uiController.spec.ts)), 9 provider-portability contract checks ([calculatorProviderConformance.spec.ts](../../tests/calculatorProviderConformance.spec.ts), [calculatorProviderContract.spec.ts](../../tests/calculatorProviderContract.spec.ts)), and only 4 high-level BDD scenarios ([calculator-api.feature](../../features/calculator-api.feature), [calculator-ui.feature](../../features/calculator-ui.feature)). Arithmetic edges and HTTP error codes (`400`, `404`, `413`, `415`) stay at lower layers rather than bloating Gherkin.
- **Gaps:**
  - [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (line 16) forces the two REST BDD scenarios to allocate a Chromium `page` and emit blank screenshots, eroding the execution-speed and isolation distinction between API BDD and UI BDD (R-03).
  - Running pure unit specs (`domain.spec.ts`, `parsePort.spec.ts`) inside the single Playwright config always triggers `webServer` startup ([playwright.config.ts](../../playwright.config.ts) lines 39-48) -- an intentional single-toolchain teaching trade-off, though worth recognising when scaling.
  - Guard scripts in `scripts/` have zero automated negative-control tests (`CAL-C1`, R-07).

---

## SOLID Principles

- **Single Responsibility Principle (SRP):** Well upheld across `src/` (`calculatorDomain.ts` pure rules, `calculatorContracts.ts` shared types, `calculatorHttpServer.ts` HTTP transport, `parsePort.ts` strict port parsing, `environment.ts` env mapping, `renderApiReference.ts` pure HTML rendering) and `tests/` (`calculatorTasks.ts` intent, `calculatorInteractions.ts` Playwright UI mechanics, `calculatorQuestions.ts` observations, `screenplayProviderGateway.ts` composition). Minor friction: `uiController.ts` duplicates the operator array because static serving only exposes `uiController.js`, mitigated by TypeScript `satisfies`.
- **Open/Closed Principle (OCP):** Adding a new calculator operator fails loudly at compile time (`uiOperators satisfies readonly CalculatorOperator[]`, exhaustive `switch` statements in `calculatorDomain.ts` lines 74-98) and at verify time (`api.spec.ts` lines 152-179 checking OpenAPI enum parity). Adding a new Screenplay provider requires only implementing `CalculatorScreenplayProvider` without touching domain Tasks or Questions.
- **Liskov Substitution Principle (LSP):** Strongly demonstrated on the covered REST slice: `HandBakedScreenplayProvider` and `PromiseNativeScreenplayProvider` are interchangeable through `CalculatorScreenplayProvider` and pass all 4 exported v0.3.0 conformance cases plus the shared REST contract proof ([calculatorProviderContract.spec.ts](../../tests/calculatorProviderContract.spec.ts) line 72). Minor LSP gap: `HandBakedScenarioAdapter.start()`/`finish()` and `PromiseNativeScenario.start()`/`finish()` diverge when invoked before `actor(...)` is called (R-09).
- **Interface Segregation Principle (ISP):** Good at the ability layer (`BrowseTheWeb`, `Requests`, `Memory` are separate narrow tokens; REST actors never receive `BrowseTheWeb`). Violated at the Playwright fixture layer in [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (line 16), where `calculatorScenario` forces REST scenarios to depend on Playwright's `page` fixture (R-03).
- **Dependency Inversion Principle (DIP):** Exemplified cleanly in both SUT and tests. `calculatorHttpServer.ts` depends on `calculatorDomain.ts` (never the reverse); `calculatorTasks.ts`, `calculatorQuestions.ts`, and `calculatorSteps.ts` depend on Calculator-owned abstractions in [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) rather than importing `hand-baked-screenplay-pattern` directly, enforced automatically by [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs).

---

## KISS (Keep It Simple, Stupid)

- **Alignment:** Node's built-in `node:http` server replaces Express/Fastify; [openApiDocument.ts](../../src/openApiDocument.ts) and [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) avoid Swagger/Redoc/CDN complexity; `fullyParallel: false` with `--workers=1` honestly matches the shared single server; and [promiseNativeScreenplayProvider.ts](../../tests/screenplay/promiseNativeScreenplayProvider.ts) stays a lean 262-line zero-dependency adapter.
- **Gaps:**
  - Every npm script in [package.json](../../package.json) (lines 14-21) repeats `node --max-old-space-size=4096 ./node_modules/...`, adding minor visual clutter for learners compared with standard local binaries (harmless operationally).
  - Duplicating the exact REST case metadata twice inside [providerContractProfile.ts](../../tests/screenplay/providerContractProfile.ts) (lines 35-51 vs lines 77-94) slightly increases boilerplate, though it deliberately enforces an explicit double-entry guard against accidental scope drift.

---

## YAGNI (You Aren't Gonna Need It)

- **Alignment:** Strong restraint across the entire repository. [ADR 0003](../../docs/adr/0003-bound-provider-portability-proof.md) explicitly declines runtime provider hot-switching, environment-variable provider selectors, report-byte parity, and browser alternate-provider duplication. There is no unnecessary Docker stack, database, bundler, or third-party HTTP framework.
- **Gaps:** None of substance -- the repository is a good model of scoped delivery, refusing to build Phases 3-5 without explicit owner promotion.

---

## REST + OpenAPI

- **Alignment:** Clean resource modelling (`GET /health`, `GET /openapi.json`, `POST /api/calculations`), uniform `ApiErrorResponse` JSON structure, strict `application/json` content-type validation (`415`), streaming 10 KiB body cap (`413`), malformed-JSON and schema validation (`400`), domain rule rejection (`422`), and automated OpenAPI enum and release-version drift guards ([api.spec.ts](../../tests/api.spec.ts) lines 152-201).
- **Gaps:**
  - Floating-point overflow returns HTTP `200` with `"result": null`, violating OpenAPI `CalculationSuccessResponse.result: { type: 'number' }` (R-01).
  - The published GitHub Pages API reference emits `"expression": "2 add 3"` instead of `"2 + 3 = 5"` (R-02).
  - `/health` and `/openapi.json` lack response `content` schemas in [openApiDocument.ts](../../src/openApiDocument.ts), `CalculationRequest` lacks `additionalProperties: false`, and non-POST methods on `/api/calculations` return `404` instead of `405` (R-06).

---

## ISTQB Strategies

- **Alignment:** The test suite authentically applies multiple ISTQB test design techniques rather than merely listing buzzwords in README:
  - *Equivalence partitioning:* supported operators (`add`, `subtract`, `multiply`, `divide`), valid vs invalid request types (`400`), unsupported domain operations (`422`), valid vs invalid media types (`200`/`415`).
  - *Boundary value analysis:* port boundaries (`0`, `1`, `65535`, `65536`) in [parsePort.spec.ts](../../tests/parsePort.spec.ts), 10 KiB + 1 byte request cap (`413`) in [api.spec.ts](../../tests/api.spec.ts) (line 96), sign/zero/magnitude/non-terminating decimal checks in [domain.spec.ts](../../tests/domain.spec.ts) (lines 56-86).
  - *Decision-table testing:* blank-left, blank-right, zero, and decimal browser form inputs in [uiController.spec.ts](../../tests/uiController.spec.ts) (lines 42-63).
  - *Risk-based UI coverage:* only two browser BDD journeys plus five focused controller tests, avoiding browser duplication of pure arithmetic rules.
- **Gaps:**
  - *Upper numeric overflow boundary* (`Number.MAX_VALUE` overflow -> `Infinity` -> JSON `null`) is missing (R-01).
  - *State transition testing* for the browser UI (`idle` -> `pending` -> `success`/`error` -> `pending` -> `error`/`success` -> `idle` via `reset`) is incomplete: `reset` and consecutive submissions are untested (R-05).

---

## Pedagogical Comments

- **Alignment:** Nearly every source and test module opens with a clear two-part header (`Responsibility:` and `Pedagogical decision:`) explaining architectural intent for mid-level engineers. Tricky implementation choices -- such as why `Buffer.from('{ not json')` is used in [api.spec.ts](../../tests/api.spec.ts) (lines 77-80), why `uiController.ts` imports types only (lines 15-21), and why `TheDisplayedCalculation.message()` waits on `data-state` ([calculatorQuestions.ts](../../tests/calculatorQuestions.ts) lines 41-44) -- are thoughtfully documented.
- **Gaps:**
  - [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) has fallen out of sync with CAL-23 and still instructs readers to look for removed APIs (`actorWhoCanUseTheBrowser`, `MakeRequests`, `ManageData`, `Send.a`, `Ensure.that`) (R-04).
  - [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) and [providerContractProfile.ts](../../tests/screenplay/providerContractProfile.ts) use one-line header comments rather than the repository's standard `Responsibility / Pedagogical decision` header style (very minor consistency note).

---

[<- Previous: Recommendations](05_RECOMMENDATIONS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)
