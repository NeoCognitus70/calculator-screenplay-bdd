# Recommendations

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Prioritised actions respecting the project's Closed / Resting governance state ([backlog.md](../../docs/backlog.md) v22)

---

## Governance Note

`calculator-screenplay-bdd` was closed on 2026-08-19 with zero outstanding backlog items (terminal handover v5 FINAL; [backlog.md](../../docs/backlog.md) lines 10-19). None of the recommendations below authorises implementation automatically; every code or substantive documentation change requires explicit owner reopening, triage into `docs/backlog.md`, and an approved plan under `docs/implementation-plans/` per [README.md](../../README.md) (lines 11-44). Provider-switching Phases 3-5 remain deliberately unpromoted per [ADR 0003](../../docs/adr/0003-bound-provider-portability-proof.md).

---

## Recommended Refactors

- **Reject non-finite overflow results in `calculate()` (R-01, MEDIUM):** Guard `if (!Number.isFinite(result))` in [calculatorDomain.ts](../../src/calculatorDomain.ts) (lines 66-72) by throwing `UnsupportedCalculationError` (mapped to HTTP `422`), and add overflow tests in [domain.spec.ts](../../tests/domain.spec.ts) and [api.spec.ts](../../tests/api.spec.ts) so HTTP `200` can never serialise `"result": null`.
- **Single-source or correct the static API reference example (R-02, MEDIUM):** Fix `"expression": "2 add 3"` in [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (line 176) to match `calculate({ leftOperand: 2, operator: 'add', rightOperand: 3 })` (`"2 + 3 = 5"`), ideally deriving it in [generateApiDocs.ts](../../src/apidocs/generateApiDocs.ts) and asserting exact agreement inside [check-api-docs.mjs](../../scripts/check-api-docs.mjs).
- **Decouple REST BDD scenarios from Playwright's `page` fixture (R-03, MEDIUM):** Split [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (line 16) into `rest` (`{ request }`) and `browser` (`{ page }`) scenario fixtures (or lazy page resolution) so pure REST scenarios in [calculator-api.feature](../../features/calculator-api.feature) no longer launch Chromium or emit blank 4,254-byte screenshots.
- **Reconcile post-Phase-2 documentation and walkthrough drift (R-04, MEDIUM):** Update [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) (and [SCREENPLAY.md](../../SCREENPLAY.md) line 35) to reflect the CAL-23 Calculator-owned seam, align [README.md](../../README.md) (line 13, lines 75-102) and [project-structure-and-test-architecture.md](../../docs/project-structure-and-test-architecture.md) with the complete file/test tree and Backlog v22, refresh [backlog.md](../../docs/backlog.md) (lines 75-76), and settle [CHANGELOG.md](../../CHANGELOG.md) (`CAL-21` omission and `[Unreleased]` cut).
- **Harden UI multi-submission state and HTTP server error edges (R-05, R-06, LOW):** Add initial `data-state="idle"` in [index.html](../../public/index.html) and transition to `data-state="pending"` before `fetch(...)` in [uiController.ts](../../src/uiController.ts); add a top-level rejection handler around `routeRequest` and `import.meta.url`-relative asset resolution in [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts).

---

## Next Steps

- **Decide whether to keep the repository resting or open one bounded maintenance pass (Owner Decision Q1):** Review R-01..R-04 alongside existing unauthorised candidate `CAL-C1` ([backlog.md](../../docs/backlog.md) lines 660-671) via `triage-review-findings` if maintenance is desired; otherwise record explicit acceptance of resting state.
- **Prioritise public-facing correctness first if reopened (R-02 + R-01):** Fixing `"2 add 3"` in the live GitHub Pages API reference and adding the `Number.isFinite(result)` overflow guard delivers the highest portfolio credibility gain in under 50 lines of code and tests.
- **Pair `CAL-C1` negative controls with the `check-api-docs` example check (R-07):** If `CAL-C1` is promoted, add one fast negative-control check per contract script (`check-api-docs`, `check-screenplay-boundary`, `check-screenplay-provider`) plus a CI Playwright-version-vs-lockfile check (R-08).
- **Settle release-version policy for `CHANGELOG.md` (Owner Decision Q2):** Decide whether to cut `0.3.0` (bumping `package.json`, `package-lock.json`, and `src/openApiDocument.ts` together per CAL-15/16) so the closed repository's changelog no longer sits under `[Unreleased]`.

---

## Future Project Ideas

- **Digest-pinned CI supply-chain alignment (R-08):** Digest-pin `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:...`, add `timeout-minutes: 15` to [pages.yml](../../.github/workflows/pages.yml), and optionally SHA-pin GitHub Actions to match the security posture of sibling portfolio repositories (Owner Decision Q3).
- **OpenAPI schema validation test for all served responses:** Extend [api.spec.ts](../../tests/api.spec.ts) with response-schema assertions for `/health`, `/openapi.json`, `200`, `400`, `413`, `415`, and `422` (including `additionalProperties: false` on `CalculationRequest`), turning [openApiDocument.ts](../../src/openApiDocument.ts) into a fully executable contract without adding heavy dependencies.
- **Zero-actor lifecycle parity and richer `ensure()` diagnostics (R-09):** Align `HandBakedScenarioAdapter` and `PromiseNativeScenario` behaviour when `finish()` runs before any actor is requested, preserve Playwright error stack traces in `calculatorFixtures.ts`, and include question descriptions in `ensure()` activity traces (with an intentional `providerContractProfile.ts` update).
- **Optional Playwright unit-vs-server separation:** If the unit suite ever grows substantially, move pure unit tests (`domain.spec.ts`, `parsePort.spec.ts`) onto Node's built-in `node:test` runner (or a Playwright project/config without `webServer`) so pure logic runs in milliseconds without starting the HTTP server.

---

[<- Previous: Cross-Cutting Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)
