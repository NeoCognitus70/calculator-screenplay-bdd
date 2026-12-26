# Project Structure and Test Architecture

This note explains how the calculator project is laid out and how its
Playwright + `playwright-bdd` test toolchain fits together. It is a map for
anyone reading the repository for the first time; for the *why* of the
Screenplay style itself, read
[Screenplay Flow Through The System Under Test](./screenplay-flow-through-the-sut.md).

Every structural claim below is taken from `playwright.config.ts`,
`package.json`, `.nvmrc`, and `.github/workflows/*.yml`; if those files change,
update this note.

## Directory layout

```text
public/      Static browser UI (index.html, styles.css) served by the HTTP adapter.
src/         The system under test (SUT): domain, HTTP server, port parser, API docs renderer, UI controller.
features/    Gherkin .feature files (business-readable BDD examples).
tests/       Two distinct kinds of test code (see below).
docs/        Architecture notes, Screenplay flow guide, ADRs, audit policy, plans, logs, walkthroughs and backlog.
scripts/     Deterministic provider, boundary, API-doc and dependency-audit guard/generation scripts.
.nvmrc       Explicit Node 24 LTS pin used locally and by Pages/audit workflows.
```

### `src/` - the system under test

The application is a small, dependency-free calculator:

- `calculatorDomain.ts` holds pure rules, request validation, and the finite-result overflow guard
  (`UnsupportedCalculationError` -> HTTP `422`), with zero HTTP or browser dependencies.
- `calculatorContracts.ts` defines shared REST request/response types and operator literals.
- `openApiDocument.ts` holds the hand-written OpenAPI 3.1 contract served verbatim at `/openapi.json`.
- `apidocs/generateApiDocs.ts` and `apidocs/renderApiReference.ts` render the deterministic,
  self-contained static API reference for GitHub Pages, deriving the illustrative `2 + 3 = 5`
  example directly from `calculatorDomain.ts`.
- `calculatorHttpServer.ts` adapts the domain to Node's built-in `http` module, enforces JSON
  content-type (`415`), 10 KiB body cap (`413`), malformed-URL `400`, top-level `500` error
  handling, and serves static assets relative to `import.meta.url` (independent of `process.cwd()`).
- `parsePort.ts` and `environment.ts` share strict full-string TCP port validation (`1..65535`)
  with `playwright.config.ts`.
- `uiController.ts` is the standalone browser controller maintaining the total
  `idle` -> `pending` (`aria-busy="true"`) -> `success` | `error` state machine with monotonic
  submission sequencing so stale responses never overwrite a newer calculation or reset.
- `startServer.ts` is the entry point built and executed by `npm run dev`.

### `features/` - the Gherkin examples

Two feature files describe externally meaningful behaviour:

- `calculator-api.feature` - REST API examples.
- `calculator-ui.feature` - browser-workflow examples.

These contain no selectors or HTTP mechanics; they are the readable top of the
test pyramid. `playwright-bdd` turns them into runnable Playwright specs (see
[bddgen](#how-bddgen-generates-the-bdd-specs) below).

### `tests/` - two kinds of code in one folder

The `tests/` directory holds **two distinct things**, and the Playwright
project split (below) is what keeps them separate:

1. **Plain Playwright spec files (`*.spec.ts`)** - `domain.spec.ts` (pure domain rules and
   overflow rejection), `api.spec.ts` (REST integration, overflow `422`, contract drift and
   derived API reference check), `parsePort.spec.ts` (strict TCP port parsing),
   `serverLifecycle.spec.ts` (bind/close lifecycle, malformed-URL `400`, and cwd-independent
   static asset serving), `contractScripts.spec.ts` (`CAL-C1` fail-closed negative controls for
   all five `scripts/*.mjs` tools and workflow governance), `uiController.spec.ts` (browser-backed
   tests covering fetch aborts, CAL-17 blank/zero/decimal validation, initial `idle`, in-flight
   `pending` + `aria-busy`, reset, and stale-response concurrency), and the bounded
   `calculatorProviderConformance.spec.ts` / `calculatorProviderContract.spec.ts` portability proof.
2. **Screenplay glue for the BDD layer** - `calculatorSteps.ts` (Gherkin step bindings), tasks,
   interactions, and questions (`calculatorTasks.ts`, `calculatorInteractions.ts`,
   `calculatorQuestions.ts`), and Playwright-to-Screenplay adapters (`screenplayApiClient.ts`,
   `screenplayBrowseTheWeb.ts`). `calculatorFixtures.ts` owns split profile-specific BDD fixtures:
   `calculatorRestScenario` (`{ request }`, zero Chromium launch or blank screenshots) and
   `calculatorBrowserScenario` (`{ page }`), preserving `testInfo.error?.stack` on failure.
   `tests/screenplay/` contains the Calculator-owned contracts, static composition gateway,
   hand-baked adapter, and independent Promise-native proof adapter. Because these are not
   `*.spec.ts` files, they are never picked up directly as tests.

## The three Playwright projects

`playwright.config.ts` defines **three** Playwright projects, which is how the
kinds of `tests/` code stay apart:

| Project | `testDir` | What it runs |
|---|---|---|
| `unit-and-api` | `tests` | Ordinary spec files excluding `calculatorProvider*.spec.ts`: `api.spec.ts` (14), `contractScripts.spec.ts` (8), `domain.spec.ts` (7), `parsePort.spec.ts` (13), `serverLifecycle.spec.ts` (4), and browser-backed `uiController.spec.ts` (8) - 54 tests total. |
| `provider-contract` | `tests` | Only the two `calculatorProvider*.spec.ts` files: 8 exported conformance cases plus the 1 shared dual-provider REST profile (9 checks total). |
| `bdd` | `features/.features-gen` | Playwright specs **generated** from the Gherkin features (4 scenarios total): 2 pure-REST scenarios using `calculatorRestScenario` (`{ request }` only, 0 browser screenshots) and 2 browser scenarios using `calculatorBrowserScenario` (`{ page }`, under `devices['Desktop Chrome']`, 2 teaching screenshots). |

Because `unit-and-api` matches only `*.spec.ts`, the Screenplay glue files in
`tests/` are excluded from that project; they reach the runner only via the
generated BDD specs in the `bdd` project.

All three projects share one `webServer`: Playwright starts the calculator once
(`npm run dev`) and waits on `/health`, so every test exercises the same deployed
boundary a real user would reach. `reuseExistingServer` is enabled locally and
disabled in CI.

The npm scripts target the projects and guards directly:

- `npm run audit:ci` -> `scripts/check-dependency-audit.mjs --run` (lockfile-only fail-closed audit).
- `npm run test:unit` -> `--project=unit-and-api` (54 tests).
- `npm run test:bdd` -> `bddgen` then `--project=bdd` (4 scenarios).
- `npm run test:provider-contract` -> the isolated `provider-contract` project (9 checks).
- `npm test` -> `bddgen`, `unit-and-api` and `bdd` only (58 tests).
- `npm run verify` -> `check:screenplay-provider`, `check:screenplay-boundary`, `typecheck`,
  `build`, `check-api-docs`, `test:provider-contract` (9), then `npm test` (58); 67 checks total
  without running either provider spec twice.

## How `bddgen` generates the BDD specs

The `bdd` project does not point at `features/` directly. Instead,
`playwright.config.ts` calls `defineBddConfig({ ... })`, which wires up:

- `features: 'features/**/*.feature'` - the Gherkin source.
- `steps: ['tests/calculatorFixtures.ts', 'tests/calculatorSteps.ts']` - the split profile fixtures
  plus the step definitions binding each Gherkin sentence to Screenplay actors, tasks, and
  questions.
- `outputDir: 'features/.features-gen'` - where generated specs are written.

`npm run bddgen` reads the features and steps and writes runnable Playwright spec
files into `features/.features-gen/`. Generated `calculator-api.feature.spec.js`
requests only `calculatorRestScenario` (never `page`), while
`calculator-ui.feature.spec.js` requests `calculatorBrowserScenario`. The
generated directory is build output and stays git-ignored.

## Putting it together - the test pyramid

```text
domain.spec.ts           unit         pure calculator rules, validation and overflow rejection
parsePort.spec.ts        unit         strict TCP port parsing boundary table
contractScripts.spec.ts  contract     CAL-C1 fail-closed negative controls for all 5 scripts + workflows
serverLifecycle.spec.ts  integration  HTTP server bind/close, malformed-URL 400 and cwd-safe assets
api.spec.ts              integration  REST boundary, 400/413/415/422, version/enum drift, API docs
calculatorProvider*      contract     bounded conformance + dual-provider REST proof (9 checks)
uiController.spec.ts     integration  browser controller errors, input validation, state machine & concurrency
*.feature (via bdd)      acceptance   business-readable API (no browser) + UI Screenplay scenarios
```

## CI, Pages and weekly dependency audit

- `.github/workflows/ci.yml` runs `npm run verify` on every pull request and push to `main` across
  a two-cell Node matrix (`[20, 24]`, keeping Ruleset `18941252` `verify (Node 20)` satisfied while
  also gating Node 24 LTS). Both cells run inside the digest-pinned Playwright 1.61.1 Noble
  container (`mcr.microsoft.com/playwright:v1.61.1-noble@sha256:5b8f294a...`, matched against
  `package-lock.json` by `check-screenplay-provider.mjs`), with a 15-minute job timeout and
  40-character SHA-pinned Node 24 Actions.
- `.github/workflows/pages.yml` builds, checks, and deploys the static API reference on pushes to
  `main` using `.nvmrc` (Node 24), SHA-pinned Actions, explicit job timeouts (`15` / `10` minutes),
  and deploy-only Pages permissions.
- `.github/workflows/dependency-audit.yml` runs Mondays at `06:00 UTC`, on `workflow_dispatch`, and
  on manifest/audit pull requests with `permissions: { contents: read }`, lockfile-only JSON
  capture, fail-closed validation via `scripts/check-dependency-audit.mjs`, `$GITHUB_STEP_SUMMARY`
  reporting, and 7-day `.results/audit/` artefact retention.
