# Migration Plans

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Annex - Metrics ->](ANNEX/METRICS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Practical evolution plans if the project owner authorises reopening a bounded maintenance pass

---

## Plan 1: Single Source of Truth for Features, Contracts, and Published Evidence

Features in `features/` are already single-sourced (`playwright-bdd` generates runnable specs into git-ignored `features/.features-gen/`). The remaining single-source gaps sit at the contract, API-reference, fixture, and documentation boundaries:

- **Step 1 - Enforce numeric finiteness at the domain boundary (R-01):** Add `if (!Number.isFinite(result))` inside `calculate()` in [calculatorDomain.ts](../../src/calculatorDomain.ts) throwing `UnsupportedCalculationError`, ensuring the domain rules, TypeScript types, and OpenAPI schema agree on `CalculationSuccessResponse.result: number`.
- **Step 2 - Derive the published API reference example from the domain (R-02):** Update [generateApiDocs.ts](../../src/apidocs/generateApiDocs.ts) and [renderApiReference.ts](../../src/apidocs/renderApiReference.ts) so the illustrative `POST /api/calculations` response is computed from `calculate({ leftOperand: 2, operator: 'add', rightOperand: 3 })` (`"2 + 3 = 5"`), eliminating the hand-typed `"2 add 3"` drift.
- **Step 3 - Extend `check-api-docs.mjs` to assert example fidelity and schema links (R-02, R-07):** Add checks in [check-api-docs.mjs](../../scripts/check-api-docs.mjs) asserting that the rendered HTML contains the live `calculate(...)` expression and that every local `$ref` resolves to a rendered schema anchor.
- **Step 4 - Split REST and browser BDD fixtures (R-03):** Separate `calculatorRestScenario` (`{ request }`) and `calculatorBrowserScenario` (`{ page }`) in [calculatorFixtures.ts](../../tests/calculatorFixtures.ts) and [calculatorSteps.ts](../../tests/calculatorSteps.ts) so API BDD scenarios remain pure HTTP tests with no Chromium launch or blank screenshots.
- **Step 5 - Add `CAL-C1` negative controls for all three contract scripts (R-07):** Export pure verification helpers from `scripts/check-api-docs.mjs`, `scripts/check-screenplay-boundary.mjs`, and `scripts/check-screenplay-provider.mjs` and add one fast negative-control test per script proving exit-code failure on missing or drifted inputs.
- **Step 6 - Reconcile documentation and changelog release metadata (R-04):** Bring [screenplay-flow-through-the-sut.md](../../docs/screenplay-flow-through-the-sut.md), [SCREENPLAY.md](../../SCREENPLAY.md) (line 35), [README.md](../../README.md), [project-structure-and-test-architecture.md](../../docs/project-structure-and-test-architecture.md), [backlog.md](../../docs/backlog.md), and [CHANGELOG.md](../../CHANGELOG.md) into exact agreement with the post-Phase-2 codebase.

---

## Plan 2: Docker Compose for Local Development

- **N/A - Deliberately unnecessary for this repository:** `calculator-screenplay-bdd` is a dependency-free local Node.js HTTP server (`src/calculatorHttpServer.ts`) with no database, message broker, or external runtime service, and [backlog.md](../../docs/backlog.md) (line 440) explicitly records Docker Compose as `N/A`. Adding Docker Compose locally would violate KISS/YAGNI; CI already uses `mcr.microsoft.com/playwright:v1.61.1-noble` solely to provide pre-installed Chromium binaries and Linux libraries reproducibly.

---

## Plan 3: GitHub Actions / Workflow Hardening

Current status: [ci.yml](../../.github/workflows/ci.yml) and [pages.yml](../../.github/workflows/pages.yml) are well structured (standalone checkout per ADR 0002, least-privilege `contents: read`, `persist-credentials: false`, deploy-only Pages permissions, failure-only 7-day Playwright uploads, and containerised Playwright verification). If maintenance is reopened, apply the following bounded hardening steps:

- **Step 1 - Digest-pin the CI Playwright container image (R-08):** Pin `mcr.microsoft.com/playwright:v1.61.1-noble@sha256:<digest>` in [ci.yml](../../.github/workflows/ci.yml) (line 36) so upstream tag rebuilds cannot silently alter the test environment.
- **Step 2 - Add an automated lockfile-to-CI Playwright version guard (R-08):** Add a small check inside `npm run verify` (either in a dedicated script or a test) asserting that the Playwright version referenced in [ci.yml](../../.github/workflows/ci.yml) equals `package-lock.json`'s `packages['node_modules/@playwright/test'].version`, preventing silent CI breaks on dependency bumps.
- **Step 3 - Bound `pages.yml` job timeouts (R-08):** Add `timeout-minutes: 15` to both `build` and `deploy` jobs in [pages.yml](../../.github/workflows/pages.yml) to match the bounded failure behaviour of [ci.yml](../../.github/workflows/ci.yml) (line 31).
- **Step 4 - Optionally SHA-pin GitHub Actions (Owner Decision Q3):** Pin `actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, `actions/upload-pages-artifact`, and `actions/deploy-pages` to full 40-character commit SHAs with trailing version comments (`# v7` / `# v5`), keeping Dependabot configured to maintain them.
- **Step 5 - Add a CI check step for `npm audit --audit-level=high` (or periodic audit workflow):** Optionally run a non-flaky advisory check or scheduled weekly audit workflow to catch newly published transitive advisories in `playwright-bdd` or `@playwright/test` while the repository rests.
- **Step 6 - Verify Pages deployment content after R-02 fix:** After any API-reference fix merges to `main`, confirm the `Pages` workflow succeeds and verify live `https://neocognitus70.github.io/calculator-screenplay-bdd/` renders `"expression": "2 + 3 = 5"` alongside byte-identical `openapi.json`.

---

[<- Previous: Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md) | [Next: Annex - Metrics ->](ANNEX/METRICS.md)
