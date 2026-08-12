# Phase 0: Baseline And Compatibility

- Phase ID: `phase-0-baseline-and-compatibility`
- Plan status: `completed`
- Plan ref: `docs/plan/knowledge/knowledge-projection-contextualization/knowledge-projection-contextualization-roadmap.md`
- Phase revision: `1`
- Owner: `knowledge-projection-publication-owner`
- Predecessor phase: `none`
- Successor phase: `phase-1-projection-knowledge-and-governance`
- Canonical state ref:
  `.collab/memory/knowledge-projection-contextualization/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Freeze the predecessor candidate, current gaps, target layer model, compatibility
decision, and writer ownership before changing contracts.

## Entry Gate

The predecessor adoption record is readable; shared-worktree settlement binds
every dirty path to one writer; active peer runs either declare disjoint scope
or release current-checkout ownership.

## Inputs And Evidence

Use the predecessor roadmap, gap inventory, adoption record,
`knowledge-context/v2`, knowledge governance/hooks, project/reference
placement rules, Git snapshot, Orca ownership replies, and settlement report.

## Owned Scope

- This roadmap and its phase contracts.
- `current-state-and-target-architecture.md`.
- Canonical phase state and transition evidence outside tracked plans.

## Non-Scope

No schema, checker, reusable-knowledge, reference, runtime, provider, or hard
gate changes.

## Allowed Task Kinds

Read-only inspection, plan writing, settlement, and transition validation.

## Execution Contract

One writer records exact boundaries and compatibility. Read-only reviewers may
inspect after the plan checkpoint but may not modify competing plan documents.

## Observation

Capture HEAD, dirty digest, predecessor fingerprint, owner dispositions,
contract kinds, overlapping meanings, missing fields, and migration risks.

## Completion Contract

The roadmap, every executable phase contract, and target analysis exist; v1/v2
preservation and new sibling record kinds are explicit; no source mutation has
started before these documents.

## Stop Conditions

Stop on unresolved dirty ownership, changed predecessor fingerprint, missing
phase contracts, or a compatibility decision that silently changes v2.

## HITL Conditions

Require user direction if another writer retains overlapping paths or if the
new design requires breaking a currently adopted record.

## Worker Settlement

No parallel writer is permitted. Read-only workers must settle before the
phase transition.

## Validation

Run Markdown format/link checks and the phase-plan document checker.

## Retry And Replan

Fingerprint by baseline HEAD + dirty digest + predecessor fingerprint + plan
revision. A repeated ownership conflict routes to HITL rather than a new writer.

## Blocked External Policy

Reassess only when a peer-run disposition or Git snapshot digest changes.

## Transition And Successor

Activate Phase 1 only from a digest-bound completion record after planning
artifacts and ownership settlement pass.

## Rollback

Supersede this planning slice without changing the predecessor candidate.

## Evidence

Retain the settlement input/report, owner messages, plan document digests, and
phase-plan validation result.

## Outputs

Produce the selected roadmap, four phase contracts, target architecture record,
and Phase 0 transition record.
