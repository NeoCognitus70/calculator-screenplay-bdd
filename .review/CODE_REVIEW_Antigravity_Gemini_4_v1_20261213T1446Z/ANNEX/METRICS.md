# Annex: Metrics and Verification Evidence

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:46Z
**Scope:** Empirical command outputs, suite counts, dependency/licence audit, and backlog reconciliation on `main` (`ddee056`)

---

## Environment and Validation Run

- **Repository commit reviewed:** `ddee056` (`Merge pull request #45 from NeoCognitus70/docs/p15-batch2-candidates`)
- **Local runtime:** Node `v24.18.0`, npm `11.16.0` (Windows; CI gates Node 20 inside `mcr.microsoft.com/playwright:v1.61.1-noble`)
- **Sibling coupling check:** [package.json](../../../package.json) pins immutable `hand-baked-screenplay-pattern` v0.3.0 tarball URL (ADR 0002); `npm run verify` does not touch or build inside any sibling repository checkout.
- **Working tree state after `npm run verify`:** Clean (`git status --short` empty).

### Gate Results (`npm run verify`)

| Stage | Command | Result | Key Output / Timing |
|---|---|---|---|
| Provider pin guard | `npm run check:screenplay-provider` | PASS | `hand-baked-screenplay-pattern 0.3.0 is locked to the approved immutable release` |
| Boundary guard | `npm run check:screenplay-boundary` | PASS | `static BDD gateway and bounded provider-contract profile are isolated` |
| Typecheck | `npm run typecheck` | PASS | `tsc -p tsconfig.json --noEmit` (0 errors) |
| Build | `npm run build` | PASS | `tsc -p tsconfig.build.json` (0 errors) |
| API docs guard | `node scripts/check-api-docs.mjs` | PASS | `deterministic, contract-faithful, self-contained; 7995 bytes` |
| Provider contract | `npm run test:provider-contract` | PASS | 9/9 passed (`14.5s`, `--workers=1`) |
| Main suite | `npm test` (`bddgen` + `unit-and-api` + `bdd`) | PASS | 42/42 passed (`28.1s`, `--workers=1`) |
| Security audit | `npm audit --audit-level=low` | PASS | `found 0 vulnerabilities` |

---

## Test Suite Breakdown (51 Total)

| Playwright Project | Spec / Feature File | Tests | Layer | Notable Timing / Artefact Evidence |
|---|---|---|---|---|
| `provider-contract` | [calculatorProviderConformance.spec.ts](../../../tests/calculatorProviderConformance.spec.ts) | 8 | Contract | 4 cases x 2 providers (2-12ms each) |
| `provider-contract` | [calculatorProviderContract.spec.ts](../../../tests/calculatorProviderContract.spec.ts) | 1 | Contract | Dual-provider REST proof (`107ms`) |
| `unit-and-api` | [api.spec.ts](../../../tests/api.spec.ts) | 12 | REST Integration | 11-76ms each |
| `unit-and-api` | [domain.spec.ts](../../../tests/domain.spec.ts) | 6 | Pure Unit | 2-13ms each |
| `unit-and-api` | [parsePort.spec.ts](../../../tests/parsePort.spec.ts) | 13 | Pure Unit | 1-3ms each |
| `unit-and-api` | [serverLifecycle.spec.ts](../../../tests/serverLifecycle.spec.ts) | 2 | Lifecycle Unit | 12-26ms each |
| `unit-and-api` | [uiController.spec.ts](../../../tests/uiController.spec.ts) | 5 | Browser Integration | 421ms-2.3s each; 5 UI PNG screenshots (~21-23 KiB each) |
| `bdd` | [calculator-api.feature](../../../features/calculator-api.feature) | 2 | REST BDD | `1.7s` and `263ms`; **emits 2 blank 4,254-byte PNG screenshots (R-03)** |
| `bdd` | [calculator-ui.feature](../../../features/calculator-ui.feature) | 2 | Browser BDD | `630ms` and `514ms`; 2 UI PNG screenshots (~22 KiB each) |
| **Total** | **9 test sources** | **51** | **All layers** | **51 passed, 0 failed, 0 skipped** |

---

## Empirical Defect Reproductions

1. **R-01 Overflow JSON serialisation (`dist/calculatorDomain.js`):**
   ```text
   Input:  { leftOperand: 1e308, operator: 'multiply', rightOperand: 10 }
   Raw:    { result: Infinity, expression: '1e+308 * 10 = Infinity' }
   JSON:   {"result":null,"expression":"1e+308 * 10 = Infinity"}
   ```
2. **R-02 Published static API reference illustrative response ([renderApiReference.ts](../../../src/apidocs/renderApiReference.ts) line 176):**
   ```json
   {
     "result": 5,
     "expression": "2 add 3"
   }
   ```
   Live API actual output ([api.spec.ts](../../../tests/api.spec.ts) line 117):
   ```json
   {
     "result": 5,
     "expression": "2 + 3 = 5"
   }
   ```
3. **R-03 Blank screenshots emitted for pure REST BDD scenarios (`test-results/`):**
   ```text
   4254  test-results/features-calculator-api.fe-f9742-umbers-through-the-REST-API-bdd/test-finished-1.png
   4254  test-results/features-calculator-api.fe-57907-y-zero-through-the-REST-API-bdd/test-finished-1.png
   ```

---

## Dependency, Security, and Licence Inventory

- **Declared repository licence:** `Apache-2.0` in [LICENSE](../../../LICENSE), [package.json](../../../package.json) (line 5), [package-lock.json](../../../package-lock.json) (line 10), and [README.md](../../../README.md) (lines 246-256), with explicit non-vendoring attribution for `hand-baked-screenplay-pattern` (`Apache-2.0`).
- **Locked package count and licence distribution (`package-lock.json`, excluding root):** 44 packages total -- 36 `MIT`, 7 `Apache-2.0`, 1 `BSD-3-Clause` (0 unknown, 0 copyleft).
- **Runtime production dependencies (`dependencies`):** 1 (`hand-baked-screenplay-pattern` v0.3.0 immutable GitHub release tarball with SHA-512 lock integrity and documented SHA-256).
- **Development dependencies freshness (`npm outdated` on 2026-12-13):**

| Package | Manifest Range | Locked Current | Wanted | Latest | Notes |
|---|---|---|---|---|---|
| `@playwright/test` | `^1.53.0` | `1.61.1` | `1.66.0` | `1.66.0` | Tightly coupled to `ci.yml` `v1.61.1-noble` image (R-08) |
| `@types/node` | `^22.10.0` | `22.20.1` | `22.20.8` | `26.6.12` | Intentional Node 20/22 major line |
| `playwright-bdd` | `^9.2.0` | `9.2.0` | `9.2.1` | `9.2.1` | Patch behind |
| `typescript` | `^5.7.0` | `5.9.3` | `5.9.3` | `7.0.2` | Intentional TypeScript 5.x major line |

- **Security scan summary:**
  - `npm audit --audit-level=low`: 0 vulnerabilities.
  - Credential/secret regex scan across all tracked non-review files: 0 hits.
  - Injection/traversal defences verified: `escapeHtml` in `renderApiReference.ts`, `textContent` in `uiController.ts`, strict static allow-list in `calculatorHttpServer.ts`, 10 KiB body size cap (`413`), and JSON `Content-Type` enforcement (`415`).

---

## Backlog Reconciliation Matrix (`docs/backlog.md` v22)

| Backlog Claim | Source Location | Verification Result | Notes / Discrepancy |
|---|---|---|---|
| Zero outstanding work; closed/resting 2026-08-19 | `docs/backlog.md` lines 10-19, 119-121, 616-625 | Verified | Consistent with `registry.yml`; no promoted open items |
| `npm run verify` passes 9 provider checks + 42 remaining tests (51 total) | `docs/backlog.md` lines 13-14, 255-256 | Verified | Reproduced locally: 9 + 42 = 51 passed |
| `npm audit` zero vulnerabilities | `docs/backlog.md` lines 14, 256 | Verified | Reproduced locally: 0 vulnerabilities |
| `CAL-21` static API reference is drift-proof and contract-faithful | `docs/backlog.md` lines 287-294, 304-310 | **Contradicted (R-02)** | Emits `"expression": "2 add 3"` instead of `"2 + 3 = 5"` |
| `CAL-25` documentation updated across README, `SCREENPLAY.md`, architecture docs, CHANGELOG | `docs/backlog.md` line 244 | **Partially contradicted (R-04)** | `docs/screenplay-flow-through-the-sut.md` retains pre-CAL-23 APIs; `CHANGELOG.md` leaves CAL-16..25 in `[Unreleased]` and omits CAL-21; layout maps omit `parsePort`, `serverLifecycle`, `src/apidocs/` |
| Header `Version: 22` (2026-12-13) vs `Last Updated` / `Based on` | `docs/backlog.md` lines 10 vs 75-76; `README.md` line 13 | **Contradicted (R-04)** | Backlog lines 75-76 still say `2026-08-19` / `d043a35730`; `README.md` line 13 still cites Backlog `v21` |
| Unauthorised candidate `CAL-C1` (no tests prove `scripts/` fail on bad input) | `docs/backlog.md` lines 660-671 | Verified & corroborated (R-07) | Confirmed `tests/` never references `scripts/` |
| Provider-switching Phases 3-5 unpromoted; runtime hot-switching absent | `docs/backlog.md` lines 56-57, 636-638 | Verified | Confirmed by source inspection and `check-screenplay-boundary.mjs` |

---

[<- Previous: Migration Plans](../07_MIGRATION_PLANS.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1446Z.md)
