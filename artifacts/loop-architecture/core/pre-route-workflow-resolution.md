# Pre-Route Workflow Resolution

## Purpose

Pre-route workflow resolution turns a plan, prompt request, route evidence, or
loop package profile into report-only agent workflow evidence before execution
or route contracts are finalized.

It exists to catch problems that simple linear loop plans often miss:

- unclear phase ownership;
- hidden dependency between supposedly independent work;
- missing fan-in criteria after parallel review;
- validation that checks completion but not root cause;
- token-heavy exploration caused by rereading the same context;
- slow execution caused by serializing independent review work;
- false confidence from assigning agents without distinct output contracts.

Pre-route workflow resolution is evidence. It is not a runtime driver, route
contract mutation, socket payload, persisted lifecycle entity, or hard gate until
lifecycle hardening explicitly promotes it.

## Position In Loop Architecture

Use pre-route workflow resolution after source evidence is identified and before
a loop plan, route expectation, or execution slice commits to a workflow shape.

When the evidence is a broad or expensive plan, apply
[Plan Execution Efficiency Governance](plan-execution-efficiency-governance.md)
first. Pattern selection should operate on the accepted active slice rather
than assuming the full roadmap is one execution unit.

```text
request or plan evidence
  -> loop/workflow boundary
  -> routing fact normalization
  -> six-mode structural decision
  -> phase candidate extraction
  -> evidence signal detection
  -> compatible pattern comparison
  -> execution surface selection
  -> role, communication, hook, skill, and tool binding
  -> report-only workflow candidate
  -> plan, route, or execution decision
```

The same source evidence may produce different projections for a plan document,
conversation route expectation, prompt-run diagnostic, or runtime capability
snapshot. Common loop architecture owns the mechanics. Context packages own
domain-specific mappings.

## Evidence-First Rule

Do not start from a fixed phase list.

1. Read the plan, prompt request, package profile, source files, tests, and
   existing artifacts that define the current work.
2. Identify the loop or workflow boundary.
3. Normalize the dimensions from the
   [routing policy catalog](../package/ai-execution-routing-policy-catalog.json)
   and preserve missing or conflicting facts.
4. Select the smallest complete structural mode before architecture. Work
   purpose alone never selects the mode, and a non-compensatory blocker cannot
   be offset by a score.
5. Extract phases from that evidence.
6. Detect the evidence signal for each phase.
7. Compare compatible patterns, including rejected candidates, and select the
   simplest pattern that preserves dependencies, independence, validation,
   aggregation, and recovery.
8. Select the execution surface when the pattern needs workers, subagents,
   dispatch, or coordinator-only provenance.
9. Bind roles, communication, hooks, skills, tools, validation, interruptions,
   observations, and configuration refs.
10. Bind role-specific context capsules, revision limits, validation retry
    boundaries, and tool fallbacks when execution cost is material.
11. Bind primary, nested, context-defined, and inferred patterns to delivery
    adapters that define contribution, aggregation, decision and commit
    authority, partial completion, recovery, and metric semantics.
12. Keep the result report-only unless lifecycle hardening accepts enforcement.

## Completion And Successor Resolution

Before treating a phase, review, collection activity, freeze, delivery, or
runtime path as next work, apply
[Completion And Successor Governance](completion-and-successor-governance.md).
Record the current requested-scope completion level first. Classify every
successor as selected, dormant, excluded, blocked-selected, or completed.

Only a selected successor may extend the current execution graph. The existence
of a stronger future claim or an external entry gate does not make a completed
implementation scope incomplete. If a roadmap remained planned while an
out-of-band candidate was built, reconcile it as one implementation candidate;
do not fabricate prior transitions or repeatedly request them as unfinished
work.

Before successor dispatch, apply the
[Successor Activation Contract](../package/successor-activation-contract/README.md).
Route status inspection and generic continuation to `no_selection`. Route an
explicit outcome to the reusable successor coordinator, which must preserve
stage-specific owners, persona evidence class, role incompatibilities, and
effect authorizations. A persona may specialize communication and evidence
projection but cannot answer for a human, create consent, prove reviewer
independence, or widen authority.

Phase names from previous reports are examples. They are not canonical phases.

## Routing Decision Packet

Before pattern selection, record:

- the exact routing-policy catalog ref/digest and target objective revision;
- required dimension values with source, confidence, conflicts, and unknowns;
- mode candidates classified as eligible, selected, incomplete, or rejected;
- triggered non-compensatory blockers and missing context;
- the selected mode's operation envelope;
- architecture candidates, expected benefit, coordination cost, minimum
  activation evidence, disqualifiers, and runtime readiness;
- selected primary/nested patterns, fallback, reassessment triggers, and stop
  conditions.

Use component observations, not one authority-like score. In particular,
parallelization readiness combines lane independence, context partitionability,
aggregation readiness, write-conflict count, and lifecycle readiness, while
coordination overhead retains handoffs, pattern-specific aggregation,
duplicated context, waits, and settlement work. Evidence or validation
independence must record source/framing or author/validator correlation; agent
count alone is insufficient.

A change to objective, effects, iteration, contribution graph, capability,
lifecycle readiness, material source conflict, or session action invalidates
the affected routing decision and requires reassessment from the normalized
facts.

## Multi-Turn Mode Composition

Reassess the six-mode decision at every new turn before reusing the prior route.
Classify the objective relation as unchanged, refined, replaced, or a control
action, and keep turn sequence, objective revision, mode-state revision, phase
revision, event cursor, context digest, and document-manifest revision separate.

There is always one effective primary mode. Cross-turn composition is either a
canonical sequential transition or a bounded lower-mode segment under an
unchanged higher primary mode. A lower segment may complete its own response,
finding, or task packet, but it cannot complete the parent objective, inherit
new authority, or discard an unsettled outer obligation.

Use [Multi-Turn Mode Composition Governance](multi-turn-mode-composition-governance.md)
and the report-only
[composition contract](../package/ai-execution-mode-composition-contract/README.md)
to bind context and memory actions, document lifecycle, saved mode,
provenance, and the noncompensatory rubric. Continue to use the separate
mode-transition contract for an actual primary-state change. Composition
evidence grants no execution, phase, effect, acceptance, or settlement
authority.

## Execution Evidence Rule

A workflow candidate is not execution evidence by itself.

Do not treat these as proof that the selected architecture ran:

- a role table in a plan document;
- a list of candidate agents or reviewers;
- a pattern name such as `fan_out_fan_in`;
- a validation command that passed without checking the role output contracts.

Execution evidence exists only when the selected workflow produces the artifacts
named by its output contracts. For a fan-out/fan-in phase, that usually means:

- a shared evidence packet or inventory used by every reviewer;
- one bounded finding packet per reviewer role;
- a fan-in report that classifies accepted, rejected, deferred, and unresolved
  findings;
- validation evidence that maps back to the fan-in decision.

If a plan selects agent roles but does not name where these artifacts will be
written, keep the workflow candidate report-only and do not claim the role-based
execution is complete.

## Pattern Lifecycle And Outcome Identity

A pattern name is a selection hypothesis, not one boolean execution state.
Every material pattern execution should carry one stable
`patternExecutionRef`, the exact objective and phase revision, the primary
pattern, nested patterns, and these distinct states:

| State       | Required evidence                                                                                     | Must not be inferred from                                   |
| ----------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `selected`  | evidence signals, expected benefit, simplest viable baseline, rejected candidates and reason codes    | a role or agent catalog                                     |
| `activated` | pattern-specific input, role/worker start receipts, and required binding materialization              | Task creation, terminal presence, or `input_accepted` alone |
| `completed` | every required output contract and aggregation/routing artifact                                       | `worker_done` or terminal status alone                      |
| `accepted`  | validator evidence bound to the exact output and phase revision                                       | completed output or passing unrelated validation            |
| `converged` | terminal-compatible phase, Run, Task, worktree, contribution, delivery/PR, and settlement projections | acceptance, commit, PR creation, or worktree status alone   |

Pattern metrics use one of these states explicitly. An execution that was not
selected does not enter an activation denominator. A selected but non-activated
pattern is distinct from a failed activated pattern. An unmeasured pattern is
neither successful nor failed.

Primary and nested patterns are non-exclusive. End-to-end reporting uses one
`root_total` allocation. Component comparison may instead use one declared
`exclusive_assignment`, but must not sum both views as total token, cost, or
worker time.

## Pattern-Specific Activation Evidence

Use these minimum records before crediting a pattern as activated or completed:

| Pattern                   | Activation evidence                                                                                               | Completion evidence                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `pipeline`                | at least two ordered stages with an explicit output-to-input edge                                                 | each stage output exists and the terminal stage meets its contract                                     |
| `fan_out_fan_in`          | shared input, at least two independent bounded lanes, and an aggregation rule                                     | every required packet is synthesized, rejected, deferred, or unresolved in one fan-in artifact         |
| `expert_pool`             | at least two candidate capabilities, selected specialist and route reason, and rejected candidate reasons         | the selected specialist output is accepted and non-selected candidates did not perform equivalent work |
| `generator_validator`     | separate generator and validator bindings, criteria, revision limit, and stop policy                              | validator accepts an exact attempt or the bounded loop closes as rejected/blocked                      |
| `supervisor`              | dynamic assignment evidence, worker cap, bounded Task contracts, interruption policy, and final aggregation owner | assigned outputs are synthesized and every worker resource is settled or explicitly retained           |
| `hierarchical_delegation` | at least two ownership levels, non-overlapping subarea boundaries, escalation and final synthesis contracts       | every level produces local synthesis before the parent-level synthesis and resources settle per level  |

Specialist names do not prove an expert pool. A coordinator with static workers
does not prove supervision. Task parentage or worktree lineage does not prove a
hierarchy. Keep these patterns `selected` or `unmeasured` until their distinct
records materialize.

## Handoff Delivery Evidence

Every inter-role handoff and completion signal should preserve separate,
idempotent evidence for:

1. intent and exact target Dispatch/capability binding;
2. bounded input or output reference and revision;
3. send acceptance or typed rejection;
4. receiver/coordinator acknowledgement;
5. canonical Task or phase reconciliation;
6. fallback or supersession when delivery is rejected, unknown, or stale.

A send attempt, terminal echo, or local `worker_done` is not delivery. A
rejected completion signal cannot support `completed` or `accepted` unless a
distinct reconciliation receipt binds the same output to canonical state.

## Pattern Observation And Cost Join

Use the report-only
[Operational Observability Contract](../package/operational-observability-contract/README.md)
to record pattern lifecycle and data quality. High-cardinality refs remain in
the observation/trace record; bounded metric dimensions use the catalog.

Token, cost, and worker-time efficiency require an exact join chain:

```text
usage -> session -> Dispatch -> Task -> phase revision
      -> pattern execution -> accepted output -> delivery/convergence
```

If any required edge is partial or unavailable, report join coverage and the
missing edge. Do not emit token-per-accepted-outcome, cost-per-success, or a
pattern efficiency comparison. Separate wall, queue, active-worker,
validation/rework, and fan-in-wait time; summed worker time is not wall time.

## Execution Surface Selection

Pattern selection is incomplete when a role-based or parallel pattern does not
state how it will be operated.

Use [Execution Provenance Governance](execution-provenance-governance.md) to
select one of these execution surfaces:

- `orca_orchestration` when task, dispatch, and worker completion provenance are
  required;
- `codex_subagent` when Codex subagents can perform independent bounded work;
- `local_coordinator_only` when workers are unavailable, inappropriate, or the
  slice is small enough for coordinator-owned execution.

The execution surface must name:

- where role output artifacts will be written;
- which ordered stages, parallel waves, specialist route, bounded attempts,
  dynamic tasks, or delegation levels will run;
- what provenance fields completed role packets must include;
- which pattern-specific aggregation or result report records the execution
  matrix, using a fan-in report only for `fan_out_fan_in`;
- which validation report checks provenance and artifact materialization.
- which delivery adapter stack turns accepted pattern outputs into a commit set,
  checkpoint, and final report.

Before activating a worker-backed pattern, bind one exact adapter capability
probe for the selected version, worktree, HEAD, and instruction revision. The
probe must independently verify placement, worker-side Task acknowledgement,
bounded output delivery, `worker_done` acceptance, Dispatch closure, terminal
disposition, and resource disposition. `input_accepted` verifies transport only.
Missing or failed probe stages keep the pattern selected-but-not-activated.

A coordinator-only or alternate-adapter fallback may replace a failed execution
surface only before activation and only when it preserves every required output
and independence contract. After activation, a material surface change requires
change-impact review and one successor revision; it must not be reported as a
silent collapse. A repeated unchanged capability fingerprint closes equivalent
dispatches for the current revision.

If these are not known before execution, keep the selected architecture
report-only and record the missing mode as an unresolved decision.

## Pattern Signal Matrix

Use evidence signals instead of fixed phase names.

| Phase evidence signal              | Primary pattern candidate | Nested pattern candidate | Construction rule                                                                                            |
| ---------------------------------- | ------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Ordered evidence handoff           | `pipeline`                | `generator_validator`    | Build an ordered workflow where each output becomes the next input, then validate completion evidence.       |
| Independent review across criteria | `fan_out_fan_in`          | `expert_pool`            | Fan out the same evidence to bounded reviewers, then synthesize accepted, rejected, and unresolved findings. |
| Capability-specific branching      | `expert_pool`             | `pipeline`               | Select the specialist capability, policy, or route first, then execute the selected path in order.           |
| Produce, validate, revise          | `generator_validator`     | `pipeline`               | Produce a bounded output, validate it against explicit criteria, then revise or stop.                        |
| Dynamic worker assignment          | `supervisor`              | `fan_out_fan_in`         | Let a coordinator assign bounded work, collect worker evidence, then synthesize the result.                  |
| Multi-level ownership              | `hierarchical_delegation` | `supervisor`             | Delegate to area leads when one coordinator cannot preserve ownership and evidence boundaries alone.         |

The primary candidate is still rejected when its catalog disqualifiers are
present or its minimum activation evidence cannot be produced. Record that
rejection and select the next simplest compatible pattern; do not silently
rename the same execution shape.

## Workflow Binding Rules

Pattern selection is incomplete until the workflow candidate states what must be
bound to the selected pattern.

| Selected pattern          | Workflow tendency                            | Required binding evidence                                                    |
| ------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------- |
| `pipeline`                | Ordered handoff between roles or checkpoints | input evidence, output contract, validation ref, stop condition              |
| `fan_out_fan_in`          | Independent review and synthesis             | reviewer roles, shared evidence refs, aggregation rule, synthesis contract   |
| `expert_pool`             | Capability or policy route selection         | capability refs, specialist role requirements, selected route reason         |
| `generator_validator`     | Bounded output and validation cycle          | generator role, validator role, validation criteria, revision or stop policy |
| `supervisor`              | Coordinator delegates bounded worker tasks   | worker cap, task contracts, aggregation rule, interruption policy            |
| `hierarchical_delegation` | Area leads own nested synthesis              | lead roles, subarea boundaries, escalation rule, final synthesis contract    |

Pattern binding is also incomplete when its result boundary has no named
evidence artifacts. The boundary should say which outputs are required, how
conflicts or rejected outputs are retained, what counts as a stop condition,
and which validation evidence proves the exact result. A fan-in gate adds
lane-complete classification when `fan_out_fan_in` is selected.

Pattern binding is also incomplete when selected roles have no execution surface or
provenance requirements.

## Improvement Model

Pre-route workflow resolution should make the improvement over a simple loop plan
visible. A plan or report should state which dimensions matter for the current
work and how the selected architecture improves them.

| Dimension            | What to measure                                                                                       | How workflow architecture helps                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Root-cause discovery | unresolved finding count, repeated failure category, missing owner notes                              | phase ownership, role specialization, and lossless result reconciliation expose why the work failed instead of only where it failed |
| Token use            | evidence files read, repeated context reads, output size, delegated packet size                       | context selection and role-specific packets reduce rereads and prevent every worker from loading all evidence                       |
| Speed                | critical-path steps, parallelizable reviews, blocked wait time, validation duration, aggregation cost | work runs in parallel only when independence is proven and duplication plus synthesis remains cheaper than serial work              |
| Quality              | validation coverage, contract coverage, rejected findings, residual risk                              | generator-validator loops and explicit output contracts prevent vague completion claims                                             |
| Governance safety    | hard gate count, report-only findings, tool grants, policy widenings                                  | report-only first and explicit tool grants prevent premature enforcement or accidental permission widening                          |
| Reusability          | phase candidate reuse, skill binding reuse, hook reuse                                                | evidence-oriented candidates can be reused across plan, prompt, and runtime projections without binding implementation classes      |
| Routing quality      | candidate coverage, reassessment count, false route, rework, residual risk                            | joined decision/outcome evidence improves intake questions without converting metrics into authority                                |
| Convergence safety   | dispatch/delivery/release gaps, retained resources, checkpoint age, recovery fan-out                  | explicit lifecycle and recovery boundaries prevent premature completion and unsafe pattern reuse                                    |

## Report-Only First

The first implementation of a workflow candidate should be one of:

- report-only resource evidence;
- read-only projection;
- diagnostic prompt-run projection;
- route expectation evidence;
- runtime capability evidence.

It should not become:

- persisted loop lifecycle state;
- hard validation gate;
- socket payload change;
- runtime driver override;
- concrete agent implementation binding.

Promote a report-only finding only through lifecycle hardening, and only after
the finding has repeated value, a stable contract, and a rollback path.

## Anti-Patterns

| Finding                             | Response                                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| `agent_inflation`                   | Merge roles or require distinct output contracts before adding agents.                          |
| `fake_specialization`               | Define capability boundaries or remove the specialist role.                                     |
| `unbounded_orchestration`           | Add budget, worker cap, maximum revision count, or interruption policy.                         |
| `roadmap_executed_as_slice`         | Derive a bounded active slice and delivery boundary before dispatch.                            |
| `full_context_fan_out`              | Create role-specific context capsules and keep cross-role history with the coordinator.         |
| `late_baseline_discovery`           | Run format, validation, resource, and tool preflight before implementation.                     |
| `global_retry_for_local_change`     | Rerun the smallest invalidated scope and reserve full acceptance for integration boundaries.    |
| `duplicated_evidence_projection`    | Keep repeated execution facts in one canonical ledger and generate or reference views.          |
| `pattern_mismatch`                  | Change the primary pattern or split the extracted phase.                                        |
| `missing_aggregation_policy`        | Add synthesis, quorum, voting, or veto rules.                                                   |
| `declared_roles_without_evidence`   | Add required artifact refs and finding packet outputs before claiming execution.                |
| `completion_without_reconciliation` | Keep the loop incomplete until every required output is present or terminally classified.       |
| `pattern_without_execution_surface` | Select and record execution surface and provenance requirements before claiming execution.      |
| `subagent_output_not_materialized`  | Write worker output to the required artifact before result reconciliation uses it as evidence.  |
| `provenance_missing`                | Keep the role incomplete or coordinator-executed until provenance is recorded.                  |
| `worker_done_without_artifact`      | Treat worker completion as supporting evidence only until the role artifact exists.             |
| `missing_interruption_policy`       | Add structured interruption and resume material.                                                |
| `missing_observation_policy`        | Add observation category or keep the phase non-reusable.                                        |
| `missing_delivery_adapter`          | Resolve every pattern layer through common delivery governance or a complete extension adapter. |
| `delivery_authority_ambiguous`      | Separate aggregation decision, commit authority, and final session completion ownership.        |
| `boundary_owner_unclear`            | Write owner and non-owner notes before implementation.                                          |
| `public_contract_risk`              | Stop and write a model-change proposal.                                                         |
| `hard_gate_too_early`               | Keep the check report-only until lifecycle hardening.                                           |
| `hidden_memory_dependency`          | Add evidence refs or resume material.                                                           |
| `technology_leak`                   | Move SDK, socket, storage, filesystem, or provider details to adapter/composition evidence.     |
| `pattern_state_collapse`            | Record selected, activated, completed, accepted, and converged as separate states.              |
| `completion_delivery_assumed`       | Require capability, send, acknowledgement, reconciliation, and fallback receipts.               |
| `pattern_cost_double_count`         | Select root-total or exclusive allocation and do not sum nested executions twice.               |
| `efficiency_without_outcome_join`   | Report join coverage; withhold token, cost, or time efficiency until the chain is exact.        |
| `specialist_name_as_expert_pool`    | Require candidate capabilities, route decision, rejected candidates, and selected output.       |
| `coordinator_name_as_supervisor`    | Require dynamic assignment, worker cap, interruption, aggregation, and settlement evidence.     |
| `lineage_as_hierarchy`              | Require level ownership, local synthesis, escalation, and final synthesis evidence.             |

## Stop Conditions

Stop before implementation when the workflow requires:

- changing a public route or runtime contract before read-model compatibility is
  proven;
- adding persisted loop or phase runtime entities;
- changing socket event names or payloads;
- making report-only findings block execution;
- allowing personal settings to widen policy;
- putting route meaning, runtime package construction, or websocket publication
  in the wrong owner;
- binding a concrete agent implementation into a phase definition;
- continuing after pattern mismatch, owner ambiguity, or missing aggregation
  policy is detected.

## Relationship To Plans

Plan documents should use this document to add an `Agent Workflow
Architecture` section. The plan should explain:

- which phases were extracted from the source evidence;
- which pattern was selected for each phase;
- which root-cause risks the pattern is meant to expose;
- which token, speed, quality, and governance dimensions matter;
- which pattern-specific work units may run and in what order;
- what evidence must be reconciled at the selected pattern's result boundary;
- which execution surface and provenance requirements apply;
- which delivery adapter, aggregation, commit, recovery, and metric rules apply;
- which findings remain report-only.

The plan should also reference its readiness review when execution cost is
material: active slice, context capsules, preflight, validation ladder, retry
policy, canonical evidence strategy, budgets, and tool fallback.
