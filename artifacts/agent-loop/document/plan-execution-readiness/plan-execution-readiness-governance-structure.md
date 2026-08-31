# Plan Execution Readiness Loop Governance Structure

## Purpose

This package supports reusable pre-execution review for implementation,
refactor, migration, design, documentation, and governance plans. It turns a
broad plan or roadmap into a bounded execution contract with proportional
context, validation, evidence, orchestration, and tool usage.

It also supports phase-independent reuse of a broad plan after source structure
changes. That entry first extracts durable plan intent, binds current native
owners, and classifies prior phase evidence before ordinary routing and
readiness.

The package is task-neutral. It does not encode one module, framework, service,
port, validation command, plan status, or historical run.

## Artifact Layout

```text
artifacts/agent-loop/document/plan-execution-readiness/
  plan-execution-readiness-governance-structure.md
  loop.yaml
  skill/
    reusable-plan-operation-extraction/
      SKILL.md
      agents/
        openai.yaml
    plan-execution-readiness-review/
      SKILL.md
      agents/
        openai.yaml
      references/
        readiness-review-protocol.md
        tool-readiness-and-validation.md
        runtime-session-and-worker-ownership.md
  templates/
    minimal-phase-entry.md
    readiness-review.md
  schemas/
    minimal-phase-entry.schema.json
    readiness-review.schema.json
    fixtures/
      minimal-phase-entry-v1.valid.json
      readiness-review-v2.valid.json
  scripts/
    check_readiness_contract.cjs
  reusable-operation-extraction/
    contract.md
    schemas/
      input.schema.json
      output.schema.json
    scripts/
      resolve_reusable_plan_operation.py
      test_resolve_reusable_plan_operation.py
```

The deterministic analyzer is provided by common loop architecture at
`artifacts/agent-loop/document/plan-execution-readiness/scripts/review_plan_readiness.py`.
The local readiness-contract checker compiles both schemas, validates the
minimal-entry and guarded-readiness fixtures and negative cases, and resolves
communication methods through the canonical vocabulary.

## Context Boundary

Use this loop when one or more of these signals are present:

- a plan is about to move from planning into execution;
- a whole plan must be reused after native source owners or paths changed;
- prior phase implementation is being mistaken for the current operating
  structure;
- a roadmap contains several phases but the active branch or work order is not
  yet bounded;
- prior execution repeatedly loaded large plans or evidence sets;
- parallel work is proposed to improve speed;
- validation matrices, runtime environments, or external tools are expensive;
- reports repeat execution facts across several files;
- baseline debt or tool limitations are likely to appear late;
- completion criteria continue expanding during implementation.

Do not use this loop to:

- decide product or domain architecture without source evidence;
- replace implementation, testing, security, or design review;
- authorize tools or destructive actions;
- treat advisory size thresholds as hard safety rules;
- prove that a plan has been executed.

### Phase-independent reusable operation entry

Before phase readiness, use
[Reusable Plan Operation Extraction](./reusable-operation-extraction/contract.md)
when the requested work derives from durable plan intent but does not select a
phase. Read the whole plan-wide binding, bind one bounded objective subset, and
discover current responsibility owners. Historical phases are evidence inputs
only; their topology, queue, capacity, provider, model, and timeout values do
not become current defaults.

`ready_for_routing` hands the bounded operation to current pre-route resolution.
`require_current_source` stops on incomplete discovery or a missing owner. The
resolution is report-only and does not bypass ordinary readiness for material
execution.

## Governance

Ordinary bounded phases use this one-pass minimal entry:

1. Read the selected phase/current record, exact work order or profile, owner
   boundary, Git state, and focused validation.
2. Confirm phase generation, plan digest, predecessor delivery, objective,
   owned paths, dependency and authority status, stop conditions, phase commit
   owner, and declared successor.
3. Record `execute_now`, `ask_human`, or `blocked` in `.collab/memory`.
4. On `execute_now`, begin the phase output immediately. On `ask_human`, publish
   one consolidated question and pause without more discovery.

Do not create a tracked readiness document for this path. Use
`minimal-phase-entry/v1` and inherit common A2A, handoff, recovery, and delivery
rules by reference.

Escalate to the guarded review below only for public/schema/authority or
hard-safety change, irreversible external effect, cross-boundary work,
overlapping parallel writes, a new execution surface, or an unattributable
baseline.

Operate guarded review in contract order.

1. Receive the materialized plan ref, document role, generation evidence,
   document-validation refs, and prior readiness ref when this is a revision.
2. Discover the active request, selected plan, governing repository documents,
   current worktree, and relevant source or validation evidence.
3. Run the report-only analyzer and record its metrics as signals, not verdicts.
4. Select a fast review for small, low-cost, single-owner work or a full review
   for multi-phase, cross-boundary, parallel, tool-dependent,
   validation-heavy, baseline-uncertain, or repeatedly revised work.
5. Distinguish durable roadmap content from the next executable slice.
6. Define one active slice with outcome, owner, scope, non-scope, dependencies,
   compatibility, stop condition, and delivery boundary.
7. Select the smallest source index and role-specific context capsules needed
   to execute or review that slice. Freeze capsule ids, assignment bindings,
   freshness evidence, discovery policy, budgets, output contracts, and stop
   conditions.
8. Define preflight checks for baseline debt, resource ownership, tool
   capability, runner semantics, and generated outputs.
9. Select a validation ladder and a local retry boundary for corrections.
10. Select a canonical evidence ledger and generated or referenced views.
11. Decide whether work should be coordinator-only, serial with validation, or
    parallel with bounded roles and fan-in.
12. Resolve framework, project and loop-local profiles into an authority-bounded
    agent composition. Freeze coordinator mode, assignment bindings,
    delegation, validators, integration owner, user-selection narrowing and
    human gates.
13. Resolve every primary, nested, context-defined, or inferred workflow layer
    through a delivery adapter; freeze aggregation, partial completion,
    decision authority, commit policy, recovery, and metric semantics.
14. Freeze each permitted A2A edge against the canonical communication
    vocabulary, including source/target bindings, purpose, evidence, expected
    response, causal scope, budget, interruption, and stop rules.
15. Bind executable work to a newly created or explicitly resumed work session,
    freeze assignment and workspace-wide ownership policy, and separately
    define handoff publication, target acceptance, ownership transfer,
    checkpoint, and recovery rules.
16. Record advisory budgets, review-backpressure limits, queue-drain targets,
    resume conditions, and a
    coordinator-owned readiness decision.
17. Permit one bounded deterministic correction. Route unresolved user intent,
    scope, compatibility, authority, acceptance, or successor choice to
    `ask_human`; stop on `blocked`. Reference the accepted guarded readiness
    artifact before enabling execution.

## Role Separation

Governance defines how a plan becomes an execution-ready slice. It covers:

- roadmap and active-slice separation;
- context, coordination, validation, and evidence cost review;
- baseline and tool preflight;
- validation escalation and retry locality;
- canonical evidence strategy;
- readiness decision and re-scope conditions.

Guardrails define what the review must not decide. They cover:

- product and module architecture direction;
- implementation authorization;
- security or destructive-action approval;
- hard gates inferred only from metrics;
- fabricated execution provenance;
- tool grants wider than project policy.

## Phase Profile

| Phase                    | Pattern                              | Purpose                                                                                 | Output                |
| ------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------- | --------------------- |
| Minimal Phase Entry      | coordinator-only                     | decide start, human input, or external block from the minimum source set                | phase-entry decision  |
| Guarded Evidence Intake  | `pipeline`                           | discover the selected plan, governing documents, repository state, and current baseline | source index          |
| Structural And Cost Scan | coordinator-only by default          | collect deterministic size, contract-coverage, and execution-cost signals               | analyzer report       |
| Active Slice Derivation  | `pipeline`                           | separate roadmap intent from one executable outcome and boundary                        | active-slice contract |
| Guarded Readiness Review | independent validator when justified | review context capsules, preflight, evidence, budgets, tools, and validation            | readiness review      |
| Workflow Binding         | `fan_out_fan_in` only when justified | bind distinct independent roles, write scopes, and fan-in after the slice is stable     | execution candidate   |
| Session Binding          | `pipeline`                           | bind a create/resume policy, assignments, workspace claims, checkpoints, and recovery   | session binding       |

Most reviews should remain coordinator-only. Independent reviewers are useful
only when they own distinct security, runtime, design, or validation outputs
and can work from smaller evidence capsules than the coordinator.

## Minimal Phase Entry Contract

The ordinary entry record uses `contractVersion: minimal-phase-entry/v1` and
contains only:

- phase ref/generation, plan ref/digest, objective, owner, and owned paths;
- predecessor delivery and dependency evidence;
- authority and human-decision status;
- focused validation, escalation triggers, and stop conditions;
- readiness, correction, successor-audit, and context-curator budgets;
- `phase_atomic` commit policy and owner;
- declared successor or `use_declared_or_ask_human` policy;
- `execute_now`, `ask_human`, or `blocked` plus the next action.

A declared successor has zero successor-audit budget. `execute_now` is invalid
while dependency, authority, or a required human decision remains unresolved.

## Guarded Plan Readiness Contract

The review must state:

- `contractVersion: plan-execution-readiness/v2` for the structured contract;
- generation handoff, document role, document-validation refs, and revision
  cycle;
- `planRef` and optional roadmap refs;
- active-slice outcome, owner, scope, non-scope, and dependencies;
- baseline result and existing-failure attribution;
- structured context capsule ids, binding/assignment refs, freshness,
  discovery, output, budget, and stop contracts;
- structured A2A communication policies that resolve methods through the
  canonical vocabulary and define expected responses;
- tool capabilities, smoke evidence, and fallback;
- validation levels and correction retry policy;
- canonical evidence ledger and generated views;
- high-level AI execution mode, execution surface, and parallelism reason;
- agent composition ref, resolved binding/profile sources, coordinator mode,
  authority, delegation, validators, integration owner and human gates;
- delivery pattern stack, adapter refs, leaf-to-root adapter layers,
  contribution and outer aggregation policy, decision and commit authority,
  recovery, and metric aggregation;
- `.collab/memory` create or resume binding, assignment ownership matrix,
  distinct handoff publication/acceptance/transfer policies, causal checkpoint
  projection, recovery, and review-backpressure limits;
- readiness decision, warnings, blockers, and next action.

## Plan Generation Handoff And Revision Cycle

The plan-generation loop produces a materialized draft and document-validation
evidence. This loop consumes that handoff and returns one review artifact.

```text
declared phase
  -> minimal phase entry
       -> execute_now -> execution activation
       -> ask_human -> resume same phase
       -> guarded trigger -> full readiness
            -> ready / ready_with_warnings -> execution activation
            -> one bounded correction -> one review
            -> unresolved decision -> ask_human
            -> blocked -> stop
```

Every revision cycle records the prior review ref, accepted findings applied,
unresolved findings, and whether another review is required. A bounded warning
correction may use the fast path; shared-contract, tool, baseline, validation,
or execution-shape changes return to the full review.

When a new user requirement arrives during an active phase, first apply the
[in-flight requirement scope contract](./inflight-requirement-scope/contract.md).
Keep current-only requirements in the active phase contract, durable
cross-phase invariants in the roadmap's plan-wide binding, successor-only work
in an exact successor handoff, and unrelated work in a separate workstream.
Mutable receipt and application state stays outside `docs/plan/**`. An active
phase amendment changes its fingerprint and returns to readiness and six-mode
reassessment before execution resumes; never retrofit the change into prior
phase history.

Plan creation and document formatting prove only that the artifact exists and
is readable. They do not prove execution readiness.

Use [minimal phase entry](./templates/minimal-phase-entry.md) and its
[schema](./schemas/minimal-phase-entry.schema.json) for ordinary phases. Use the
[readiness review template](./templates/readiness-review.md) and guarded
[schema](./schemas/readiness-review.schema.json) only after a guarded trigger.

New reviews use `contractVersion: plan-execution-readiness/v2`. The schema
retains v1 compatibility for existing records; only v2 makes structured
communication, handoff, checkpoint, capsule-freshness, assignment-policy,
provenance, and queue-drain fields mandatory. Version migration must be
explicit rather than retrofitting a running assignment.

## Parallel Work Policy

Parallel review is allowed only after the active slice, shared evidence index,
output contracts, work-session binding, and workspace-wide ownership claims are
stable.

Parallel-safe work includes:

- independent read-only reviews with different acceptance criteria;
- separate module or component inspections with no shared write ownership;
- validation tasks that do not contend for mutable fixtures or resources;
- tool capability probes for independent execution surfaces.

Serial work includes:

- active-slice selection;
- public contract, shared schema, or ownership decisions;
- context capsule and evidence-ledger format decisions;
- readiness decision and final synthesis;
- changes to shared validation configuration or mutable fixtures.
- work-session selection, claim transfer, and final integration decisions.

Do not parallelize when every role would read nearly the same evidence or when
fan-in would restate the complete plan.

## Evidence And Provenance Policy

The loop uses proportional provenance.

- A coordinator-only review needs one readiness report and its validation refs.
- A role-based review needs one canonical execution ledger, bounded role
  outputs, and one fan-in view.
- Repeated fields belong in the ledger and are referenced by stable identifiers.
- Tool or worker failures retain their original status and are not rewritten as
  successful completion.
- Additional provenance requirements must be frozen before dispatch.
- Each completed role is bound to one session assignment. Peer outputs may be
  referenced read-only; ownership transfer remains a separate coordinator
  decision.

This package does not require one Markdown report per step or role.

## Governance Fitness

- Framework governance: common loop architecture and efficiency governance.
- Context governance: this package's readiness contract and report-only tool.
- Individual governance: the current plan review, coordinator decision, and
  discovered source evidence.
- Default control strength: report-only.
- Promotion owner: the loop or repository owner accepting the review contract.
- Strict promotion criteria: repeated use, stable low-false-positive checks,
  documented waiver, and explicit owner acceptance.
- Waivers: record the warning, rationale, owner, containment, and expiry or next
  review point.

Analyzer warnings never become a hard gate solely because a threshold was
crossed.

## Guardrails

Stop or re-scope when:

- no bounded active slice can be separated from the roadmap;
- public or ownership decisions remain unresolved;
- baseline failures cannot be attributed;
- resource or write ownership overlaps;
- required tool capabilities fail without a safe fallback;
- validation has no local correction boundary;
- evidence requirements expand after dispatch;
- completion depends on rereading all historical artifacts;
- the proposed parallel workflow increases context and synthesis cost without
  producing distinct outputs.
- a declared successor is being rediscovered without material invalidation;
- missing user intent is being investigated rather than requested;
- the phase has exceeded one entry pass or one document correction;
- an intermediate documentation commit is proposed only to make readiness
  evidence immutable.

## Guaranteed Local References

The following references are guaranteed by this package:

- [reusable plan operation extraction skill](./skill/reusable-plan-operation-extraction/SKILL.md)
- [reusable plan operation extraction metadata](./skill/reusable-plan-operation-extraction/agents/openai.yaml)
- [reusable plan operation extraction contract](./reusable-operation-extraction/contract.md)
- [reusable plan operation resolver](./reusable-operation-extraction/scripts/resolve_reusable_plan_operation.py)
- [plan execution readiness review skill](./skill/plan-execution-readiness-review/SKILL.md)
- [plan execution readiness review metadata](./skill/plan-execution-readiness-review/agents/openai.yaml)
- [readiness review protocol](./skill/plan-execution-readiness-review/references/readiness-review-protocol.md)
- [tool readiness and validation](./skill/plan-execution-readiness-review/references/tool-readiness-and-validation.md)
- [runtime session and worker ownership](./skill/plan-execution-readiness-review/references/runtime-session-and-worker-ownership.md)
- [readiness review template](./templates/readiness-review.md)
- [readiness review schema](./schemas/readiness-review.schema.json)
- [minimal phase entry template](./templates/minimal-phase-entry.md)
- [minimal phase entry schema](./schemas/minimal-phase-entry.schema.json)
- [plan execution efficiency governance](plan-execution-efficiency-governance.md)
- [runtime work session governance](../../work/session-handoff-resume/runtime-work-session-governance.md)
- [slice delivery and observability governance](../../work/session-slice-delivery/slice-delivery-observability-governance.md)
- [plan readiness review hook](plan-execution-efficiency-governance.md)
- [session checkpoint hook](../../../gates/hooks/session-checkpoint/hook.json)
- [slice delivery checkpoint hook](../../../gates/hooks/slice-delivery-checkpoint/hook.json)
- [plan readiness analyzer](scripts/review_plan_readiness.py)

## Discovered Source Evidence

Discover these at runtime rather than treating them as package dependencies:

- latest user request;
- selected plan, roadmap, checklist, and work-order documents;
- plan-wide reusable bindings and bounded objective ids;
- repository agent and architecture instructions;
- current source, tests, configuration, and package scripts;
- worktree, branch, runtime process, and mutable-resource state;
- existing validation and baseline failures;
- current execution tool capabilities;
- prior run reports only when they affect the selected slice, with source and
  current-owner applicability classified before use.

## Relationship To Common Loop Architecture

This package specializes:

- [Loop Governance Management](../../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../workflows/loop-assurance/governance-managed-loop-inspection/workflow.json)
- [Plan Execution Efficiency Governance](plan-execution-efficiency-governance.md)
- [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Execution Provenance Governance](../../observation/execution-supervision/execution-provenance-governance.md)

Common architecture owns reusable mechanics. This package owns the document
review sequence, readiness artifact shape, and plan-oriented application of
those mechanics.

## Reporting Format

When this loop is used, report:

- whether phase-independent operation extraction was required, its current
  structure digest, owner bindings, and prior-evidence dispositions;
- whether minimal entry or guarded readiness was selected and why;
- human decision request and resume action when information is insufficient;
- plan and roadmap evidence inspected;
- analyzer signals and accepted or rejected warnings;
- active-slice contract;
- baseline and tool preflight results;
- context capsule and evidence strategy;
- validation ladder and retry policy;
- high-level AI execution mode, execution surface, and parallelism decision;
- runtime session binding, assignment and ownership matrix, peer handoff policy,
  checkpoint, recovery, and backpressure boundary;
- readiness decision, blockers, waivers, and next action.
- phase commit granularity, delivery owner, and declared successor policy.

## Update Rules

Update this package only when repeated plan reviews reveal a stable missing
rule, schema field, review checkpoint, or deterministic signal.

Do not add current task status, exact historical metrics, repository-specific
commands, module names, service ports, or one incident's remediation history.
