# Phase 2: Repository Controls And CI

- Phase ID: `phase-2-repository-controls-and-ci`
- Plan status: `completed`
- Plan ref: `docs/plan/source-control/github-collaboration-and-integration-flow/github-collaboration-and-integration-flow-roadmap.md`
- Phase revision: `1`
- Owner: `repository-policy-and-ci-owner`
- Predecessor phase: `phase-1-knowledge-and-operating-model`
- Successor phase: `phase-3-github-organization-and-teams`
- Canonical state ref:
  `.collab/memory/github-collaboration-operations/phases/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Project the accepted operating model into repository instructions, branch
governance, ownership/review metadata, and Woodpecker event filters.

## Entry Gate

Phase 1 knowledge/reference artifacts are accepted at unchanged digests and the
provider still reports the selected repository and CI owner.

## Inputs And Evidence

Use Phase 1 outputs, AGENTS routing rules, branch governance, current PR
template, Woodpecker workflows and validator, required-check manifest, and
official Woodpecker condition syntax.

## Owned Scope

- `AGENTS.md` routing additions.
- Source-control and branch-operation governance flow and branch target changes.
- Source-control plan routing.
- `.github/CODEOWNERS` and pull-request template.
- Category workflow and main-smoke event filters plus their validator.

## Non-Scope

No command changes inside CI validation, application code, deployment profile,
GitHub provider settings, team creation, branch creation, or merge.

## Allowed Task Kinds

Bounded policy/config edits, local validation, provider CLI lint, and correction.

## Execution Contract

PR validation runs for targets `integration` and `main`; full push validation
runs only on `main`; main smoke runs only for `main` push or explicit manual
execution. CODEOWNERS references only the declared teams.

## Observation

Capture each changed policy path, before/after event condition, referenced team
slug, exact candidate tree, validation command and result, missing provider
lint capability, and any drift in required-check identities.

## Completion Contract

Instructions, governance, ownership, PR evidence, CI trigger syntax, and
validator expectations agree. Targeted and wider checks pass on the exact tree.

## Stop Conditions

Stop on unsupported Woodpecker syntax, changed required checks, a trigger that
skips promotion PR validation, accidental deployment from `integration`, or
unrelated CI command drift.

## HITL Conditions

Require user direction for removing a required check, changing deployment
commands, or choosing a different long-lived branch.

## Worker Settlement

The task-root writer owns all declared paths. The validation role remains
read-only; no child or competing PR is created.

## Validation

Run `npm run ci:validate`, Woodpecker CLI lint when available, knowledge and
reference fitness, loop checks, `npm run fitness`, and `npm run typecheck`.

## Retry And Replan

Fingerprint by workflow path, condition block, expected event/branch matrix,
and validator output. Two unchanged failures route to replan.

## Blocked External Policy

Missing local Woodpecker CLI records a limitation; deterministic repository
validation and official syntax remain required.

## Transition And Successor

Activate Phase 3 only after the candidate tree and validation evidence are
digest-bound and provider targets are reread.

## Rollback

Revert the repository policy commit through review; never reset or discard the
worktree.

## Evidence

Retain before/after event matrices, candidate tree digest, validation output,
and transition receipt.

## Outputs

Produce aligned repository policies, CI filters, validation evidence, and
accepted Phase 2 candidate.
