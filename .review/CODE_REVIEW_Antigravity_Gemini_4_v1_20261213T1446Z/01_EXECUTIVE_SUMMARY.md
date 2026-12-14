# Executive Summary

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Risks and Issues ->](02_RISKS_AND_ISSUES.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Full repository code review (`main` at `ddee056`, standalone checkout)

---

## Overall Verdict

`calculator-screenplay-bdd` is a disciplined, well-structured, standalone teaching repository that genuinely delivers on its core portfolio claims: clean separation of pure domain logic from HTTP/browser adapters, a pinned immutable `hand-baked-screenplay-pattern` v0.3.0 provider (ADR 0002), a single Calculator-owned Screenplay composition gateway (`CAL-23`), and a bounded dual-provider REST/conformance proof (`CAL-24..25`) permanently gated inside `npm run verify`. Local standalone verification passed 51/51 checks with zero `npm audit` vulnerabilities and zero committed secrets.

There are **zero HIGH findings**. Four **MEDIUM** findings warrant owner attention if a bounded maintenance pass is ever authorised: a numeric overflow contract defect returning HTTP 200 with `"result": null` (R-01), a fabricated `"2 add 3"` response expression in the published GitHub Pages API reference (R-02), eager Chromium `page` allocation emitting blank screenshots for pure REST BDD scenarios (R-03), and post-Phase-2 documentation/metadata drift across `docs/screenplay-flow-through-the-sut.md`, `README.md`, `docs/backlog.md`, and `CHANGELOG.md` (R-04). Four **LOW** findings and one **INFO** observation capture bounded robustness, negative-control testing (corroborating `CAL-C1`), and CI supply-chain hardening improvements.

---

## Design Quality

- **Clear hexagonal boundary in the SUT:** [calculatorDomain.ts](../../src/calculatorDomain.ts) and [calculatorContracts.ts](../../src/calculatorContracts.ts) contain zero HTTP, DOM, or Playwright imports; [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) and [uiController.ts](../../src/uiController.ts) act as thin transport and browser adapters around those contracts.
- **Sound Screenplay provider seam (CAL-23..25):** [calculatorScreenplay.ts](../../tests/screenplay/calculatorScreenplay.ts) defines portable structural contracts (`CalculatorActor`, `CalculatorActivity`, `CalculatorQuestion`, `CalculatorAbilityToken`, `CalculatorScenario`) so domain Tasks, Questions, and steps remain decoupled from `hand-baked-screenplay-pattern`, while [screenplayProviderGateway.ts](../../tests/screenplay/screenplayProviderGateway.ts) keeps provider selection static and prevents profile mixing.
- **Disciplined, non-duplicating test-pyramid separation:** [playwright.config.ts](../../playwright.config.ts) isolates `provider-contract` (9 checks), `unit-and-api` (38 checks), and `bdd` (4 Gherkin scenarios) so `npm run verify` executes all 51 checks once without running heavy browser scenarios for arithmetic edges.
- **Fixture coupling leak at the BDD boundary (R-03):** [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (line 16) unconditionally requests `{ page, request }` for every generated BDD test, leaking Chromium lifecycle overhead and blank screenshots into pure REST API scenarios.
- **Minor contract-completeness gaps:** [calculatorDomain.ts](../../src/calculatorDomain.ts) (lines 61-72) does not reject non-finite overflow results, and [uiController.ts](../../src/uiController.ts) (lines 38-71) lacks a `pending` state transition before async `fetch`, leaving multi-submission waits vulnerable to stale reads.

---

## Code Quality

- **Strict TypeScript configuration:** [tsconfig.json](../../tsconfig.json) enables `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, and `exactOptionalPropertyTypes`, and compiles cleanly (`npm run typecheck` and `npm run build` pass with zero errors).
- **Compact, readable implementation:** The entire production SUT (`src/` and `public/`) is ~750 lines with zero runtime third-party dependencies beyond the pinned Screenplay package in `package.json` (`dependencies` carries only `hand-baked-screenplay-pattern` v0.3.0; `src/` itself uses only Node built-ins).
- **Strong mechanical guards with one unguarded edge:** [check-screenplay-provider.mjs](../../scripts/check-screenplay-provider.mjs), [check-screenplay-boundary.mjs](../../scripts/check-screenplay-boundary.mjs), and [check-api-docs.mjs](../../scripts/check-api-docs.mjs) enforce important invariants automatically, but none has negative-control tests (`CAL-C1`) and `check-api-docs.mjs` failed to catch the fabricated `"2 add 3"` response example in [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (line 176).
- **Clean security and licence hygiene:** `npm audit --audit-level=low` reports 0 vulnerabilities across 44 locked packages (36 MIT, 7 Apache-2.0, 1 BSD-3-Clause), HTML escaping (`escapeHtml`) and static allow-listing protect against XSS and path traversal, and canonical Apache-2.0 licensing is consistently declared.
- **Minor server-lifecycle and error-handling gaps:** [calculatorHttpServer.ts](../../src/calculatorHttpServer.ts) (lines 38, 77, 231-250) invokes `routeRequest` without a top-level rejection handler (vulnerable to malformed URL `TypeError`) and resolves static assets via `process.cwd()` instead of `import.meta.url`.

---

## Main Highlights

- **Standalone reproducibility achieved (CAL-22 / ADR 0002):** Replacing the moving sibling `file:../` dependency with the immutable v0.3.0 tarball URL, verified SHA-256 digest, and npm SHA-512 lockfile integrity allows any clean standalone clone to run `npm ci && npm run verify` without cloning `hand-baked-screenplay-pattern`.
- **Honest dual-provider portability proof (CAL-24..25 / ADR 0003):** Both [handBakedScreenplayProvider.ts](../../tests/screenplay/handBakedScreenplayProvider.ts) and the independent 262-line [promiseNativeScreenplayProvider.ts](../../tests/screenplay/promiseNativeScreenplayProvider.ts) pass all four exported v0.3.0 conformance cases and prove equivalent observations across accepted, rejected, and deliberately failing REST paths without exaggerating scope into runtime hot-switching.
- **Closed `Remember` -> `Recall` round trip (CAL-12):** [TheRememberedCalculation](../../tests/calculatorQuestions.ts) (lines 59-85) recalls the stored request and cross-checks it through pure `calculate()`, turning scenario memory into a genuinely exercised teaching mechanism.
- **Deterministic, self-contained API reference (CAL-21):** [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) emits a zero-dependency, offline-safe HTML reference and `openapi.json` deployed by a least-privilege Pages workflow ([pages.yml](../../.github/workflows/pages.yml)).
- **Resilient containerised CI (CAL-25):** [ci.yml](../../.github/workflows/ci.yml) uses `mcr.microsoft.com/playwright:v1.61.1-noble` (matching locked `@playwright/test` `1.61.1`), `persist-credentials: false`, read-only `contents: read`, failure-only 7-day artefact uploads, and a 15-minute job timeout.

---

## Pedagogical Value

- **High signal-to-noise ratio for mid-level QA and SDET learners:** Keeping the domain to four arithmetic operations lets readers focus on Screenplay layering (Gherkin -> Steps -> Tasks -> Interactions/Questions -> Abilities -> Provider Gateway) without domain noise.
- **Explicit architectural trade-offs:** Inline file-header comments ("Responsibility" / "Pedagogical decision") and ADRs 0001-0003 consistently explain *why* choices were made (e.g. `fullyParallel: false`, `screenshot: 'on'`, static provider selection, `novalidate` form ownership).
- **Credibility risk from stale walkthrough prose and wrong live example:** Because learners are explicitly directed from [README.md](../../README.md) (line 238) to [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) and to the live GitHub Pages API reference, the outdated pre-CAL-23 API snippets (`actorWhoCanUseTheBrowser`, `MakeRequests`, `Ensure.that`) and the wrong `"2 add 3"` example actively undermine an otherwise exemplary teaching repository.

---

## Validation Summary

| Command | Result | Evidence |
|---|---|---|
| `npm run verify` (Node `v24.18.0`, npm `11.16.0`) | PASS (exit 0) | `check-screenplay-provider` PASS; `check-screenplay-boundary` PASS; `tsc --noEmit` PASS; `tsc -p tsconfig.build.json` PASS; `check-api-docs` PASS (7995 bytes); `provider-contract` 9/9 passed (14.5s); `unit-and-api` + `bdd` 42/42 passed (28.1s). Total: 51/51 tests. |
| `npm audit --audit-level=low` | PASS (exit 0) | `found 0 vulnerabilities` across 44 locked packages. |
| `npm outdated` (read-only) | INFO | `@playwright/test` 1.61.1 -> 1.66.0; `@types/node` 22.20.1 -> 26.6.12; `playwright-bdd` 9.2.0 -> 9.2.1; `typescript` 5.9.3 -> 7.0.2. |
| Secret-pattern scan (`git ls-files`, excluding `.review/`) | PASS | 0 private keys, GitHub/AWS/OpenAI token patterns found. |

Note on registry coupling: per ADR 0002, `calculator-screenplay-bdd` no longer depends on or builds inside `../hand-baked-screenplay-pattern`; `npm run verify` was verified to be 100% self-contained before execution and left the working tree clean.

---

## Recorded Unattended Owner Questions

Because this review ran unattended against a **Closed / Resting** project ([backlog.md](../../docs/backlog.md) lines 10-19), the following questions are recorded for the project owner without blocking:

- **Q1 (Reopen vs keep resting):** Should `calculator-screenplay-bdd` remain resting with R-01..R-08 recorded for future reference, or does the owner wish to reopen a bounded maintenance patch for the four MEDIUM findings (R-01 overflow contract violation, R-02 published `"2 add 3"` API-reference defect, R-03 REST BDD eager browser allocation, R-04 documentation drift) and optionally promote `CAL-C1` (R-07)?
- **Q2 (`CHANGELOG.md` release cut):** Should the accumulated `[Unreleased]` changes (CAL-16..20, CAL-22..25, plus missing CAL-21) be cut into a closing `0.3.0` release (synchronising `package.json`, `package-lock.json`, and `src/openApiDocument.ts` under the CAL-15 single-source policy), or remain at `0.2.0`?
- **Q3 (CI supply-chain pinning):** Should `.github/workflows/ci.yml` and `.github/workflows/pages.yml` digest-pin `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:...` and commit-SHA-pin GitHub Actions to match stricter portfolio repos?

---

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Risks and Issues ->](02_RISKS_AND_ISSUES.md)
