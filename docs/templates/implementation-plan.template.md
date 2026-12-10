---
version: 1
created: YYYY-MM-DDTHH:MMZ
updated: YYYY-MM-DDTHH:MMZ
project: calculator-screenplay-bdd
type: implementation-plan
item: item-reference
status: proposed
approved: in-progress
delivered: pending
language: en-GB
---

<!--
Copy to docs/implementation-plans/YYYY-MM-DD_item-description.md.
Replace prompts and timestamps. Use UTC and en-GB. Remove this note.
Index each version in _index.md. Update its row and bump the index version
on transitions. Preserve the approved design and append evidence.

The defaults describe presentation. Start a draft with both milestones pending.
Record each separately as pending, in-progress or a quoted achievement date.
After approval set status to approved, add approved-by and merge-authority,
and commit the plan and index before implementation. At start set status and
delivered to in-progress. On verified integration set status to implemented,
date delivery and add delivered-by, pull-request and merge-commit as applicable.

Pause on blocked, deferred, rejected, cancelled or superseded. Keep earned
dates, reset inactive undated milestones to pending and record the reason.
For a material revision preserve v1, create an adjacent _v2.md, increment
version, explain changes, reset approval and delivery and seek fresh approval.
Set superseded-by on the old file and supersedes on the new one using exact
adjacent filenames. Link both ways in prose. Check both links and the latest
decision before proceeding. A replacement inherits no permission.
-->

# Item and proposed change

Read the [workflow](../../README.md#development-workflow) and [backlog](../backlog.md).

## Goal and evidence

  - What owner decision permits reopening this work?
  - What was observed, on which revision, and what remains uncertain?
  - Which outcomes are required and what stays outside scope?

## Design and sequence

Describe current behaviour, options, trade-offs, risks, trust boundaries and
the chosen approach. Identify specification and decision changes first.
List ordered edits by path, prerequisites, pins, dependencies and stop points.

Read the [provider decisions](../../docs/adr/README.md) in order, especially the [release
pin](../../docs/adr/0002-consume-screenplay-provider-via-pinned-release.md) and [bounded
proof](../../docs/adr/0003-bound-provider-portability-proof.md). Use the
[architecture](../../docs/project-structure-and-test-architecture.md) and [closure
log](../../docs/implementation-logs/2026-08-19_cal-22-25-provider-switching-closeout.md) for
context.

## Verification and rollback

Use Node 20 and the locked Playwright browsers. Run `npm ci`, `npm run verify` and `npm run
docs:api`. Check the immutable provider, import boundary, types, build and API reference.
Expect nine dual-provider checks and 42 remaining tests. Verify the [Pages
build](../../.github/workflows/pages.yml), deployed commit and live API links on main.

Name expected counts, a failing control, recovery, evidence locations and
unavailable checks. Explain withdrawal or a reviewed revert, retained history
and how to verify recovery.

## Owner decisions

  - Which scope and alternative do you recommend, and why?
  - Which checks, risks and rollback does the owner accept?
  - Who may implement, publish and decide each merge?

Present the complete indexed version. Wait for explicit approval. Record
the date, identity, exact version, scope and decision. Keep private wording
with the maintainer and an authorised summary here. Recheck on resume,
each loop and before delegation. Stop and record any missing authority.

## Outcome

Append actual changes, decisions, deviations, remaining work and handover.
Link logs, draft reviews, integration commits, dates, checks and publication
evidence. Record failures and skips. Explain missing fields. Update the index.
