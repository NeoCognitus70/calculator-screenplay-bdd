# Calculator Screenplay BDD

A small calculator application used to teach BDD-style test automation with
Playwright, TypeScript, REST + OpenAPI, and the versioned
`hand-baked-screenplay-pattern` provider.

The project is intentionally compact: a pure calculator domain, a dependency-free
Node HTTP server, a static browser UI, and tests that climb the test pyramid from
unit checks to Screenplay-backed Gherkin scenarios.

## Development Workflow

Calculator is closed and resting. Backlog v23 (reconciled after the owner-approved `CAL-26` /
`XPS-01` Tranche 3 narrow maintenance cycle) records zero outstanding work and preserves the pinned
v0.3.0 provider. Runtime switching and later provider phases require a new owner decision.

  - **What is authoritative now?** Read the [backlog](docs/backlog.md),
    [plan index](docs/implementation-plans/_index.md) and [local decisions](#local-decisions-and-checks).
    An older worklist or handover grants no new authority.
  - **Does the change need a plan?** Record the reason for routine inspection,
    planning, factual updates, handovers or corrections that preserve meaning.
    Existing checks still apply. For substantive work use the
    [plan template](docs/templates/implementation-plan.template.md), save and
    index the full proposal, present it and wait for explicit approval of that version.
  - **May work start or continue?** Record the owner, date, scope, version and
    merge authority. Commit the approved plan and index first. Recheck before
    starting, resuming, each loop and delegation. Stop on missing, stale,
    conflicting or withdrawn permission. When unattended, record the hold
    and next decision. For material changes preserve the old plan, link both
    versions and seek fresh approval.
  - **What proves delivery?** Run the checks below, including a failing control
    and recovery. Inspect [CI](.github/workflows/ci.yml) on the exact draft
    and integrated revisions. The owner decides each merge. Withdraw a failed
    draft or propose a reviewed revert and repeat affected checks.
  - **What remains?** Append commands, counts, skips, limitations, rollback
    and open decisions to Outcome. Verify integration and any deployment before
    dating delivery. Update the index and link [logs](docs/implementation-logs/)
    and handover evidence. Ask the maintainer for private records when needed.
    Keep public summaries role-based and usable from this checkout.

Track `approved` and `delivered` independently. Use `pending` before each starts,
`in-progress` during review or delivery and a quoted UTC date when achieved.
Stop on `blocked`, `deferred`, `rejected`, `cancelled` or `superseded`. Preserve
earned dates and record why work stopped. Recheck authority before continuing.
See the [workflow decision](docs/implementation-plans/2026-12-10_lifecycle-p7-b3-workflow.md).

### Local decisions and checks

Read the [provider decisions](docs/adr/README.md) in order, especially the [release
pin](docs/adr/0002-consume-screenplay-provider-via-pinned-release.md) and [bounded
proof](docs/adr/0003-bound-provider-portability-proof.md). Use the
[architecture](docs/project-structure-and-test-architecture.md),
[dependency audit policy](docs/dependency-audit-policy.md),
[Phase 2 closure log](docs/implementation-logs/2026-08-19_cal-22-25-provider-switching-closeout.md),
and [`CAL-26` remediation log](docs/implementation-logs/2026-12-23_cal-26-xps-01-tranche-3-remediation.md)
for context.

Use Node 24 LTS (`.nvmrc`) or Node 20 (`"engines": { "node": ">=20" }`) and the locked Playwright
browsers. Run `npm ci`, `npm run audit:ci`, `npm run verify`, and `npm run docs:api`. Check the
immutable provider, import/fixture boundary, types, build, and API reference. Expect 9 dual-provider
checks (`provider-contract`) and 58 remaining tests (54 `unit-and-api` + 4 `bdd`, 67 total). CI runs
a `[20, 24]` matrix (keeping active Ruleset `18941252` check `verify (Node 20)` satisfied alongside
Node 24 LTS), and `.github/workflows/dependency-audit.yml` audits `package-lock.json` weekly. Verify
the [Pages build](.github/workflows/pages.yml), deployed commit, and live API links on `main`.

## What This Demonstrates

- Test pyramid: fast domain tests, REST integration tests, and focused BDD UI/API scenarios.
- SOLID boundaries: domain rules do not depend on HTTP, browser, or Playwright.
- KISS/YAGNI: Node's built-in `http` module serves the API and static UI.
- REST + OpenAPI: the API contract is available at `/openapi.json`.
- Screenplay Pattern: actors use abilities, perform tasks, and ask questions.
- Provider boundary: a Calculator-owned gateway composes one scenario-scoped provider/Actor; the
  full suite statically selects the hand-baked v0.3.0 adapter.
- Bounded portability proof: dedicated REST/conformance specs also exercise a small independent
  Promise-native adapter without changing the browser/BDD provider or adding a runtime dependency.
- ISTQB techniques where useful: equivalence partitioning, boundary values, decision-table thinking, and risk-based UI coverage.

## Project Layout

```text
public/
  index.html              Static calculator page.
  styles.css              Restrained responsive UI styling.

src/
  apidocs/                Deterministic static API reference renderer and typed seam.
  calculatorContracts.ts  Shared REST request/response types.
  calculatorDomain.ts     Pure calculator rules, validation, and finite-result guard.
  calculatorHttpServer.ts HTTP adapter, URL/error guards, and static asset serving.
  environment.ts          Typed process environment model.
  openApiDocument.ts      Hand-written OpenAPI document.
  parsePort.ts            Strict full-string TCP port parser shared by server and Playwright config.
  startServer.ts          Application entry point.
  uiController.ts         Browser-side controller (`idle`/`pending`/`success`/`error` state machine).

features/
  calculator-api.feature  BDD examples for the REST API.
  calculator-ui.feature   BDD examples for the browser workflow.

scripts/
  check-api-docs.mjs            Drift, domain-example, schema-anchor and self-containment gate.
  check-dependency-audit.mjs    Fail-closed lockfile audit validator (`npm run audit:ci`).
  check-screenplay-boundary.mjs Import, gateway and split REST/browser fixture boundary guard.
  check-screenplay-provider.mjs Immutable v0.3.0 provider pin and CI container digest guard.
  generate-api-docs.mjs         Writes `docs-site/index.html` and `docs-site/openapi.json`.

tests/
  api.spec.ts                  REST integration, overflow 422, contract-drift and API-doc checks.
  contractScripts.spec.ts      Fail-closed negative controls for all five scripts and workflows.
  domain.spec.ts               Unit tests over pure calculator rules and overflow guards.
  parsePort.spec.ts            Table-driven strict port parser tests.
  serverLifecycle.spec.ts      Server bind/close, malformed-URL 400 and cwd-independent asset tests.
  uiController.spec.ts         Browser controller tests (fetch errors, blank/zero/decimal input,
                               idle/pending/aria-busy/reset state machine and stale-response guard).
  calculatorFixtures.ts        Split REST (`{ request }`) and browser (`{ page }`) BDD fixtures.
  calculator*.ts               Screenplay tasks, interactions, questions, and steps.
  calculatorProvider*.spec.ts  Dual-provider conformance and bounded REST proof.
  screenplay*.ts               Playwright-to-Screenplay abilities/adapters.
  screenplay/                  Calculator seam, provider gateway, and two provider adapters.
```

## Prerequisites

- Node.js 20 or newer (`"engines": { "node": ">=20" }`); `.nvmrc` pins active Node `24` LTS, and
  CI verifies both Node `20` and Node `24`.

The provider is pinned to the immutable public v0.3.0 release artefact, as recorded in
[ADR 0002](./docs/adr/0002-consume-screenplay-provider-via-pinned-release.md):

```json
"hand-baked-screenplay-pattern": "https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/releases/download/v0.3.0/hand-baked-screenplay-pattern-0.3.0.tgz"
```

Published SHA-256:
`ac5bd1f6d9bddf95c9a42f99f05f093c7875b1835ecd3ae0d5ca2385e810c36d`.
The lockfile also records npm's SHA-512 integrity. `npm run check:screenplay-provider` fails if the
manifest, lockfile, workflows, README, or ADR evidence drifts from this approved pin.

No provider checkout, build, token, or runtime registry lookup is required.

## Install

Install this project from its own checkout:

```bash
npm ci
```

This repository keeps npm's cache local through `.npmrc` so installs do not rely
on a global cache location.

Provider changes are developed and gated in the provider repository. Calculator adopts one only
after a new immutable release and digest have been reviewed; do not commit a local `file:` override,
branch URL, `npm link`, or provider-checkout workflow step here. A disposable experiment may use a
locally packed candidate, but restore the approved manifest and lockfile before citing verification.

## Public-readiness status

This repository was made public on 2026-07-14. The
[2026-07-14 public-readiness audit](./docs/audits/2026-07-14_public-readiness.md) records the
evidence and owner decisions that preceded the change; its Publication Runbook's post-change
checks (anonymous clone and `npm run verify`, dependency/licence visibility, the `main` ruleset,
and secret scanning/push protection) were completed and verified at publication time.

## Run The Application

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:3100
```

Useful endpoints:

```text
GET  /health
GET  /openapi.json
POST /api/calculations
```

Example request:

```bash
curl -X POST http://127.0.0.1:3100/api/calculations \
  -H "content-type: application/json" \
  -d "{\"leftOperand\":8,\"operator\":\"multiply\",\"rightOperand\":6}"
```

## Live API reference

A published, static rendering of the API contract is at
**<https://neocognitus70.github.io/calculator-screenplay-bdd/>**.

It is a **static reference generated from the committed contract** (`src/openApiDocument.ts`) — it is
**not** a running service and does **not** call `/health` or `/api/calculations`. The raw document is
exposed beside it as `openapi.json`. The page is self-contained (inline CSS only, no external assets
or CDN) and is produced deterministically by `renderApiReference()` (`src/apidocs/`);
`npm run docs:api` builds and writes `docs-site/`, and `npm run check:api-docs` fails if the reference
drifts from the contract, is non-deterministic, or would load an external asset. The `Pages` workflow
publishes it on pushes to `main` after the build and that check pass; the drift check also runs inside
`npm run verify`.

## Test And Verify

```bash
npm run check:screenplay-provider
npm run check:screenplay-boundary
npm run audit:ci
npm run typecheck
npm run build
npm run test:unit
npm run test:bdd
npm run test:provider-contract
npm run verify
```

`npm run audit:ci` validates lockfile-only production (`--omit=dev`, zero vulnerabilities) and full
(`0` high/critical) npm audit reports fail-closed; see
[docs/dependency-audit-policy.md](./docs/dependency-audit-policy.md) and the weekly
[Dependency audit workflow](./.github/workflows/dependency-audit.yml).

`npm run test:bdd` generates Playwright tests from the Gherkin files under
`features/.features-gen/`. Generated files are ignored because the source of
truth is the feature text plus the step definitions.

`tests/calculatorProviderConformance.spec.ts` registers the provider package's exported semantic
cases against both Calculator adapters. `tests/calculatorProviderContract.spec.ts` runs one bounded
REST profile through both adapters and compares required observations. These are ordinary
specs isolated in the named `provider-contract` Playwright project; the alternate provider is never
selected by the BDD fixture or browser lane.

`npm run test:provider-contract` runs its 9 checks. `npm run verify` runs that profile once, then the
remaining 58 unit/API/BDD tests (54 `unit-and-api` + 4 `bdd`, 67 checks total); `npm test`
deliberately selects only those remaining projects so the provider proof is not duplicated. The CI
`[20, 24]` matrix runs the same `npm run verify` command under both Node 20 (required by Ruleset
`18941252`) and Node 24 LTS.

The executable scope lives in `tests/screenplay/providerContractProfile.ts`: exactly two providers,
the accepted-multiplication and rejected-division-by-zero REST cases, their required semantics, and
the protected Calculator descriptions. See [ADR 0003](./docs/adr/0003-bound-provider-portability-proof.md)
for the decision and limits. This is not runtime hot-switching: native provider objects are never
mixed, the alternate never enters browser/BDD, and report bytes, timestamps, screenshots and
feature parity are explicit non-goals.

Playwright is configured with `screenshot: 'on'`, so browser-backed tests (`uiController.spec.ts`
and `features/calculator-ui.feature`) record screenshots even when they pass. Because
`features/calculator-api.feature` uses the dedicated `calculatorRestScenario` (`{ request }`)
fixture, pure REST BDD scenarios never launch Chromium or emit blank screenshots. Always-on browser
screenshots are intentional for this small pedagogical project: they make it easier to inspect what
the Screenplay actor saw, connect Gherkin scenarios to visible UI behaviour, and discuss test
evidence with people learning the pattern.

For a larger test project, change this setting to `only-on-failure` or remove it.
Always-on screenshots increase storage use, slow report handling, and can make
test artifacts noisy once the suite grows substantially.

## Screenplay Guide

Read [SCREENPLAY.md](./SCREENPLAY.md) for the Screenplay architecture used by
this project and how the core primitives map to the calculator examples.

For deeper pedagogical notes, start with
[Screenplay Flow Through The System Under Test](./docs/screenplay-flow-through-the-sut.md).

For a map of how the repository and its Playwright + `playwright-bdd` toolchain
fit together, see
[Project Structure and Test Architecture](./docs/project-structure-and-test-architecture.md).

Architecture decisions are indexed in [docs/adr/README.md](./docs/adr/README.md).

## Licence

[Apache License 2.0](./LICENSE) — © 2026 Gary Brooks.

This licence covers the original calculator application, tests, and documentation in this
repository. The
[`hand-baked-screenplay-pattern`](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern)
provider is an independently licensed Apache-2.0 project; its own
[`LICENSE`](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/blob/main/LICENSE)
remains authoritative. Consuming its immutable release artefact does not vendor or relicense that
repository. Other dependencies retain their respective terms.

## Change History

Notable changes are recorded in [CHANGELOG.md](./CHANGELOG.md); outstanding work and risks live
in [docs/backlog.md](./docs/backlog.md).
