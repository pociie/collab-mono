# Workflow Pattern Execution Governance Structure

## Purpose

This report-only package operates an already accepted canonical agent workflow
pattern. It turns a six-mode/pre-route candidate, or an independently validated
dynamic-loop blueprint, into bounded activation, wave, handoff, synthesis,
checkpoint, completion, observation, and resource-settlement evidence.

The package supports exactly the canonical `pipeline`, `fan_out_fan_in`,
`expert_pool`, `generator_validator`, `supervisor`, and
`hierarchical_delegation` identifiers. It imports that vocabulary from the
[phase pattern selection vocabulary](../issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json)
through the machine-readable
[kernel registry](./pattern-kernel-compatibility/policy/workflow-pattern-kernels.json).
The set is the closed owner-reviewed kernel set for this framework revision,
not a global catalog of provider or context strategies.

Version 2 is the active writing contract. It separates pattern configuration,
execution strategy/evidence, late-bound responsibility slots, generic execution
units and handoffs, state-conditional output accounting, lifecycle, validation,
delivery resolution, and settlement. The v1 schema, reader, and fixtures remain
compatibility-only; deterministic migration first validates v1, retains the
portable source ref/digest, references rather than invents present-output
evidence, preserves valid non-present terminal classifications as classified
v2 accounting, and returns non-accepted `require_context` when strategy proof
is absent. Unix absolute, every tilde-user form, Windows absolute, UNC and
drive-relative forms, `file:`, `local:`, backslash, and traversing source refs
are rejected before migration can propagate them.

`status` is `report_only` and `authorityEffect` is `none`. A valid record proves
declared structure and local invariants only. It never activates a worker,
grants a capability, accepts an output, mutates canonical state, or delivers a
commit by itself.

## Artifact Layout

```text
artifacts/agent-loop/work/workflow-pattern-execution/
  workflow-pattern-execution-governance-structure.md
  loop.yaml
  schemas/workflow-pattern-execution-record.schema.json
  schemas/workflow-pattern-execution-record-v2.schema.json
  examples/README.md
  examples/<canonical-pattern>.example.json
  scripts/check_workflow_pattern_execution_record.cjs
  scripts/check_workflow_pattern_execution_record_v2.cjs
  scripts/execute_workflow_pattern_v2.cjs
  scripts/migrate_workflow_pattern_execution_v1_to_v2.cjs
  scripts/test_check_workflow_pattern_execution_record.cjs
  skill/execute-workflow-pattern/
    SKILL.md
    agents/openai.yaml
    references/execution-protocol.md
  skill/loop-operation/
    SKILL.md
    agents/openai.yaml
    references/
    scripts/loop_inventory.py
```

## Entry Contract

Execution consumes, but does not create or accept:

- one accepted six-mode/pre-route workflow candidate or one validated
  `dynamic-loop-blueprint/v1` reference and digest;
- the claim-bundle ref and digest; when the candidate derives from architecture
  research, an optional complete packet, application, projection, accepted
  claim, route revision, candidate, and research-join provenance binding;
- the effective execution envelope, objective and phase revision;
- resolved assignments, exact output refs, ownership/read/write/resource
  claims, and a separate integration owner;
- an exact adapter capability/lifecycle probe covering placement, worker-side
  Task acknowledgement, bounded output delivery, `worker_done` acceptance,
  Dispatch closure, terminal disposition, and resource disposition;
- finite worker, wave, Task, retry, time, context, and tool budgets;
- one `prompt-engineering-contract/v1` ref per materially distinct model-backed
  consumer or stage, with a role-scoped Knowledge Projection; both must use
  portable repository or knowledge refs rather than absolute, home-relative,
  Windows drive/UNC, `file:` URI, or `local:` refs;
- an independent validation contract and a post-validation delivery handoff.

Missing or conflicting facts remain explicit and return the record to
pre-route resolution. Neither `input_accepted`, terminal presence, nor a
`worker_done` signal satisfies a later lifecycle state.

Research provenance is additive for non-research workflows. When present, it
must bind the same candidate ref and digest as the execution input and may be
used only with an accepted pre-route candidate. Its presence still grants no
route, activation, validation, acceptance, delivery, or settlement effect.

## Owned Execution Seam

This package owns reusable, pattern-specific rules for:

- activation evidence after selection;
- bounded wave construction and concurrency caps;
- revision-bound inter-role handoffs and acknowledgements;
- lossless pattern-specific aggregation, dissent, and incomplete-result
  classification; `fan-in` applies only to `fan_out_fan_in`;
- checkpoint, recovery, retry-fingerprint, and stop policies;
- completion evidence that exactly mirrors every pattern-declared output in the
  input and required-output contracts, then accounts for each output as present
  or with a typed non-output terminal classification;
- monotonic lifecycle evidence that never permits a negative or absent earlier
  state beside a positive later state;
- independent validation whose owner is distinct from synthesis and every
  contributing owner, with complete `independentFromRefs` coverage;
- observation joins and data-quality limitations;
- terminal, claim, Task, Dispatch, worker, and other resource settlement, with
  every Task and worker bound to its declared activation owner;
- the validated handoff to a registered session-slice delivery adapter.

It does not own pattern selection, reusable coverage-gap decisions,
agent/profile semantics, prompt bodies, authority or capability grants,
protected gates, source ownership, independent validation, acceptance, Git
integration, pull requests, release, canonical runtime mutation, or final
delivery.

## Provider-Neutral Subject Operation Port

[`subject-topology-operation-contract.md`](./subject-topology-operation-contract.md)
is the runtime-neutral handoff for actual Agent Architecture and Agent Swarm
operation. The request content-binds native route, mode-reasoning, Artifact
reuse, Pattern, topology, and coordination decisions. The Subject runtime then
owns actor instantiation, reusable Agent-profile application, role allocation,
typed packet exchange, recovery, and its result.

The returned v2 receipt distinguishes `selected`, `activated`, and `operated`.
It resolves exact profile-application records, Subject packets, provider-runtime
attestations, the v2 Workflow execution record, independent validation, and
settlement. An evaluation Controller may consume and diagnose that receipt but
cannot select the Subject topology, author a packet, impersonate an Agent role,
or turn benchmark success into operation evidence. Provider adapters translate
this port; they do not own its reusable meaning.

## Why This Is A Separate Package

- [Agent review](../../assessment/agent-review/agent-review-governance-structure.md) selects
  and operates review architectures, reviewer independence, correction, and
  review evidence. This package may execute an already selected review pattern
  but does not choose review mode or accept its findings.
- [Issue worktree orchestration](../issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
  owns issue intake, lane planning, worktree topology, live orchestration, PR
  candidate fan-in, and work-item reconciliation. This package is reusable
  outside issue-driven work and cannot create Tasks or worktrees.
- [Execution supervision](../../observation/execution-supervision/execution-supervision-governance-structure.md)
  evaluates active-work checkpoints and recommends intervention. This package
  records the selected pattern's interruption and recovery requirements but
  does not supervise or control workers.
- [Dynamic loop composition](../../spec/dynamic-loop-composition/contract.md)
  decides whether a reusable coverage gap justifies a finite blueprint. This
  package only consumes a validated blueprint or reusable-loop candidate.
- [Session slice delivery](../session-slice-delivery/session-slice-delivery-governance-structure.md)
  validates accepted contributions and owns commit/checkpoint/final-report
  semantics. This package references its architecture adapters after
  independent validation and does not duplicate them.

## Role Separation

| Role                           | Owns                                                                                 | Must not own                                           |
| ------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| coordination-only orchestrator | activation checks, bounded waves, handoffs, aggregation routing, checkpoint requests | source mutation, validation, acceptance, integration   |
| bounded implementer            | one exact claimed source output                                                      | independent validation, result acceptance, integration |
| selected specialist            | one capability-scoped advisory output                                                | route selection, authority expansion, acceptance       |
| independent validator          | exact candidate and declared criteria                                                | candidate mutation, source ownership, integration      |
| synthesis owner                | lossless classification and dissent retention                                        | rewrite lane evidence or infer acceptance              |
| integration owner              | accepted handoff and scoped integration                                              | validation or acceptance of an unvalidated output      |

The loop manifest keeps `fixedAgents` empty. Kernels own reusable responsibility
classes, cardinality, and separation constraints, while assignments resolve
late through registered, dynamic, or third-party profiles. The registry stores
only reusable `registered` and `third_party` profiles; `dynamic` identifies a
late-bound execution-record profile that is deliberately absent from the
registry. Runtime bindings are conditional and revision-bound; a profile name
is not assignment, capability, authority, or execution evidence. Registered
and third-party bindings must resolve exactly, slot IDs must be unique, and a
dynamic profile cannot collide with a registry identity.

Execution strategies are separately federated and namespaced. A strategy binds
an execution-surface category, supported kernels, capability/evidence schemas,
budgets, and pre-activation fallback. It may add evidence but cannot weaken
pattern invariants, authority, validation, acceptance, delivery identity, or
settlement. Provider identity is strategy metadata, never a pattern.

## Pattern Contracts

| Pattern                   | Required activation and operation evidence                                                                                                                                                                                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pipeline`                | at least two ordered stage units, exact acknowledged adjacent output-to-input handoffs, `terminalOutputRef` equal to the final stage's sole output, and validation/delivery `candidateRefs` bound only to that terminal output                                                                      |
| `fan_out_fan_in`          | one immutable shared input consumed directly by at least two distinctly assigned lane units, acknowledged lane-to-synthesis handoffs only, unique output refs, concurrency cap, predeclared aggregation, complete output classification, and validation/delivery bound only to the synthesis output |
| `expert_pool`             | at least two capability candidates, exactly one `specialist` route unit, selected and rejected route reasons, fallback policy, selected specialist output, and validation/delivery bound only to that declared specialist output                                                                    |
| `generator_validator`     | separate generator and validator, config/validation `criteriaRef` equality, finite revision budget, attempt digests/fingerprints/decisions, and rejection of repeated fingerprints                                                                                                                  |
| `supervisor`              | dynamic assignment rule, distinct correlated orchestration `workerRef` resources bounded by `workerCap`, Task cap, frozen Task set, aggregation owner, exact acknowledged Task-to-synthesis handoffs, validation/delivery bound only to the synthesis output, and correlated resource settlement    |
| `hierarchical_delegation` | exactly one root, valid parent/depth/branch relations, non-overlapping subareas, child-output input coverage, one exact acknowledged child-to-parent handoff for every non-root subtree, and validation/delivery bound only to the root synthesis output                                            |

Every pattern preserves failures, blocked/deferred work, missing evidence, and
dissent. Outer synthesis cannot relabel a failed nested output as success.

## Lifecycle Identity

`selected`, `activated`, `completed`, `accepted`, and `converged` are separate
states bound to separate evidence:

- selection comes from accepted pre-route evidence;
- activation requires pattern-specific materialization, nonempty capability
  refs, and capability payload validation through the selected strategy schema;
- completion requires every execution-unit `declaredOutputRefs` value to appear
  exactly once in `outputAccounting.entries`, then to be present or have a
  kernel-allowed typed terminal classification. Accounting becomes complete
  only when every entry category is listed in the kernel's `requiredStates`;
  `classificationStates` alone does not grant completeness. A `completed` unit has only
  present outputs; a `classified` unit has only non-present classified outputs;
  pending or active units have only evidence-free `pending` output entries and
  force `outputAccounting.complete=false`; and positive lifecycle completion
  cannot retain a pending or active unit;
- acceptance requires an independent accepted validator decision on the exact
  candidate refs/digest and criteria revision; each `decisionEvidence` item is
  typed and identity-bound, `independentFromRefs` covers all non-validator
  owners, and lifecycle acceptance evidence resolves only to those typed refs.
  Validator and lifecycle acceptance evidence cannot reuse any candidate-owned
  semantic identity. The checker collects that set by typed fields rather than
  name suffix: every registry/schema/semantic-validator/policy/strategy/
  delivery/profile/kernel/slot/parent-chain ID; objective, assignment, input,
  execution-unit, output, handoff, candidate and digest; non-acceptance
  lifecycle evidence; resource-universe/settlement identity; and Task,
  Dispatch, worker, terminal, claim, or other runtime receipt/resource ref.
  Typed decision evidence, generator validator evidence, and accepted-lifecycle
  evidence remain external only when their distinct identities are absent from
  that candidate-owned set;
- convergence requires the delivery handoff to repeat the exact validated
  candidate refs and digest plus a distinct binding and digest for
  `declaredResourceUniverse`; settlement must match every declared resource's
  ref, kind, owner, and expected disposition, and derive `overall=settled`.

Each lifecycle slot accepts exactly its own reached state or `not_reached`:
`selected`, `activated`, `completed`, `accepted`, and `converged` cannot appear
in any other slot. Reached states form one monotone prefix; once one slot is
`not_reached`, no later slot may be reached, and only reached states carry
evidence.
An execution report is executable or accepted as checker evidence only when
`lifecycle.selected.state=selected` also carries nonempty selection evidence;
a selected strategy cannot substitute for lifecycle selection.

Task creation, placement or Task-acknowledgement receipts, `input_accepted`,
terminal presence, `worker_done`, `worker_done` acceptance, wave completion,
terminal/resource disposition, commit existence, or an Orca card status never
implies a later state or serves as lifecycle acceptance evidence.

`deliveryResolution.disposition=delivered` is valid only after the exact
candidate refs/digest and criteria revision have an identity-bound, independent
accepted validator decision, lifecycle acceptance cites that typed decision,
and lifecycle convergence is reached. Pending validation or `not_reached`
acceptance therefore cannot be delivered. `pending`, `ready`, `skipped`,
`failed`, and `blocked` preserve non-delivery outcomes without manufacturing a
successful transition.

A typed terminal classification is a pattern-owned non-output disposition
(`rejected`, `deferred`, `blocked`, `failed`, `unresolved`, or `undispatched`)
with the exact v2 accounting ref `classification:<outputRef>:<disposition>`;
the pattern-specific lane, attempt, or Task subject supplies that output-state
binding.
Fan-out lane, generator-attempt, and supervisor-Task classifications may account
for their corresponding declared outputs this way. An `accepted` disposition,
pipeline stage output, specialist output, synthesis output, or hierarchy local
synthesis must be present; a free-standing classification ref cannot hide a
missing output.

## Prompt Quality Boundary

Material model-backed consumers bind
[`prompt-engineering-contract/v1`](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
and `knowledge:ai:prompt-design-quality-engineering` by stable reference. Start
with `direct_zero_shot`; add only methods with activation evidence, bounded
samples/branches/depth/revisions/tool calls, named failure modes, and rollback
or stop behavior. Each consumer receives a role-scoped Knowledge Projection.

Tracked records retain contract refs, digests, method IDs, budgets, evaluation
refs, and limitations. Prompt bodies, private reasoning, transcripts, secrets,
credentials, mutable runtime handles, and absolute local paths remain outside
tracked artifacts.

Prompt contract and Knowledge Projection refs fail closed when expressed as a
Unix absolute path, any tilde-user path, Windows absolute, UNC or drive-relative
path, `file:` URI, `local:` scheme, backslash path, or traversing path. Stable
repository-relative paths and `knowledge:` refs remain portable.

## Guaranteed Local References

- [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [AI Execution Routing Policy](../../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json)
- [Canonical Pattern Vocabulary](../issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json)
- [Dynamic Loop Composition Contract](../../spec/dynamic-loop-composition/contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Prompt Design And Quality Engineering](../../../knowledge/ai/prompt-design-and-quality-engineering.md)
- [Operational Observability Contract](../../observation/execution-supervision/operational-observability/contract.md)
- [Session Slice Delivery Adapter Registry](../session-slice-delivery/architecture-adapters.json)
- [Execution Protocol](skill/execute-workflow-pattern/references/execution-protocol.md)
- [Loop Operation Skill](skill/loop-operation/SKILL.md)

## Discovered Evidence

Each execution discovers the current objective/phase revision, accepted
candidate or blueprint digest, effective envelope, assignment and claim set,
exact output locations, capability probe, budgets, prompt-contract bindings,
Knowledge Projections, worker and handoff receipts, validation decision,
observations, delivery handoff, and resource dispositions.

These mutable facts are not guaranteed by this package and are never inferred
from a terminal, branch, path, profile, Task, or worktree name. Mutable runtime
state belongs under the runtime-private memory boundary; sanitized immutable
execution evidence may be projected under the repository's run-artifact
boundary.

## Governance Fitness And Guardrails

Framework governance owns canonical vocabulary, six-mode routing, agent
responsibility, prompt quality, observability, delivery, and lifecycle rules.
This package owns the discriminated record and report-only checker. Runtime
owners supply current capabilities, assignments, authority, validation, and
settlement evidence.

Stop or return to pre-route resolution on unknown patterns, stale candidates,
missing aggregation, aliased Task/Dispatch/worker/terminal/output refs, absent
per-unit orchestration receipts, unbounded iteration/delegation, self-validation,
semantic input/runtime/output/handoff/candidate ref reuse as validation,
non-portable tracked refs, unresolved or reordered delivery adapter lineage, an
execution-unit/output/lifecycle state mismatch, an output-contract mismatch, a
pipeline terminal that is not the final ordered stage output, an incomplete or
self-bound resource universe, owner/disposition drift, an unsafe retained-reason
ref, or unsettled resources. Do not promote this checker into the central strict
governance gate without separate lifecycle hardening, representative pilots,
migration, rollback, false-positive review, and owner acceptance.

## Reporting

Report the pattern execution ref; objective and phase revision; accepted input
and envelope refs; pattern configuration; wave/assignment/output matrix;
handoff receipts; classification and dissent; lifecycle states; validation;
checkpoint/recovery; observations and join limitations; delivery adapter
handoff with exact candidate/output identity; complete declared-resource
settlement with sanitized retention reasons; findings; and exact next
owner/action.

The committed fixtures symmetrically demonstrate all six canonical patterns.
Each one declares its pattern outputs, delivery and settlement receipts,
independent validation, and post-validation delivery handoff. The
fan-out/fan-in fixture additionally demonstrates immutable shared input,
bounded independent lanes, and predeclared lossless fan-in.

## Update Rules

- Re-read the canonical vocabulary and session-slice adapter registry before a
  pattern or adapter change.
- Add a failing fixture before strengthening a semantic rule.
- Preserve existing records as historical evidence; version breaking schema
  changes and provide migration guidance.
- Reassess routing when objective, effect, contribution graph, capability,
  lifecycle readiness, source conflict, or delivery boundary changes.
- Keep prompt bodies and runtime locators out of source changes.

## Research And Evidence Pointers

- `knowledge:operation:agent-workflow-pattern-selection-evaluation` supplies
  pattern-selection research and cautions; this package consumes the accepted
  result rather than duplicating it.
- `knowledge:ai:prompt-design-quality-engineering` supplies prompt-method,
  context, evaluation, privacy, and stopping claims.
- Pre-route workflow resolution and the operational observability contract
  define lifecycle identities, delivery evidence, outcome joins, and
  report-only limitations.
