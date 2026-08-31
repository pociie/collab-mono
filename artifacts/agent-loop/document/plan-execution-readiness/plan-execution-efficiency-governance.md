# Plan Execution Efficiency Governance

## Purpose

This document defines reusable efficiency governance for reviewing a plan
before implementation begins. It prevents a reusable roadmap from being
executed as one unbounded slice, avoids repeated full-context reads, and keeps
validation, evidence, and tool operation proportional to the risk of the work.

It applies to implementation, refactor, migration, design, documentation, and
governance plans. Context packages own domain-specific thresholds and commands.

## Core Principle

Optimize the execution contract, not merely the number of workers.

Parallel workers may reduce elapsed time for independent work, but they usually
increase total context and synthesis cost. A plan is execution-ready only when
it identifies a bounded active slice, the smallest evidence each role needs,
the validation escalation path, and the tool capabilities required to finish.

## Roadmap And Active Slice Separation

A roadmap may describe the full destination and phase dependency graph. It is
not, by itself, an executable work order.

Before execution, derive one active slice that states:

- one outcome and one boundary owner;
- scope, non-scope, and direct consumers;
- entry dependencies and compatibility constraints;
- expected changed artifact classes;
- focused validation and escalation conditions;
- rollback or stop condition;
- branch, worktree, or delivery boundary when files will change.

If the active slice spans unrelated outcomes, independent release boundaries,
or several sequential roadmap milestones, re-scope it before dispatch.

## Minimal Phase Entry And Guarded Readiness

Use a one-pass minimal phase entry for ordinary bounded work. It answers only
whether the declared phase can start now; it does not regenerate the plan or
materialize a full collaboration packet.

The minimal entry confirms:

- phase ref, generation, objective, owner, plan digest, and owned paths;
- predecessor delivery and dependency evidence;
- authority sufficiency and whether a human decision is required;
- one focused validation command, escalation triggers, and stop conditions;
- `phase_atomic` commit ownership and the declared successor, when one exists.

Return exactly one decision:

- `execute_now`: start the bounded source, test, or requested document work;
- `ask_human`: publish one consolidated decision request and pause the phase;
- `blocked`: stop on a concrete external, environment, or policy condition.

Escalate to guarded readiness only for a public contract, schema migration,
authority or hard-safety change, irreversible external effect, cross-boundary
change, overlapping parallel writes, new execution surface, or baseline that
cannot attribute regressions. Evidence tier and review size are independent:
an E4 decision may validate a compact digest-bound delta.

After the minimal source set is read once, do not create discovery assignments,
new plan documents, or root-cause audits merely to infer missing user intent.
Ask the user when the missing choice changes behavior, compatibility, scope,
authority, acceptance criteria, or the declared successor. Resume the same
phase from the accepted answer without replaying unaffected readiness checks.

## Cost Model

Review cost across four independent dimensions:

| Dimension    | Signals                                                                       | Required response                                                              |
| ------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Context      | plan size, evidence count, repeated reads, worker packet size                 | create a shared index and role-specific context capsules                       |
| Coordination | worker count, shared-file ownership, fan-in count, critical-path dependencies | reduce roles, serialize shared decisions, parallelize only independent outputs |
| Validation   | full-suite duration, environment setup, matrix size, retry count              | define a validation ladder and retry the smallest invalidated scope            |
| Evidence     | report count, duplicated fields, lifecycle reconciliation, manual summaries   | use one canonical ledger and generate projections from it                      |

Plans should name the dimensions that matter for the active slice. They should
not add governance ceremony for dimensions with no material risk.

## Context Capsule Contract

Each worker or independent reviewer should receive a bounded context capsule:

- objective and output contract;
- owned paths or read-only evidence boundary;
- relevant contract and source references;
- explicit non-scope and forbidden assumptions;
- validation command or review criteria;
- stop condition;
- context or time budget when the work is expensive.

The shared plan may be linked for escalation, but workers should not be required
to load the full roadmap or every historical report by default. The coordinator
owns cross-slice history and synthesized decisions.

## Preflight Baseline

Run the cheapest checks that can expose systemic rework before implementation:

- worktree and branch ownership;
- current format, type, test, build, link, or fitness baseline relevant to the
  slice;
- mutable resource ownership, including ports, files, fixtures, locks, external
  repositories, and service processes;
- tool authentication and capability smoke checks;
- representative runner semantics when interaction tools are required;
- generated-output and cache behavior;
- known baseline failures and their attribution policy.

Baseline debt must be handled in one of three ways before feature work:

1. correct it in a separate bounded slice;
2. accept it explicitly with changed-artifact or ratcheted validation;
3. stop because the plan cannot distinguish new regressions from old debt.

Do not discover broad formatting, environment, or capability failures only at
the final completion gate when a cheap preflight could have exposed them.

## Validation Ladder And Retry Locality

Define validation from narrow to broad:

1. changed artifact or focused behavior;
2. owning package or component;
3. affected integration boundary;
4. repository, release, or full acceptance gate.

Run broad gates at stable integration boundaries, not after every local edit.
After a correction, rerun the smallest evidence scope invalidated by that
correction. Run the full acceptance set again only when:

- the correction can affect multiple rows or contracts;
- shared fixtures, configuration, or harness behavior changed;
- the final delivery gate requires one clean integrated run;
- the retry policy cannot prove isolation.

Interactive or matrix validation should be automated when the same setup,
interaction, or classification is repeated. Raw evidence may be verbose;
human-facing summaries should remain compact.

## Canonical Evidence Strategy

Use one canonical run ledger for repeated execution facts such as role status,
timestamps, output references, validation results, and lifecycle recovery.

- Role reports should reference canonical facts instead of copying them.
- Fan-in, implementation, and validation summaries may be generated views.
- A correction should supersede or reference prior evidence rather than restate
  the entire history.
- Record failed lifecycle signals once and preserve their truth; do not repair
  history by inventing successful worker provenance.
- Collect only the provenance needed for the selected risk and execution surface.

Evidence completeness must not require every worker to reread every prior
artifact. Use indexes, stable identifiers, and incremental append-only records.

## Tool Readiness And Fallback

Before depending on a tool in a long or parallel run, execute one bounded smoke
operation that proves the required capability and completion signal.

The plan should define a fallback before dispatch:

- retry once for transient failure;
- switch to a known compatible tool or runner;
- switch the remaining slice to coordinator-only execution;
- stop when provenance, safety, or acceptance cannot be preserved.

Do not keep creating workers after a systemic completion-capability failure.
Do not classify a runner limitation as an application defect without separate
source or browser evidence.

## Parallelism Decision

Use parallel work only when all of the following are true:

- outputs are distinct and independently useful;
- write and mutable-resource ownership do not overlap;
- shared decisions are frozen before dispatch;
- workspace-wide write and mutable-resource claims do not overlap with another
  active assignment or session;
- worker context capsules are smaller than coordinator context;
- fan-in is cheaper than serial execution;
- the execution mechanism has passed its capability preflight.

Prefer coordinator-only execution for small slices, shared-contract decisions,
or work where delegation would duplicate most of the context. Prefer a small
number of durable lanes over many micro-auditors.

Parallel capacity must also fit review and integration capacity. If the review
queue, oldest unreviewed output, pending human decisions, or fan-in delay grows
past the declared advisory boundary, pause new dispatch and drain existing work
instead of increasing worker count.

When execution uses durable work sessions, the readiness artifact must declare
whether it creates or resumes a session, how assignments receive write claims,
how peer output remains read-only, and who may transfer ownership. Use
[Runtime Work Session Governance](../../work/session-handoff-resume/runtime-work-session-governance.md) for that
contract.

## Budget And Revision Policy

Expensive slices should state advisory budgets for:

- context size or evidence files read;
- maximum parallel workers;
- maximum produce/validate/revise cycles;
- validation scope and expected duration;
- generated evidence size.

At a budget boundary, the coordinator must choose one action: continue with an
explicit reason, narrow the slice, change the tool strategy, or stop. A budget
is an observability and decision aid, not permission to skip safety validation.

### Preparation Exit And Anti-Recursion

Preparation is complete when one bounded slice, its reusable profile and
digest, exact delta, validation ladder, owner bindings, and stop conditions are
reviewable. Readiness must then route to activation or to one bounded
correction; it must not keep expanding tracked prose to restate an accepted
shared contract.

- Give a preparation candidate at most one document-correction cycle before a
  new readiness decision.
- Normalize each narrowing finding to a stable fingerprint such as
  `missing_shared_a2a_resume_contract` or `slice_boundary_ambiguous`.
- When the same fingerprint recurs, or a second slice needs the same omitted
  operational field, update the reusable profile or deterministic checker and
  re-scope the affected delta. Do not add another copy to the slice work order.
- Review a profile-backed slice as the accepted profile digest plus its explicit
  slice delta. Load the full roadmap or shared protocol only when the profile
  itself, its precedence, or an allowed override changed.
- After `ready` or `ready_with_warnings`, the next causal checkpoint is slice
  activation and implementation. Additional preparation requires a new
  material risk, changed source boundary, or failed preflight—not a desire for
  more narrative completeness.
- Keep live task, dispatch, message, claim, queue, and projection state in the
  canonical runtime ledger. Update tracked readiness or delivery documents only
  at stable decisions; never place a future commit SHA or live status placeholder
  in a source-controlled contract.
- A declared successor is selected directly from the accepted roadmap. Do not
  dispatch successor auditors unless a material invalidation ref proves that the
  dependency graph, owner boundary, or user goal changed.
- A completed validator assignment is not an accepted predecessor. Record a
  revision-bound `phase_acceptance/v1` decision and keep the successor closed
  for `rejected`, `narrowed`, or `unavailable` verdicts. Apply
  [Phase Acceptance Gate Governance](../../../gates/phase-acceptance/phase-acceptance-gate-governance.md).
- Do not dispatch readiness for a future phase while its predecessor acceptance
  gate is closed. Task definitions may be prepared for DAG visibility, but
  parallel work begins only among independent lanes of the active phase.
- A phase receives one minimal readiness pass. A repeated finding, a second
  successor-selection attempt, or missing execution information routes to
  `ask_human`; it does not create another preparation layer.
- After `execute_now`, the next productive action must materialize the phase
  output or its focused test. A context curator may run at most once and only
  when the accepted capsule is absent or stale.

Track preparation revision count, repeated-finding fingerprints, profile reuse,
time to first implementation change, and preparation-to-delivery elapsed time.
These metrics reveal ceremony growth; they do not authorize skipping an E4 or
another required safety gate.

Publish cross-loop comparisons through
[Operational Observability And Improvement Governance](../../observation/execution-supervision/operational-observability/operational-observability-governance.md).
Declare populations, exclusions, duration kind, source and join quality, and
guard metrics so an apparent efficiency gain cannot hide quality or recovery
regression.

## Readiness Decisions

A pre-execution review records one coordinator-owned decision:

| Decision              | Meaning                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `ready`               | active slice, preflight, budgets, evidence, tools, and validation are proportional and actionable |
| `ready_with_warnings` | execution may start with named warnings, owners, and containment                                  |
| `rescope`             | roadmap or slice is too broad, too dependent, or too costly to execute safely as written          |
| `blocked`             | missing authority, contract, environment, or tool capability prevents safe execution              |

Automated analysis may produce signals and recommendations. It must not make
this decision or authorize implementation.

## Plan Generation Handoff And Revision

Readiness review consumes a materialized plan, not an unwritten planning idea.
The plan-generation owner must first write or update the draft and run the
available document-level checks. It then hands off:

- plan ref and document role;
- source evidence and generation refs;
- document-validation refs;
- prior readiness review ref and revision number when applicable.

Every generated plan receives a lightweight analyzer pass. Use a coordinator
fast review for small, low-cost, single-owner plans. Escalate to the full
readiness review when the plan is multi-phase, cross-boundary, parallel,
tool-dependent, validation-heavy, baseline-uncertain, or repeatedly revised.

The review result routes the lifecycle:

```text
declared phase -> minimal phase entry
  -> execute_now -> activate and implement
  -> ask_human -> resume same phase from the accepted response
  -> guarded trigger -> full readiness
       -> ready or ready_with_warnings -> activate and implement
       -> one bounded correction -> review once
       -> unresolved scope or intent -> ask_human
       -> blocked -> stop until the blocking condition changes
```

## Compact Shared-Document Preparation

Do not require a full readiness packet for a bounded update to one existing
shared document role. Use the compact publication path from
[Shared Document Publication Governance](../documentation-surface/shared-document-publication-governance.md)
when the target and owner already exist, the change does not alter a boundary
or public contract, claims do not overlap, and deterministic checks already
cover the target.

Freeze only the publication id, document role, private draft owner, publication
owner, draft and target refs, draft and expected-base digests, exact target
claim, validation, stop conditions, and commit policy. Inherit common role,
A2A, handoff, recovery, and delivery rules by reference instead of repeating
them in every work order or readiness document.

Escalate to full readiness for a new document role, architecture-boundary
change, competing authors, sensitive content, cross-host materialization, a new
hard gate, or a new runtime capability. Compact preparation narrows ceremony;
it never weakens ownership, validation, source-control, or canonical-ledger
requirements.

The plan or active work order must reference the latest accepted readiness
artifact before implementation. Analyzer success alone is not acceptance.

## Stop Conditions

Stop or re-scope before implementation when:

- a roadmap is being treated as one branch or work order without a bounded
  active slice;
- baseline failures cannot be attributed;
- every worker would need substantially the same full context;
- shared write or mutable-resource ownership remains unresolved;
- the selected work session, assignment identities, or workspace-wide ownership
  checks are unresolved for parallel execution;
- no local retry boundary exists for an expensive validation matrix;
- the evidence contract duplicates the same facts across multiple mandatory
  documents;
- required tool capability or completion provenance fails its smoke check;
- the plan has no limit on revision cycles or expansion of completion criteria.
- a declared successor is being rediscovered without material invalidation;
- missing user intent is being investigated through additional workers or
  broader context instead of a human decision request;
- an accepted phase is producing only readiness, audit, or documentation state
  without advancing its declared output.

## Relationship To Other Loop Documents

Use [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md) after
the active slice and cost model are understood. Use
[Execution Provenance Governance](../../observation/execution-supervision/execution-provenance-governance.md) for the
minimum truthful provenance required by the selected execution surface. Use the
[Plan Readiness Review Hook](plan-execution-efficiency-governance.md) before slice
execution.
