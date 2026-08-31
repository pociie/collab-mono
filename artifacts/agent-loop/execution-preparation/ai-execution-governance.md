# AI Execution Governance

## Purpose

This document defines reusable governance for selecting how AI participates in
a work request without allowing a mode label to grant authority. It separates
request purpose, AI execution mode, workflow architecture, coordinator
authority, execution surface, capability policy, and evidence policy.

Use this governance before a plan or loop binds tools, agents, write scopes,
budgets, or session-control operations. Selection starts report-only. Runtime
enforcement requires separate lifecycle hardening and evidence that the runtime
implements the same versioned contract.

## Independent Decision Axes

Do not flatten these axes into one route, mode, workstream, or agent label.

| Axis                       | Question                                                                    | Owner                               |
| -------------------------- | --------------------------------------------------------------------------- | ----------------------------------- |
| work purpose               | What outcome is requested?                                                  | request/purpose owner               |
| AI execution mode          | How does AI participate over time?                                          | execution policy owner              |
| workstream capability      | Which bounded specialty is needed?                                          | selected loop and capability policy |
| coordinator mode           | Who may coordinate and integrate?                                           | resolved agent composition          |
| architecture pattern stack | How are contributions ordered or aggregated?                                | pre-route workflow resolution       |
| execution surface          | Where was the work actually executed?                                       | provenance owner                    |
| capability decision        | Which concrete effect is allowed?                                           | capability owner policy             |
| evidence policy            | What must be retained and verified?                                         | evidence and acceptance owners      |
| model cost routing         | Which model, effort, and service tier meet the accepted quality and budget? | model policy and budget owners      |

The structured cross-axis contract is defined by
[AI Execution Envelope Contract](../../agent-loop/spec/ai-execution-envelope/contract-overview.md).

## AI Execution Modes

Use the following high-level modes:

- `communication`: direct explanation, translation, clarification, or ideation
  with minimal execution state.
- `investigation`: evidence-backed research, inspection, review, diagnosis, or
  status analysis without mutation authority.
- `single_task`: one bounded outcome with one primary task boundary and an
  explicit capability envelope.
- `loop`: checkpointed, iterative, or multi-phase work with bounded revisions
  and stop conditions.
- `orchestration`: multiple assignments, specialists, validators, parallel
  branches, supervisors, or hierarchy with explicit aggregation.
- `session_control`: observation or control of an existing work session,
  including pause, resume, cancel, recovery, retry, and archive requests.

Mode selection does not determine model strength, provider, workspace
authority, tool access, commit authority, or release permission. Those remain
separate policy decisions.

Use [AI Execution Mode Operation Governance](../meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)
and its
[operation policy](../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json) after
classification to bind objective selection facts, context and plan policies,
mode-specific command capability families, architecture compatibility,
mid-work reassessment, and checkpoint recovery. The operation profiles remain
report-only and do not widen the authority defined here.

Resolve model strength, reasoning, service tier, estimates, and escalation
through [Model Cost Routing Governance](../../loop-architecture/components/execution-routing/policies/model-cost-routing-governance.md).
Mode and role may supply workload evidence but never a fixed effective model.

## Work Purposes And Workstreams

A purpose describes the intended outcome. Reusable purposes include
`explain`, `research`, `diagnose`, `plan`, `design`, `implement`, `refactor`,
`validate`, `integrate`, `monitor`, `recover`, and `deliver`.

A workstream describes a bounded capability such as planning, design,
implementation, frontend implementation, backend implementation, review,
security, data, or delivery. A workstream may be used inside several modes. It
must not select a mode, model tier, topology, gate result, or authority by
itself.

Examples:

```text
investigation + diagnose + runtime review
single_task + design + bounded artifact output
loop + refactor + generator-validator
orchestration + implement + frontend/backend fan-out
session_control + recover + one selected work session
```

## Relationship To Coordinator Modes

AI execution mode and coordinator mode are not the same concept.

- `local_owner` is appropriate when one bounded owner may perform and deliver
  the selected slice.
- `coordination_and_integration` allows coordination and the named integration
  boundary, but not silent reimplementation of delegated work.
- `coordination_only` reserves implementation, validation, subtree acceptance,
  and final integration for the named bindings.

One AI execution mode may resolve to different coordinator modes. For example,
an `investigation` may use one local owner or several independent reviewers,
and a `loop` may remain single-owner or delegate work to a separate integration
owner. Resolve coordinator authority through
[Agent Configuration Governance](../../agents/spec/agent-configuration-governance.md), not from
the execution-mode label.

## Relationship To Architecture Patterns

Architecture patterns describe contribution topology:

- `pipeline` for ordered dependencies;
- `fan_out_fan_in` for independent contributions and synthesis;
- `expert_pool` for capability-based specialist routing;
- `generator_validator` for bounded revision;
- `supervisor` for dynamically discovered assignments;
- `hierarchical_delegation` for lead-owned subtrees.

Modes request an operating shape; pre-route resolution selects the pattern
stack from evidence. `orchestration` does not imply a supervisor, and a
high-reasoning single task does not become orchestration without multiple
assignments or aggregation.

## Execution Surface Terminology

Use `execution surface` for provenance values such as
`local_coordinator_only`, `codex_subagent`, and `orca_orchestration`. An
execution surface proves where and by whom work ran. It does not describe the
request's AI execution mode and does not grant authority.

## Capability Policy

Each mode produces capability requests. The owning policy evaluates each
request independently as:

- `allow`;
- `allow_degraded`;
- `require_context`;
- `require_approval`;
- `block`.

Capabilities and their minimum evidence requirements are registered in
[Runtime Capability Catalog](../../agent-loop/execution-preparation/tool-capability-resolution/policy/runtime-capability.policy.json).

Hard safety, explicit denial, secret containment, sandbox boundaries,
workspace authority, destructive actions, public-contract changes, external
effects, and release gates cannot be weakened by mode selection. A path,
workstream, model, agent label, or prompt phrase is not authority evidence.

`allow_degraded` permits only the accepted subset. The result must name the
missing capability and required action and must not claim full completion.

## Evidence Policy

Evidence requirements differ by mode and requested capability. Use the
versioned tiers and kinds in
[Runtime Evidence Policy Catalog](../../agent-loop/observation/reasoning-evidence-retention/policy/runtime-evidence.policy.json).

- E0 records minimal correlation and classification for communication.
- E1 records sources, freshness, findings, and uncertainty for investigation.
- E2 adds reproducible execution, tool, diff, and validation evidence for a
  bounded task.
- E3 adds plan, checkpoint, assignment, worker, aggregation, delivery, and
  recovery evidence for loops and orchestration.
- E4 adds authority, independent validation, accepted gates, rollback, and
  delivery evidence for protected work.

Capability-specific evidence is additive. For example, a single task that
requests a workspace mutation needs authority and validation evidence even
when its default mode tier is E2.

Evidence records retain scope, producer, subject and source refs,
classification, durability, freshness, digest, verification state,
acceptance, and supersession. Do not store credentials, secret values,
unredacted tool output, private reasoning, or replayable authority inside a
general evidence projection.

## Selection And Resolution

Resolve an execution envelope in this order:

1. Classify work purpose and control meaning from explicit request evidence.
2. Produce one or more AI execution-mode candidates with confidence and
   evidence refs.
3. Derive workstream and capability requests without granting them.
4. Apply deterministic owner policy and hard safety floors.
5. Select coordinator mode, architecture pattern stack, bindings, validators,
   integration owner, budgets, and human gates.
6. Resolve a provider-compatible model, canonical reasoning effort, service
   class, cost envelope, and bounded escalation policy without changing
   authority.
7. Derive the evidence policy from mode, capabilities, risk, and delivery
   boundary.
8. Run plan execution readiness when the work is more than a trivial
   communication or read-only inspection.
9. Materialize the accepted envelope, model decision, composition,
   assignments, claims, and evidence requirements in the selected work
   session.

AI may recommend candidates and explain tradeoffs. It may not widen authority,
remove a human gate, fabricate evidence, or convert low confidence into
mutation permission. When resolution remains ambiguous, choose
`require_context`, `allow_degraded`, `require_approval`, `rescope`, or `block`
instead of fabricating a completed route.

## Session Control

`session_control` targets an existing session and requires an explicit session
ref. Observation and mutation of session state are separate capabilities.

- Observation may read canonical facts and projections without gaining
  control authority.
- Pause, resume, cancel, retry, recovery, transfer, and archive require an
  owner policy decision, expected revision, causation ref, and result evidence.
- A session-control request does not inherit source-write or integration
  authority from the target session.
- Recovery must resume from accepted facts and checkpoints and must not rewrite
  prior evidence.

## Artifact Responsibility

- `artifacts/loop-architecture/` owns common vocabulary, catalogs, contracts,
  resolution rules, and report-only checks.
- `artifacts/agent-loop/` declares the modes, purposes, capabilities, evidence
  policies, composition, and pattern candidates allowed by one context loop.
- `artifacts/agents/` owns reusable project profiles and skills that may
  satisfy accepted bindings; profiles do not select the mode.
- user settings may choose a concrete runtime implementation and narrow
  autonomy, tools, budgets, or context; they cannot widen the envelope.
- the runtime ledger owns the resolved envelope, policy decisions, assignments,
  evidence, observations, and lifecycle facts for an actual run.

## Report-Only And Hardening Policy

New modes, capabilities, evidence requirements, and cross-field checks begin
as report-only. Promotion to enforcement requires:

- stable contract and catalog versions;
- shadow comparisons against current behavior;
- bounded false-positive and degradation evidence;
- runtime parity checks for every enforced field;
- explicit owner acceptance and rollback;
- hard safety and public-boundary validation.

Documentation or catalog presence alone never proves runtime support.

## Stop Conditions

Stop resolution or execution when:

- mode, purpose, capability, pattern, coordinator authority, or workstream is
  being used as an implicit permission grant;
- a selected loop cannot express the required mode or evidence policy;
- evidence classification or retention is unknown for sensitive output;
- a worker, tool, write, commit, control, or external effect lacks its owning
  policy decision;
- a model, reasoning effort, role, or price tier is treated as authority;
- a model-backed assignment has no compatible provider snapshot, explicit cost
  envelope, usage observation policy, or bounded escalation;
- the runtime cannot prove parity with the selected contract version;
- a report-only recommendation is presented as effective execution;
- degraded work would be reported as complete;
- ownership, validation independence, aggregation, or human-gate responsibility
  remains ambiguous.
