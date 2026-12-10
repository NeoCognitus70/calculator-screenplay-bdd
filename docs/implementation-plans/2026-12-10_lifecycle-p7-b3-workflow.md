---
version: 1
created: 2026-12-09T18:15Z
updated: 2026-12-10T19:58Z
project: calculator-screenplay-bdd
type: implementation-plan
item: LIFECYCLE-P7-B3
status: implemented
approved: "2026-12-10"
approved-by: project owner
merge-authority: owner
delivered: "2026-12-10"
delivered-by: Codex under owner authority
pull-request: https://github.com/NeoCognitus70/calculator-screenplay-bdd/pull/43
merge-commit: 62ae2f55955c62866b768132efc97f41e614ff34
local-edition-created: 2026-12-10T18:41Z
language: en-GB
---

# Calculator Screenplay BDD development workflow · v1

**Goal.** A contributor with this checkout alone can identify the current
decision, obtain approval for a change, verify it and leave a usable handover.

## Starting evidence

At `beca7dd` the [backlog](../backlog.md) and existing decisions were
available. The checkout lacked a plan index and a reusable plan template.
Calculator is closed. Backlog v21 and the terminal handover agree. Preserve the pinned v0.3.0 provider. Runtime switching and later phases need a new owner decision.

Read the [provider decisions](../../docs/adr/README.md) in order, especially the [release pin](../../docs/adr/0002-consume-screenplay-provider-via-pinned-release.md) and [bounded proof](../../docs/adr/0003-bound-provider-portability-proof.md). Use the [architecture](../../docs/project-structure-and-test-architecture.md) and [closure log](../../docs/implementation-logs/2026-08-19_cal-22-25-provider-switching-closeout.md) for context.

## Design and order

  1. Commit this approved local edition and its [index](_index.md) first
     on `codex/lifecycle-p7-b3`. Keep the design date and record when
     this edition was written. The maintainer holds the original decision.
  2. Add five questions to the [README](../../README.md) under Development
     Workflow. Link local authority, approval, verification and handover
     records. A single entry keeps instructions discoverable in a fresh clone.
  3. Add the [plan template](../templates/implementation-plan.template.md).
     Keep logs as historical evidence. A second decision register would
     split authority. Leave code, dependency pins, tests, CI, licences,
     backlog priorities and releases unchanged.
  4. Verify the exact branch tree and submit a draft. The owner decides
     each merge. After integration repeat acceptance on main and record
     the revision, results, publication where applicable and any gaps
     here and in the index through review. Preserve the existing project state.

## Acceptance

  - Export the Git tree alone. Resolve the workflow links by exact case,
    check anchors, metadata, privacy, unchanged implementation and
    `git diff --check`. Separately remove the heading and break the index
    link. Require both failures and recovery when restored.
  - Rehearse a proposal, reciprocal replacement and broken reverse link.
    Missing, withdrawn or superseded approval must stop new, resumed and
    delegated edits. Identify manual exercises and their limits.
  - Inspect the [CI jobs](../../.github/workflows/ci.yml), evidence and skips.
    Use Node 20 and the locked Playwright browsers. Run `npm ci`, `npm run verify` and `npm run docs:api`. Check the immutable provider, import boundary, types, build and API reference. Expect nine dual-provider checks and 42 remaining tests. Verify the [Pages build](../../.github/workflows/pages.yml), deployed commit and live API links on main.

## Decisions and authority

On 10 December 2026 the project owner approved version 1 of this design.
This public edition records the decisions by role. Approval is limited to
the documentation above, scoped commits, publication and draft review.

  - **Location.** Use one README route and a local index. Avoid a dependency
    on another checkout or a second list of plans.
  - **Scope.** Document the existing state. Reopening product work needs
    its own decision.
  - **Review.** Keep the merge with the owner. Return for fresh approval
    if the design changes materially.

## Rollback

Withdraw an unmerged draft. After integration propose a reviewed revert,
retain the decision history, repair navigation and repeat affected checks.
Warn the maintainer if a previously recorded adoption becomes invalid.

## Outcome

Verified on 10 December 2026. The owner authorised the merge of
[PR 43](https://github.com/NeoCognitus70/calculator-screenplay-bdd/pull/43). It merged at 19:52:45 UTC. The integrated tree
matched the reviewed head `4ccd1e0` exactly. The [main checks](https://github.com/NeoCognitus70/calculator-screenplay-bdd/actions/runs/48633345283) passed.

  - **Scope.** The approved plan and index preceded guidance. Only four
    documentation files changed. The public decision above summarises the
    approved scope by role. The maintainer retains the original wording.
  - **Navigation.** The merged export resolved 34 references with exact case
    and anchors. Removing the heading or breaking the index link failed.
    Restoration passed. Tracked files stayed unchanged in the test exports.
  - **Authority rehearsal.** On the identical reviewed tree, fixtures covered
    a proposal, a reciprocal replacement and rejection of a broken reverse
    link. Missing, withdrawn and superseded authority stopped simulated
    starts, resumes, loops and delegation. This tested the written procedure
    using examples. No autonomous agent run was exercised.
  - **Calculator.** Node 20.20.2 and npm 11.19.1 passed a fresh install,
    verification (20.140 s) and API generation. Local and hosted verification
    passed nine provider checks and 42 remaining tests. The hosted failure
    upload was skipped as expected. The release and boundary checks passed.
  - **Publication.** The [Pages run](https://github.com/NeoCognitus70/calculator-screenplay-bdd/actions/runs/48633345409)
    published the merged revision in deployment `8452348976`. The
    [live reference](https://neocognitus70.github.io/calculator-screenplay-bdd/)
    and its OpenAPI document returned HTTP 200 and matched local files byte
    for byte. Calculator remains closed.

The owner decides the separate review of this record. Recheck links after
integration and preserve this evidence if later work changes the site or checks.
