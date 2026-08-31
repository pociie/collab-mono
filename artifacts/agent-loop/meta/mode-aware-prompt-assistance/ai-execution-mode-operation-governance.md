# AI Execution Mode Operation Governance

## Purpose

This document turns the six provider-neutral AI execution modes into
operational profiles without letting a mode label grant tools, source scope,
session control, model strength, or delivery authority. It complements
[AI Execution Governance](../../execution-preparation/ai-execution-governance.md), the
[AI Execution Envelope Contract](../../spec/ai-execution-envelope/contract-overview.md),
and the machine-readable
[operation policy](../../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json) and
[routing policy](../../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json).

The profiles and checks begin `report_only`. They describe evidence needed to
operate a mode consistently; they do not prove that a runtime implements the
profile.

## Selection Uses Normalized Facts

Select the highest-precedence complete shape. An incomplete higher-precedence
shape returns `require_context`; it is not silently skipped in favor of an
easier lower mode.

| Precedence | Mode              | Complete structural evidence                                                                      | Typical missing context            |
| ---------- | ----------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1          | `session_control` | requested session action, explicit session ref, and expected revision for a mutating action       | session ref or expected revision   |
| 2          | `orchestration`   | more than one material contribution unit requiring architecture-governed coordination             | contribution or dependency shape   |
| 3          | `loop`            | checkpoint, iteration, or multi-phase signal plus bounded phase/revision count and stop condition | iteration bound or stop condition  |
| 4          | `single_task`     | one primary task-boundary ref and one output-contract ref                                         | task boundary or output contract   |
| 5          | `investigation`   | evidence-backed inspection and explicit `mutationIntent: none`                                    | mutation intent or source evidence |
| 6          | `communication`   | direct response is eligible and requires neither execution state nor effect                       | direct-response requirements       |

Branch names, commit counts, role names, terminal counts, model strength, and
words such as “loop” or “orchestrate” are signals only. They do not satisfy the
structural predicates.

## Multi-Dimensional Routing Policy

Work purpose never selects a mode by itself. Explanation, research, diagnosis,
planning, design, implementation, refactoring, validation, integration,
monitoring, recovery, and delivery are intake profiles that expose different
questions; each may map to several modes.

Before selection, normalize at least:

- fine-grained request relation, chronology coverage, same-session or
  cross-session boundary, prior primary mode, outer obligation, and prior
  completion-evidence disposition for a follow-up;
- work purpose, effect intent, output shape, and temporal shape;
- contribution and dependency shape;
- execution surface, kept separate from material contribution shape;
- uncertainty, novelty, risk, and reversibility;
- validation separability and context partitionability;
- capability and lifecycle readiness;
- evidence diversity, source conflict, urgency, and cost sensitivity when they
  can alter the route.

Preserve the source, revision, uncertainty, and conflict for each fact. Unknown
authority, owner, material source conflict, required capability or lifecycle
behavior, irreversible-effect approval, or privacy/security boundary is a
non-compensatory blocker. No weighted or composite score may offset it.

Mode and architecture are two decisions:

1. choose the smallest complete structural mode in the fixed precedence order;
2. after that mode is bound, choose the simplest compatible architecture whose
   minimum activation evidence and runtime behavior are available.

Record eligible, selected, incomplete, and rejected candidates with reason
codes. If a higher-precedence shape is signaled but incomplete, return
`require_context`. If two complete candidates remain, prefer complete evidence,
the smaller authority/effect surface, lower coordination overhead, and stronger
validation/recovery evidence, in that order; otherwise require context.

The routing catalog's indicators are diagnostic. They may explain evidence
coverage, escalation pressure, context sufficiency, parallelization readiness,
coordination overhead, evidence/validation independence, lifecycle convergence,
recovery complexity, routing stability, and outcome quality. They cannot grant
permission, prove activation, advance a phase, or override an exact blocker.

## Mode-Aware Prompt Assistance

After one exact mode and mode-state revision are selected, a consumer may use
the report-only [Mode Reasoning Assistance Contract](./contract.md)
before runtime-private prompt materialization. The assistance layer performs
exact profile lookup; it does not repeat routing or infer a mode from prose.

Each profile names observable output obligations rather than chain-of-thought:
communication binds intent and response boundaries; investigation binds source
and conflict treatment; single task binds target, mechanism, effect,
validation, and completion; loop binds checkpoint, delta, next action, and
convergence; orchestration binds contributions, dissent, the separately
selected architecture's completion and result-composition obligations, and
settlement; session control binds identity, revision, control preconditions,
recovery, and receipts.

The assistance envelope may include only purpose- and evidence-bound context
claims that can change an active obligation. It applies non-compensatory
universal and selected-mode criteria before expiring task/user preferences. It
may recommend a reasoning-budget class, but a separate runtime owner selects
the model and provider parameters. It cannot retrieve knowledge, call tools,
dispatch agents, mutate memory/source, grant effects, advance a phase, accept
output, or settle work. A material mode/revision change supersedes the
envelope.

## Minimum Operation Envelope

Every non-communication execution records or references:

- objective, scope, exclusions, target identity, and target revision;
- relevant owner sources and governing contract digests;
- selected and excluded reusable knowledge and project-reference material;
- execution surface, capability requests, and capability decisions;
- output contract, validation, completion or stop condition, and uncertainty;
- plan ref when the plan policy for the selected mode or repository requires
  one.

The record may be a runtime task context, Knowledge Projection, execution
context, selected plan, or bounded generated artifact. It need not become a
new durable wiki page. `communication` is the exception because a direct
answer may intentionally have no workspace or execution context.

### Context, Tool, And Memory Operating Cycle

For material non-communication work, the minimum envelope should resolve a
digest-bound `context-tool-memory-binding/v1` before the first material tool
call. The binding composes current owner projections without taking ownership
from them:

1. select and account for reusable claims, project references, conflicts,
   unknowns, omissions, freshness, and context budget;
2. bind the exact consumer, objective revision, target revision, execution
   context digest, and canonical session event cursor;
3. select tools through tool context, adapter manifest, operation binding,
   capability, authority ceiling, effect class, exact-target, pre/post-read,
   idempotency, approval, and fallback requirements;
4. run one bounded inference or tool step and capture a
   `loop-step-receipt/v1` with context transition, tool attempt, memory
   candidate, checkpoint, validation, limitation, and next-decision evidence;
5. append observed facts to the canonical session ledger, then reassemble or
   invalidate context before continuing;
6. keep semantic and procedural memory as sourced candidates until their
   destination owner validates and publishes them.

Working memory belongs to the active execution context, episodic memory to the
canonical session ledger, semantic memory to the reusable knowledge store,
procedural memory to source-managed instructions, and recovery memory to
checkpoint anchors. These classes may be joined by refs and digests but must
not be merged into a competing runtime root.

Rebind on objective, target, authority, capability, selected-claim,
classification, event-cursor, or owner-fact change. Stop or request context
when a required owner projection is missing, a context transition is
invalidated, a material effect is unsettled, or privacy classification is
unresolved. The binding and receipt remain report-only and grant no phase,
authority, approval, acceptance, completion, or settlement effect. Their
machine-checkable owner is the
[AI Execution Envelope Contract](../../spec/ai-execution-envelope/contract-overview.md#context-tool-and-memory-join).

## Instruction Execution Admission

Mode selection is not execution admission. Before a material execution or
after a completion claim, a consumer may supply an
`instruction-execution-admission/v1` packet to the report-only
[Instruction Execution Admission Contract](../../assessment/engineering-gate/instruction-execution-admission/contract.md).
The packet keeps structural validity separate from operational verification
and binds:

- sanitized instruction identity, content digest, and revision;
- one selected mode and the exact operation-catalog digest;
- `pre_execution`, `post_execution`, or `phase_transition` evaluation stage;
- requested versus observed Task Root/worktree/HEAD/tree;
- capability and separately owned effect-authority evidence;
- an independently evidenced `issue-execution-intake/v2` `execute_now`
  decision for mutating modes, without treating readiness as effect authority;
- separately bound roadmap plan revision, source-phase projection, canonical
  phase projection and revision, checkpoint, predecessor disposition, and
  stage-appropriate contiguous transition evidence without treating a
  projection as authority;
- assignment acknowledgement, output and validation, completion signal,
  Dispatch completion, release disposition, and per-resource settlement;
- a unique evidence index that resolves the exact digest, fresh origin, and
  role-appropriate evidence for each owner, plan, checkpoint, transition,
  snapshot, completion, and settlement ref;
- deterministic integrity without raw prompts, transcripts, credentials,
  private reasoning, or runtime-private locators.

The report kind is `instruction-execution-admission-report/v1`, with decision
`report_only_candidate`, `require_context`, `not_admitted`, or
`legacy_unverified`. Every result remains `report_only`, has
`authorityEffect: none`, and sets `acceptedAsEvidence: false`. Self-report,
mode selection, or a report-only recommendation cannot create effect authority,
accept output, advance a phase, or settle a resource. Legacy evidence that does
not opt into v1 remains backward compatible and unverified.

`loop` and `orchestration` inherit every `single_task` exact-target,
single-writer, bounded workspace, and effect-authority requirement. In
pre-execution, current resources cannot already be completed, released, or
retained. A distinguishable `pre_existing` retained resource is compatible
only when it names a separately evidenced retention owner, sanitized reason,
wake condition, and settlement receipt; every other pre-existing settlement
state is fenced.
Transition evidence is non-empty for `phase_transition` or a changed
source-phase/canonical-phase ID, state, revision, or digest, and its endpoints
bind those projections. An empty chain is valid only for same-projection
`pre_execution` with an explicit not-applicable predecessor. Roadmap plan
revision is not a phase-projection comparison field.

## Mode Transition And Promotion

Mode selection and mode transition are separate decisions. Selection answers
which structural shape the normalized facts require. Transition answers
whether the current revision may move to that selected shape and, after a
separately authorized effect, whether the new shape was observed.

Use the report-only
[AI Execution Mode Transition Contract](./mode-transition/contract.md)
for this boundary. Its primary ladder is:

```text
communication -> investigation -> single_task -> loop -> orchestration
```

Promotion records every adjacent boundary even when one macrostep requests a
farther target. The intermediate vertices are evidence boundaries, not claims
that useful work executed in every mode. Demotion records the reverse path and
requires affected resources to settle. `session_control` is an orthogonal
suspend/resume branch and returns to the saved primary mode before a separate
reclassification.

The catalog field `transitionTargets` lists possible reassessment candidates;
it is not an atomic executable-edge list. Every transition binds expected and
observed source revisions, rejects stale requests, and keeps requested,
selected, effected and observed state distinct. The checker remains
`report_only`, has `authorityEffect: none`, and cannot select or effect a live
mode.

### Composition Across Turns

A conversation may use several modes over time, but one objective and
mode-state revision has exactly one effective primary mode. Treat a material
change as a sequential transition. Treat a temporary lower-scope activity as a
bounded nested segment only when the parent mode, outer completion obligation,
owner, authority ceiling, and settlement responsibility remain unchanged.

The allowed containment order follows the primary ladder: investigation may
contain communication; single task may also contain investigation; loop may
also contain a single task; orchestration may also contain a loop. A parent may
contain any still-lower primary mode, but a lower mode cannot contain a higher
one. `session_control` contains no ordinary work and only suspends or resumes a
saved primary mode.

Every turn records its objective relation, prior observed state, canonical
event cursor, context transition, five memory-class actions, document-manifest
revision, outer-obligation state, and component rubric. Follow
[Multi-Turn Mode Composition Governance](mode-composition/multi-turn-mode-composition-governance.md)
and the
[AI Execution Mode Composition Contract](./mode-composition/contract.md).
Response delivery or nested-segment completion never settles an active parent
by implication.

The deterministic routing input and output represent this boundary with the
optional `continuity` projection and mandatory `continuityDecision` in the
[six-mode route-resolution schemas](../../../loop-architecture/components/execution-routing/algorithms/six-mode-route-resolution/schemas/input.schema.json).
The projection may cross provider-session boundaries, but contains only opaque
portable refs and normalized dispositions. It never embeds a prompt,
transcript, local session path, or runtime handle.

## Mode Profiles

### Communication

Use for a direct explanation, clarification, translation, or ideation response
that needs no workspace read, tool effect, session state, or durable execution
claim. Tool use, repository inspection, or a claim about current state triggers
reassessment before the effect. A conversation is not evidence that a
`pipeline` activated unless at least two ordered stages and their handoff exist.

Completion is the bounded response itself. Do not fabricate source freshness,
tool use, validation, or delivery evidence.

### Investigation

Use for source-backed research, collection, exploration, unknown-cause inquiry,
or current-state information acquisition with `mutationIntent: none`. Select
the smallest relevant owner sources, `artifacts/knowledge/**` items, and project-purpose
`docs/reference/**` views; preserve exclusions, freshness, contradictions,
unknowns, and confidence.

The default execution surface is `local_coordinator_only`, with no execution
topology required. When information acquisition requires multiple material
contributions, promote the operating shape to `orchestration` before dispatch.
That mode may then qualify any registered pattern; neither research
independence nor reviewer count selects `fan_out_fan_in` by itself.

Completion requires a sourced information finding or decision packet with
uncertainty and no mutation. Criteria evaluation of an already bounded subject
is not investigation merely because it is read-only. A recommended fix is not
an implemented fix.

### Single Task

Use for one bounded production or criteria-evaluation output contract and one
primary task boundary. Record effect intent, exact target paths or subject
refs, semantic conflict domains, focused validation, and delivery boundary. A selected project plan is required when
repository policy, materiality, multi-file mutation, public-boundary risk, or
external effect requires one.

`expert_pool` means one evidence-backed specialist route, not several
equivalent workers. `generator_validator` is valid only with a separate
criterion, bounded revision count, and stop policy. Multi-phase work promotes
to `loop`; more than one material contribution promotes to `orchestration`,
after which the architecture Components select the compatible execution
pattern and coordination policy.

Completion requires the exact output, focused validation, effect receipts, and
an honest residual-risk statement. A passing unrelated check or a commit alone
is insufficient.

### Loop

Use for iterative, checkpointed, or multi-phase work. Select one plan revision,
give every executable phase its own plan document, keep mutable phase state in
the runtime-memory boundary, and bind bounded phase/revision budgets and stop
conditions. The common baseline is an ordered `pipeline`; use
`generator_validator` only for a bounded local revision cycle and
`expert_pool` only for explicit route selection.

Every phase starts from a digest-bound checkpoint and ends in a
revision-bound acceptance decision. A worker, test, commit, or roadmap row does
not advance the phase by itself. Multiple material contributions promote the
active operating shape to `orchestration` even when the work still contains
nested loops; the mode transition does not select their architecture.

### Orchestration

Use when at least two material assignments, specialist results, validator
results, branches, lead-owned subareas, or dynamic worker units must be
coordinated into one bounded outcome. Before dispatch, freeze the active slice,
dependency shape, worker cap, output contracts, context capsules, execution
surface, integration owner, selected architecture and coordination-policy refs,
architecture-specific completion rule, interruption policy, and
resource-settlement policy.

Architecture names require their distinct activation evidence during downstream
Agentic Architecture qualification. [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
preserves the neutral contribution facts but does not select a pattern: static
independent lanes may qualify `fan_out_fan_in`; capability routing may qualify `expert_pool`;
bounded production/review is `generator_validator`; runtime-discovered work is
`supervisor`; and two or more ownership levels with local synthesis are
`hierarchical_delegation`. Task parentage, Orca lineage, or a coordinator label
does not establish those patterns.

Smoke-test worker placement, input transport acceptance, worker-side Task and
instruction-revision acknowledgement, result delivery, `worker_done`
acceptance, Dispatch closure, terminal disposition, and resource disposition
before material dispatch. Transport acceptance alone is not activation. If any
completion or settlement capability fails, do not create an equivalent wave.
Collapse to `local_coordinator_only` only before activation and only when one
owner can preserve the accepted scope, independence, and output contracts;
otherwise stop for context, replan, or select an alternate adapter.

Completion follows the separately selected architecture: ordered handoffs for
`pipeline`, one justified route for `expert_pool`, bounded criterion-driven
revision for `generator_validator`, complete lane classification for
`fan_out_fan_in`, accepted adaptive assignments for `supervisor`, and local plus
global synthesis for `hierarchical_delegation`. Every variant also requires
exact validator evidence when applicable, scoped integration, delivery
acknowledgement, and mutually compatible terminal states for Task, Dispatch,
worker, worktree, contribution, and resource settlement.

### Session Control

Use for observation or control of one explicitly selected existing session.
Observation, pause, resume, cancel, retry, recovery, transfer, archive, and
checkpoint fork are distinct; a checkpoint fork is a recovery disposition, not
resume. Every mutating action requires the current and expected session
revision, owner policy, causation ref, and result evidence.

A provider resume-last shortcut or a runtime terminal handle is operator
convenience, not a portable session identity or authority source. A
session-control operation does not inherit the target session's source-write,
integration, or external effect authority. Retry is not resume, and recovery
starts from accepted facts and an explicit checkpoint.

## Architecture And Execution-Surface Compatibility

Compatibility means a pattern can express the mode; it does not prove the
selected runtime can activate it.

| Mode              | Simplest viable pattern                                                 | Conditional patterns                 | Default execution consequence                                                                           |
| ----------------- | ----------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `communication`   | direct response; `pipeline` remains unactivated unless two stages exist | none                                 | coordinator response only                                                                               |
| `investigation`   | no execution topology                                                   | none                                 | promote to `orchestration` before coordinating multiple material contributions                          |
| `single_task`     | `pipeline`                                                              | `expert_pool`, `generator_validator` | one owner; several contributions require orchestration                                                  |
| `loop`            | `pipeline`                                                              | `expert_pool`, `generator_validator` | one checkpointed owner unless reassessed                                                                |
| `orchestration`   | `pipeline`                                                              | all six registered patterns          | selected-pattern dispatch, contribution completion/composition, validation, integration, and settlement |
| `session_control` | no execution topology                                                   | none                                 | operate only on the selected session; multi-session contributions require reassessment                  |

Record pattern `selected`, `activated`, `completed`, `accepted`, and
`converged` separately. A selected pattern may validly fall back before
activation.

### Architecture Routing Facts

Do not select a pattern from role names or a desire for parallelism. Compare
ordered dependencies, lane independence, context partitionability, evidence
diversity, validation separability, aggregation readiness, dynamic discovery,
ownership levels, expected coordination cost, and verified capability/lifecycle
behavior.

- `pipeline` needs at least two ordered stages and an output-to-input edge.
- `fan_out_fan_in` needs at least two independent lanes, bounded shared input,
  and one aggregation owner; conflicting writes or missing lifecycle completion
  disqualify it.
- `expert_pool` needs materially different candidate capabilities, a selected
  route reason, and rejected route reasons.
- `generator_validator` needs separate authorship and validation, exact
  criteria, bounded revision, and a stop policy.
- `supervisor` needs runtime discovery, adaptive assignment, a worker cap,
  interruption policy, aggregation owner, and verified lifecycle readiness.
- `hierarchical_delegation` needs at least two non-overlapping ownership levels,
  local synthesis, escalation, and global fan-in.

When the expected benefit does not exceed context duplication, handoff, fan-in,
wait, and settlement cost, use a simpler compatible pattern.

## Tool And Command Responsibility

The common operation catalog references runtime capability IDs, reusable tool
knowledge IDs, and hook paths. It intentionally does not embed provider CLI
flags or project package commands.

- `artifacts/knowledge/tools/**` owns version-aware reusable Orca, Codex, Git,
  GitHub, and other tool capability profiles.
- `artifacts/knowledge/operations/**` owns portable operating procedures and
  safe fallback rules.
- `docs/reference/**` composes those claims with this repository's owner
  documents, scripts, paths, and observed versions.
- the selected tool adapter and live preflight own exact target resolution and
  effect receipts.
- the AI execution envelope owns only the digest-bound join between selected
  context, tool policy, and memory cursor plus the report-only step receipt; it
  does not become a tool, knowledge, memory, or authority owner.

A command appearing in a guide does not authorize its execution. Destructive
Git operations, session control, external publication, and source delivery
retain their normal authority checks.

## Reassessment And New Instructions

The primary ladder is:

```text
communication -> investigation -> single_task -> loop -> orchestration
```

Active promotion is adjacent so that each newly required context, capability,
budget, and evidence boundary is evaluated. `session_control` is a separate
branch that suspends and later resumes a named primary mode. Materialize the
canonical path and revision fence through the mode-transition contract before
any separately authorized mode effect.

When a new instruction arrives during active work:

1. freeze new affected mutation and capture objective/plan revisions, target
   HEAD, assignment set, dirty state, and governing digests;
2. map impact through paths, semantic domains, dependencies, contracts,
   validation, contribution lineage, and external effects;
3. collect current acknowledgements from affected owners and synthesize one
   impact packet;
4. require the appropriate decision when the active slice changes materially;
5. checkpoint affected lanes and preserve contributions;
6. publish one next objective and plan revision;
7. deliver revision-bound change envelopes and record delivery separately from
   acknowledgement;
8. rebind or fence affected assignments, invalidate only affected validation,
   and keep dependent fan-in fenced;
9. rerun readiness, worktree settlement, and shared-worktree preflight before
   resuming.

Use
[Active Work Change Impact Review](../../work/active-work-change-impact/active-work-change-impact-governance-structure.md)
and
[Work Objective Change Propagation](../../work/active-work-change-impact/contract.md)
for the machine-facing procedure.

## Checkpoint, Rollback, And Recovery

Rollback never deletes or rewrites canonical work history. Select an explicit
session and checkpoint; do not infer “latest” as the intended target. Reconcile
event position, session and projection revisions, checkpoint digest, Git HEAD
and tree, dirty manifests, ownership, validation, and external effects.

Before a recovery mutation, create a safety checkpoint and choose exactly one
accepted mode:

- `resume` keeps current source state and refreshes derived state;
- `restore_owned_paths` restores only accepted digest-bound resources;
- `fork_from_checkpoint` preserves current state and starts an isolated
  workspace from the selected anchor.

Stop on the first uncontained failure, preserve the safety checkpoint, rerun
only invalidated validation, increment the recovery epoch, and resume after
canonical, projection, worktree, and ownership reconciliation. Follow the
[Checkpoint Recovery Hook](../../work/session-handoff-resume/runtime-work-session-governance.md) and
[Work History, Checkpoint, And Recovery Contract](../../work/session-handoff-resume/work-history-checkpoint-recovery-contract.md).

## Runtime Compatibility Boundary

Some consumer runtimes expose legacy compatibility profiles for workflow,
worker, loop, and parallelism budgets. Those profiles are not the canonical
operation catalog. In particular, a common mode may be compatible with a
multi-agent pattern while the consumer runtime profile lacks
`agent_dispatch` or a worker budget. Keep that pattern selected/report-only or
promote to an operating shape whose effective capability policy supports it;
never infer activation from catalog compatibility.

Promotion of an operating shape is not promotion of a report-only checker to
runtime enforcement. Enforcement remains a separately owned lifecycle and is
outside this transition contract.

## Stop Conditions

Stop, rescope, or require context when:

- a mode, role, pattern, model, branch, or tool name is being used as authority;
- a non-communication mode lacks its bounded context or required plan;
- a higher-precedence shape is present but incomplete;
- mutation is requested while the mode remains `investigation`;
- an unbounded revision, worker wave, hierarchy, or retry is proposed;
- a pattern has no distinct output contract, aggregation, or execution surface;
- a new instruction changes active work without impact review and checkpoint;
- checkpoint identity, ownership, target revision, or effect state is unknown;
- completion is inferred from a worker, commit, PR, or worktree state while
  lifecycle or resource settlement diverges;
- a report-only profile is presented as effective runtime enforcement.
