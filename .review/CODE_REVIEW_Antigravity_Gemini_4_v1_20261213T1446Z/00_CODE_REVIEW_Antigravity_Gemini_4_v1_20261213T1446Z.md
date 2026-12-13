# Code Review: calculator-screenplay-bdd

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Full repository code review (main at `ddee056`, against `docs/backlog.md` v22)
**Version:** v1

---

## Table of Contents

1. [Executive Summary](01_EXECUTIVE_SUMMARY.md) - High-level verdict on design quality, code quality, highlights, pedagogical value, validation outcomes, and recorded unattended owner questions.
2. [Risks and Issues](02_RISKS_AND_ISSUES.md) - Nine prioritised findings (0 HIGH, 4 MEDIUM, 4 LOW, 1 INFO) with exact file:line evidence, impact analysis, backlog contradictions, and practical remediation.
3. [Project Review: calculator-screenplay-bdd](03_PROJECT_REVIEWS/PROJECT_001_calculator-screenplay-bdd.md) - Single-repository deep review covering Screenplay provider architecture, runtime lifecycle, data/API contracts, CI/Pages workflows, dependency/security/licence posture, and deferred/unpromoted scope.
4. [Cross-Cutting Analysis](04_CROSS_PROJECT_ANALYSIS.md) - Within-repository alignment across test suite, Screenplay gateway, HTTP server, OpenAPI contract, static API reference, CI workflows, logging/diagnostics, documentation, and metrics.
5. [Recommendations](05_RECOMMENDATIONS.md) - Prioritised refactors, immediate next steps (respecting the closed/resting governance boundary), future project ideas, and unattended owner decisions.
6. [Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) - Evaluation against the Test Pyramid, SOLID principles, KISS, YAGNI, REST + OpenAPI standards, ISTQB techniques, and pedagogical comments.
7. [Migration Plans](07_MIGRATION_PLANS.md) - Actionable plans for Single Source of Truth for Features and Contracts, Docker Compose for Local Development (`N/A`), and GitHub Actions/Workflow hardening.
8. [Annex: Metrics and Verification Evidence](ANNEX/METRICS.md) - Captured command outputs, test timings, file/suite inventory, dependency/licence audit, and `docs/backlog.md` reconciliation matrix.

---

## Structure Summary

This review is an independent, evidence-backed assessment of `calculator-screenplay-bdd` (`NeoCognitus70/calculator-screenplay-bdd`) following the completion of Provider-switching Phase 2 (`CAL-22..25`), the `LIFECYCLE-P7-B3` workflow documentation update (`PR #43`/`PR #44`), and the `CAL-C1` candidate record (`PR #45`, commit `ddee056`). Because `calculator-screenplay-bdd` is a single-project repository, `03_PROJECT_REVIEWS/` contains only `PROJECT_001_calculator-screenplay-bdd.md` and `04_CROSS_PROJECT_ANALYSIS.md` examines cross-cutting concerns across the application, Screenplay test harness, contract scripts, CI/Pages workflows, and documentation.

Validation was executed directly against the standalone checkout (ADR 0002 retired sibling-checkout coupling; `npm run verify` no longer touches `../hand-baked-screenplay-pattern`). Under Node `v24.18.0` and npm `11.16.0`, `npm run verify` passed in full (51/51 tests: 9/9 `provider-contract` + 42/42 `unit-and-api` and `bdd`; all three contract scripts PASS) and `npm audit --audit-level=low` reported 0 vulnerabilities across 44 locked packages.

---

## Key Findings

- **R-01 [MEDIUM] Non-finite arithmetic overflow returns HTTP 200 with `"result": null`:** [calculatorDomain.ts](../../src/calculatorDomain.ts) (lines 61-72) does not verify `Number.isFinite(result)` after computing `applyOperator(...)`, so valid finite inputs such as `1e308 * 10` serialise to `{"result":null,"expression":"1e+308 * 10 = Infinity"}` under HTTP 200, violating [openApiDocument.ts](../../src/openApiDocument.ts) (lines 120-127) and [calculatorContracts.ts](../../src/calculatorContracts.ts) (lines 20-23).
- **R-02 [MEDIUM] Published static API reference displays a fabricated response expression (`"2 add 3"`):** [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) (line 176) renders `"expression": "2 add 3"` for `2 + 3`, contradicting the live API (`"2 + 3 = 5"` in [calculatorDomain.ts](../../src/calculatorDomain.ts) line 70 and [api.spec.ts](../../tests/api.spec.ts) line 117) and contradicting [backlog.md](../../docs/backlog.md) (lines 287-294, 304-310) claiming CAL-21 is drift-proof and contract-faithful.
- **R-03 [MEDIUM] Eager Chromium `page` allocation on pure REST BDD scenarios:** [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) (lines 16-21) destructures `{ page, request }` for every BDD scenario, causing pure REST scenarios in [calculator-api.feature](../../features/calculator-api.feature) (lines 20-28) to launch a browser context (`1.7s` cold start) and write two identical 4,254-byte blank screenshots under `test-results/`.
- **R-04 [MEDIUM] Post-Phase-2 documentation and governance metadata drift:** [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md) (lines 48-226) still teaches removed pre-CAL-23 APIs (`actorWhoCanUseTheBrowser`, `MakeRequests`, `ManageData`, `Send.a`, `Ensure.that`); [README.md](../../README.md) (line 13) cites Backlog v21 while [backlog.md](../../docs/backlog.md) (line 10) is Version 22 (with stale `Last Updated: 2026-08-19` / `Based on: d043a35730` headers at lines 75-76); layout maps omit `parsePort`, `serverLifecycle`, and `src/apidocs/`; and [CHANGELOG.md](../../CHANGELOG.md) (lines 20-92) leaves CAL-16..25 under `[Unreleased]` while omitting CAL-21 entirely.
- **R-05 [LOW] Latent multi-submission UI state-transition race:** [uiController.ts](../../src/uiController.ts) (lines 38-71) never transitions `data-state` to `pending`/`idle` before issuing `fetch(...)`, so a second calculation on the same page can cause [calculatorQuestions.ts](../../tests/calculatorQuestions.ts) (lines 45-54) to read stale output from the first submission.

---

## Navigation Guide

- **Hiring managers and technical leads:** start with [01_EXECUTIVE_SUMMARY.md](01_EXECUTIVE_SUMMARY.md) and [06_ARCHITECTURE_ASSESSMENT.md](06_ARCHITECTURE_ASSESSMENT.md) for strengths, portfolio credibility, and architectural trade-offs.
- **Engineers planning a bounded maintenance pass:** read [02_RISKS_AND_ISSUES.md](02_RISKS_AND_ISSUES.md), [05_RECOMMENDATIONS.md](05_RECOMMENDATIONS.md), and [07_MIGRATION_PLANS.md](07_MIGRATION_PLANS.md).
- **Auditors verifying test/CI/backlog claims:** inspect [03_PROJECT_REVIEWS/PROJECT_001_calculator-screenplay-bdd.md](03_PROJECT_REVIEWS/PROJECT_001_calculator-screenplay-bdd.md), [04_CROSS_PROJECT_ANALYSIS.md](04_CROSS_PROJECT_ANALYSIS.md), and [ANNEX/METRICS.md](ANNEX/METRICS.md).

---

[Next: Executive Summary ->](01_EXECUTIVE_SUMMARY.md)
