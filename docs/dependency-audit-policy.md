# Dependency audit policy

This policy governs lockfile dependency vulnerability scanning, fail-closed CI gating, and weekly scheduled monitoring for `calculator-screenplay-bdd` under portfolio umbrella plan `XPS-01` (Decision D6) and project plan `CAL-26`.

## Runtime supply-chain posture

- The calculator application itself has zero third-party runtime dependencies.
- The sole entry in `dependencies` is the immutable release tarball for `hand-baked-screenplay-pattern@0.3.0` (`ac5bd1f6d9bddf95c9a42f99f05f093c7875b1835ecd3ae0d5ca2385e810c36d`), governed by [ADR 0002](./adr/0002-consume-screenplay-provider-via-pinned-release.md) and enforced on every run by `npm run check:screenplay-provider`.
- Test and build tooling (`@playwright/test`, `@types/node`, `playwright-bdd`, `typescript`) lives in `devDependencies` and is audited offline from `package-lock.json`.

## Fail-closed audit thresholds

Every local check, pull-request check, and weekly scheduled run audits `package-lock.json` using `--package-lock-only` so lifecycle scripts are never executed during scanning:

- **Production graph (`npm audit --package-lock-only --omit=dev --json`):** zero vulnerabilities permitted across all severities (`info`, `low`, `moderate`, `high`, `critical`). Any non-zero production finding fails the gate immediately.
- **Full graph (`npm audit --package-lock-only --json`):** zero `high` or `critical` vulnerabilities permitted across production and `devDependencies`. Any `moderate` or `low` dev-only finding is reported in the audit summary and triaged into `docs/backlog.md`.
- **Local gate command:** `npm run audit:ci` executes `node scripts/check-dependency-audit.mjs --run`.

## Fail-closed JSON validation (`scripts/check-dependency-audit.mjs`)

`scripts/check-dependency-audit.mjs` is a zero-dependency ESM validator that evaluates both the production and full JSON audit reports and fails closed (exit code `1`) on any of the following conditions:

- Missing, unreadable, or empty report input.
- Malformed JSON or a non-object JSON root.
- An npm audit `error` payload.
- Missing `metadata.vulnerabilities` object or any missing/non-integer/negative count across `info`, `low`, `moderate`, `high`, `critical`, and `total`.
- Any production vulnerability (`prod.total > 0` or any non-zero production severity count).
- Any `high` or `critical` vulnerability in the full report (`full.high + full.critical > 0`).

When `--summary <path>` is supplied, the validator writes a Markdown summary table (including policy breaches on failure) suitable for appending to `$GITHUB_STEP_SUMMARY`.

## Weekly scheduled workflow

`.github/workflows/dependency-audit.yml` runs on three triggers:

- **Schedule:** Mondays at `06:00 UTC` (`cron: '0 6 * * 1'`).
- **Manual dispatch:** `workflow_dispatch`.
- **Pull requests:** path-filtered to `.github/workflows/dependency-audit.yml`, `package.json`, `package-lock.json`, `.nvmrc`, `docs/dependency-audit-policy.md`, and `scripts/check-dependency-audit.mjs`.

Workflow hardening invariants:

- Least-privilege permissions: `permissions: { contents: read }` only.
- Non-cancelling concurrency: `concurrency: { group: dependency-audit-${{ github.ref }}, cancel-in-progress: false }`.
- Explicit timeout: `timeout-minutes: 10`.
- Explicit Node LTS pin via `.nvmrc` (`24`) and SHA-pinned Node 24 native GitHub Actions with `persist-credentials: false`.
- Evidence retention: `.results/audit/` (`npm-audit-prod.json`, `npm-audit-full.json`, `summary.md`) is uploaded via `actions/upload-artifact` with `if: always()`, `if-no-files-found: error`, and `retention-days: 7`.

## Remediation procedure and exceptions

1. Reproduce the failing finding locally with `npm run audit:ci` and inspect dependency paths via `npm explain <package>`.
2. Remediate with the smallest compatible version change while preserving the immutable `hand-baked-screenplay-pattern@0.3.0` release pin (ADR 0002) and `@playwright/test` to CI Playwright container parity (`check:screenplay-provider`).
3. Do not add unapproved exceptions. If an unavoidable dev-only finding has no safe upstream fix, record an explicit owner-approved exception in this file carrying all six fields: `advisory`, `packagePath`, `owner`, `reason`, `expiry` (ISO-8601 date, maximum 90 days), and `trackingLink`.

## Current verified baseline

- **Active exceptions:** `0`
- **Production (`--omit=dev`):** `0` vulnerabilities across all severities
- **Full lockfile (`44` locked packages):** `0` vulnerabilities (`0` critical, `0` high, `0` moderate, `0` low, `0` info)
