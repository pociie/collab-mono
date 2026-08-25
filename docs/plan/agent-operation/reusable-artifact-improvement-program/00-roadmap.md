# Reusable Artifact Improvement Program Roadmap

- Plan ID: `reusable-artifact-improvement-program`
- Plan status: `planned`
- Owner: `loop-architecture-and-reusable-artifact-portfolio-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Planning base: `37832c842aeaf867785b958259a422456c2cbaba`
- Canonical state namespace: `.collab/memory/reusable-artifact-improvement-program/`
- Authority effect: `none`

## Objective

Establish a responsibility-based, scope-aware, evidence-driven lifecycle for
reusable artifacts under `artifacts/**`. Make every promotion-eligible unit
discoverable by stable identity, connect it to consumers and validation,
qualify external Skills, tools, and MCP surfaces, automate bounded inventory
and assessment, and prove framework, team, and personal-safe reuse before any
strict control promotion.

This roadmap records ordering and durable planning decisions only. It does not
select a phase, record mutable execution status, install external capability,
or integrate the pre-existing loop-scope candidate. Phase state, attempts,
workers, blockers, validation, settlement, and transitions belong in the
canonical state namespace.

## Immutable Planning Inputs

- existing component responsibility and composition-improvement contracts;
- current `artifacts/{loop-architecture,agent-loop,agents,knowledge}` source
  responsibilities;
- loop-scope hierarchy candidate commit
  `51a56c2df5f3288510031ceec3ae679245518313`;
- plan-realization and context-tool-memory changes observed in the parent
  checkout at planning time, which remain separately owned and must be
  re-observed during Phase 00;
- primary external sources recorded in
  `knowledge:operation:reusable-artifact-lifecycle-capability-admission`.

An immutable input is comparison evidence, not an acceptance or integration
decision.

## Phase Sequence

| Order | Phase                                             | Contract                                                                                                              | Plan status |
| ----: | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------- |
|    00 | settlement, baseline, and adoption reconciliation | [00-settlement-baseline-and-adoption-reconciliation.md](phases/00-settlement-baseline-and-adoption-reconciliation.md) | planned     |
|    10 | taxonomy, responsibility cards, and inventory     | [10-taxonomy-responsibility-cards-and-inventory.md](phases/10-taxonomy-responsibility-cards-and-inventory.md)         | planned     |
|    20 | assessment and external capability admission      | [20-assessment-and-external-capability-admission.md](phases/20-assessment-and-external-capability-admission.md)       | planned     |
|    30 | scope pilots, automation, and observability       | [30-scope-pilots-automation-and-observability.md](phases/30-scope-pilots-automation-and-observability.md)             | planned     |
|    40 | validation, migration, promotion, and rollout     | [40-validation-migration-promotion-and-rollout.md](phases/40-validation-migration-promotion-and-rollout.md)           | planned     |

Only a digest-bound owner decision may select Phase 00. Only an accepted
transition bound to the exact phase revision may select a successor.

## Program Decisions

- The assessment unit is one stable responsibility, not one arbitrary file or
  directory.
- Existing component responsibility classes remain the base vocabulary;
  tool, MCP, context, memory, prompt, capability-package, and template types
  are specializations or additive classes with explicit ownership.
- Framework, team, personal template, and runtime instance are separate
  scopes. Child scope may narrow but never widen parent authority.
- Inventory, assessment, and generated views begin report-only.
- Reuse, composition, and improvement are evaluated before external adoption
  or internal creation.
- External discovery, qualification, binding, execution, and effect acceptance
  are separate decisions.
- Registry presence, use count, agent agreement, or a metric improvement does
  not prove safety, generality, acceptance, or promotion.
- Prompt bodies, transcripts, private reasoning, credentials, live handles,
  personal state, and mutable runtime facts remain outside tracked reusable
  source.

## Program-Wide Invariants

- Every executable phase has one separate phase contract.
- At most one phase is selected in canonical runtime state.
- Every task binds phase id, phase revision, exact target, output contract, and
  work or retry fingerprint.
- Current inventory and governing digests are re-read before each phase.
- No source mutation begins in an unsettled shared checkout.
- Mandatory ownership, authority, privacy, security, provenance,
  compatibility, and recovery gates are non-compensatory.
- Assessment and telemetry have `authorityEffect: none` and cannot promote
  their own subjects.
- Generated registry views have one machine-readable owner and are never
  hand-maintained as parallel truth.
- External candidates are pinned or digest-bound, least-privilege, observable,
  reversible, and replaceable before operating adoption.
- Metrics aggregate by component and scope, never by person, user, prompt,
  worker, Task, Run, worktree, branch, or commit identity.
- An unchanged blocker or rejected fingerprint does not create equivalent new
  work after the bounded retry policy closes.

## Expected Source Outcomes

- reusable-artifact governance and responsibility-card contract;
- extended component and scope vocabulary without duplicate owners;
- complete source inventory and typed relationship graph;
- generated component, owner, consumer, capability, validation, and retirement
  views;
- assessment, external-candidate, and reuse-observation schemas, examples,
  checkers, negative fixtures, and tests;
- capability-gap registry and adopt/wrap/build decisions;
- framework, team, personal-safe, tool/MCP, context, and memory pilot evidence;
- inventory, qualification, registry-generation, and observation tooling;
- migration, grandfathering, rollback, supersession, retirement, and control-
  promotion records.

## Roadmap Completion Contract

The program is complete only when:

- every phase is completed or explicitly superseded and no phase remains
  selected;
- every promotion-eligible reusable unit is classified, owned, versioned,
  consumer-linked, validation-linked, and retirement-aware;
- broken refs, unexplained duplicate responsibilities, and unresolved strict
  owner gaps are zero or explicitly grandfathered with expiry;
- external capability candidates have provenance, effect, privacy,
  compatibility, fallback, and retirement dispositions;
- representative framework, team, personal-safe, unavailable-capability,
  drift, failure, and recovery pilots are independently accepted;
- generated views match the exact source inventory revision;
- strict controls, if any, have migration, runtime parity, false-positive and
  false-negative review, rollback, independent acceptance, and a lifecycle
  transition;
- all workers, child worktrees, integration effects, and retained resources are
  settled.

Completion does not mean that every reusable candidate is promoted. A valid
terminal outcome may retain a task-specific artifact, reject an external
candidate, or retire an existing component.

## Global Stop Conditions

- parent checkout, candidate contribution, or worktree ownership is unsettled;
- a governing contract or integration target changes without reassessment;
- scope, owner, authority, privacy, security, provenance, compatibility, or
  recovery is unavailable for a material decision;
- source changes would overwrite concurrent plan-realization or context-tool-
  memory work;
- a new component duplicates a stable responsibility without a migration or
  supersession decision;
- a tool or MCP effect cannot be bounded and reconciled;
- runtime-private or personal material would enter tracked source;
- a metric or report-only checker is treated as acceptance or authority.

## Rollback And Replan

Rollback removes selected report-only routing or strict control while
preserving source history, inventory snapshots, assessments, validation,
failures, and migration evidence. Do not erase observations to make a
component appear reusable.

Replan on a changed objective, accepted base, governing contract, scope
hierarchy, external protocol, capability, privacy boundary, repeated failure
class, false-positive or false-negative, or runtime parity result. A new
residual gap does not silently widen the current phase.
