# Phase 0: Baseline And Requirements

- Phase ID: `phase-0-baseline-and-requirements`
- Plan status: `completed`
- Plan ref: `docs/plan/source-control/github-collaboration-and-integration-flow/github-collaboration-and-integration-flow-roadmap.md`
- Phase revision: `1`
- Owner: `repository-and-organization-administrator`
- Predecessor phase: `none`
- Successor phase: `phase-1-knowledge-and-operating-model`
- Canonical state ref:
  `.collab/memory/github-collaboration-operations/phases/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Freeze the repository, GitHub, Git, Orca, work-history, organization, team,
branch, review, and CI baseline and turn observed gaps into bounded requirements.

## Entry Gate

The integration checkout is clean, remote identity and `main` resolve exactly,
shared-worktree settlement is accepted, and all inspection is read-only.

## Inputs And Evidence

Use Git/Orca inventories, GitHub API and CLI observations, recent PR and issue
metadata, Woodpecker manifests/statuses, source-control governance, knowledge
policy, and official GitHub/Git/Woodpecker documentation.

## Owned Scope

- This roadmap and every executable phase contract.
- Sanitized baseline findings and requirements.
- Canonical phase state and transition evidence outside tracked plans.

## Non-Scope

No source, provider, organization, team, repository, branch, or CI mutation.

## Allowed Task Kinds

Read-only inspection, source research, plan writing, preflight, settlement, and
transition validation.

## Execution Contract

One writer records the plan after a dedicated Orca worktree is selected. Live
state is summarized without retaining credentials, terminal transcripts,
mutable handles, or private runtime payloads.

## Observation

Capture the exact Git base, worktree inventory, Orca lifecycle summary,
provider organization/repository/team/plan facts, recent PR/check history, and
current CI event matrix with their observation timestamps and limitations.

## Completion Contract

The exact base, current capability limitations, CI cost signal, role/review
gap, branch/worktree drift, requirements, roadmap, and all phase contracts are
recorded. Phase 1 is selected only through a digest-bound transition.

## Stop Conditions

Stop on dirty ownership ambiguity, changed remote `main`, missing organization
admin permission, sensitive content, or conflicting owner documents.

## HITL Conditions

Require user direction for a different organization/repository, paid-plan
purchase, user invitation, destructive cleanup, or permission revocation.

## Worker Settlement

No parallel writer is used. The task-root worktree remains the only source
writer and the main checkout retains integration availability.

## Validation

Run worktree settlement, shared-worktree preflight, and Markdown/link checks.

## Retry And Replan

Fingerprint by base commit, dirty digest, repository id, organization role,
provider-plan observation, and CI manifest digest. Unchanged access or plan
blockers route to limitation or HITL, not repeated mutation.

## Blocked External Policy

Reassess only when GitHub plan, membership, permission, or target revision
changes.

## Transition And Successor

Activate Phase 1 only after baseline and plan digests are recorded and the
dedicated worktree actual HEAD matches the selected base.

## Rollback

Supersede the plan without changing Git or GitHub state.

## Evidence

Retain sanitized observations, preflight and settlement reports, plan digests,
and the Phase 0 transition under the canonical state ref.

## Outputs

Produce the selected roadmap, five phase contracts, baseline requirements, and
Phase 0 completion record.
