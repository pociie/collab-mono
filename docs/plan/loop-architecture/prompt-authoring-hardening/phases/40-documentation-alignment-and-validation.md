# Phase 40 — Documentation Alignment And Validation

- Phase ID: `prompt-authoring-phase-40-docs-validation`
- Plan status: `planned`
- Plan ref: `docs/plan/loop-architecture/prompt-authoring-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-prompting-end-to-end-owner`
- Predecessor phase: `prompt-authoring-phase-30-evaluation-checker`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/loop-prompting-end-to-end/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Align the prompt-execution explanation with current Composition source and
produce bounded validation evidence for delivery.

## Entry Gate

- Phase 30 has a digest-bound accepted suite/checker handoff;
- current `composition.json` remains unchanged from the bound source or has
  been reassessed by its native owner;
- formatting, link, Composition, and repository-fitness tools are available.

## Inputs And Evidence

- accepted Phase 30 checker and suite;
- current `composition.json` stage and activation records;
- v2 input schemas and examples.

## Owned Scope

- current prompt-execution detail and authoring navigation;
- exact changed-file validation and candidate handoff;
- classification of unrelated baseline failures.

## Non-Scope

- correcting unrelated research-topology, application, or other artifact
  failures;
- generated registry refresh by a non-integration writer;
- integration, publication, acceptance, or settlement effects.

## Allowed Task Kinds

- `documentation_alignment`: correct v1/stage/topology prose drift;
- `focused_validation`: run exact source and documentation checks;
- `wider_validation`: run repository fitness without repairing unrelated
  failures;
- `candidate_handoff`: bind commit/tree and residual risk.

## Execution Contract

1. Replace v1 and seven-stage explanations with the current v2, ten-stage
   reading.
2. Explain the requirement-context, mode-reasoning, work-pattern,
   topology-requirement, and Subject-binding boundaries.
3. Run the focused input-contract checker and its mutation tests.
4. Run Composition checks, documentation formatting/link checks when
   available, and repository fitness proportionate to the changed paths.

Every validation must name the exact candidate or working-tree digest. A
passing checker proves only its declared boundary; unrelated failures are
preserved rather than absorbed into this phase.

## Observation

Observe stage ids, mode-level and topology-level activation intersections,
v2 link targets, scoped format/link results, focused test receipts, repository
fitness, changed paths, candidate commit/tree, review, and settlement state.

## Completion Contract

- documentation names ten descriptor-derived stages and correct mode-specific
  activation subsets;
- all focused checks pass;
- wider fitness either passes or reports a pre-existing/unrelated failure with
  exact evidence;
- `git diff --check` passes;
- changed paths remain inside the roadmap scope.
  Passing checks proves source and evaluation consistency only. It does not
  prove runtime production, prompt interpretation correctness, provider
  availability, execution permission, user acceptance, integration, or
  settlement.

## Stop Conditions

Stop before editing generated fan-in registries or application code. Record
any required integration-owner refresh as an unexecuted follow-up.

## HITL Conditions

Require owner direction for a source-semantic conflict, scope expansion,
privacy exception, destructive recovery, acceptance conflict, or exhausted
retry/rejection limit.

## Worker Settlement

The source writer retains the scoped claim until an independent reviewer and
integration owner dispose the candidate. External terminals, stale ownership,
unknown release state, or a different active phase block settlement.

## Validation

Run the prompt-contract checker, mutation tests, Composition conformance,
scoped Prettier and strict link checks, `git diff --check`, and repository
fitness. Record the unrelated research-topology baseline failure separately if
its unchanged source still lacks `operationQualification`.

## Retry And Replan

Allow at most two corrections per changed format, link, schema, semantic, or
fitness fingerprint. Do not retry an unchanged unrelated baseline failure.

## Blocked External Policy

For integration, registry refresh, reviewer, or external tooling blockers,
record owner, exact digest, wake condition, and earliest reassessment owner.
Unchanged blockers create no substitute acceptance.

## Transition And Successor

There is no executable successor phase. Completion requires a digest-bound
transition that identifies the candidate commit/tree, independent acceptance,
integration disposition, and settled scoped claim.

## Rollback

Keep the base checkpoint and bounded commit. Use Git's normal three-way
machinery to reject or supersede this candidate without reverting unrelated
work or rewriting the dirty parent worktree.

## Evidence

- aligned execution and authoring documentation digests;
- focused checker/test/format/link/diff receipts;
- repository-fitness result with baseline failure classification;
- exact candidate commit/tree and review/integration disposition.

## Outputs

- final bounded source candidate;
- validation summary and residual-risk record;
- integration-owner handoff for generated registry refresh if required;
- terminal transition or typed blocker record.
