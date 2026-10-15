# Engineering Workset Simulation Loop Contract

## Purpose

This Loop qualifies and operates one bounded external engineering simulation
and emits portable, report-only evidence. It exists so Harbor, Inspect AI, a
future simulation service, or their environment-specific failures do not
become responsibilities of reusable Artifacts or
`artifacts/loop-architecture/**`.

The Loop owns the simulation lifecycle, not the engineering meaning of the
user's task. Reusable Artifacts may be projected into a trial as inputs. Loop
Architecture may choose a route, Workflow, Agent Architecture, or Swarm for an
Artifact-guided arm. Neither surface owns provider installation, task image
construction, Oracle compatibility, trial execution, provider retries, or
container cleanup.

When the Workset comes from a broad plan, the upstream Plan Execution Readiness
Loop first emits `reusable-plan-operation-resolution/v1` from current native
owners. This Loop consumes the later frozen operation and route results; it does
not consume a historical phase as its structure selector.

## Owned Responsibilities

- freeze source, license, population, task, environment, verifier, model,
  effort, budget, and comparison-arm identities;
- materialize one exact operation-level population-shard plan whose provider
  identities remain case-preserving, then require every lane to consume its
  digest rather than independently canonicalize or repartition the population;
- bind every active claim and terminal receipt to one exact frozen population
  item, derive unprocessed items as pending, and prohibit a representative,
  sample, dataset-level, or shard-level observation from supplying another
  item's disposition;
- consume one validated Working Memory Loop binding and retain mutable evidence
  only under that objective-scoped namespace;
- qualify the selected provider adapter and host/platform compatibility;
- materialize run-private tasks and read-only Artifact projections;
- run Oracle before spending model tokens;
- evaluate one protected-first observable readiness checkpoint before model
  execution and one operation-evidence checkpoint after execution;
- keep the controller Agent Architecture distinct from the routed subject Agent
  Architecture and Agent Swarm;
- observe whether the subject topology can actually express and operate its
  declared communication, aggregation, recovery, reassignment, and settlement
  responsibilities;
- project that cooperation through a typed Subject operation receipt whose
  pattern-specific events distinguish delegation, assignment, contribution,
  validation, dissent, aggregation, handoff, reassignment, recovery, and
  resource settlement from Controller intervention, and bind every operated
  event actor to an exact Subject role and reusable Agent profile, with a
  content-digest-verified portable evidence record that binds the profile to
  that Subject-Agent and Agent-runtime operation;
- diagnose a typed Component, Artifact, Workflow, Architecture, Swarm,
  environment, algorithm, or settlement gap without reading or prescribing
  private reasoning;
- acquire a bounded current-source evidence packet for that gap, preserving
  source revisions, freshness, limitations, conflicts, counterevidence, and
  unresolved facts;
- resolve qualified reusable coverage first, then consume the high-level
  `dynamic-artifact-composition-resolution` plan for any residual gap;
- materialize and independently validate at most one bounded run-private
  representation candidate for a recoverable gap, then resume autonomous
  subject agents only when its fingerprint differs from the rejected baseline;
- execute only admitted trial arms and retain normalized observations;
- preserve the requested reasoning effort, allowed profile, observed effective
  effort or explicit unavailability, token usage, cost, and latency for every
  trial without treating provider metadata as private reasoning;
- preserve benchmark outcome separately from Artifact and architecture rubric
  outcomes;
- classify task, provider, platform, verifier, model, Artifact, Composition,
  Workflow, Architecture, Swarm, and evaluator failures without reassignment;
- sanitize the evidence projection; and
- settle every exact trial, container, volume, job, credential, and temporary
  workset resource.

Whole-population progress is reconciled by the Loop Architecture
`population-settlement-accounting` algorithm. A lane-owned terminal reward
closes only its exact queue claim. Dataset and shard totals are derived from
the frozen population, active claims, and unique terminal receipts;
caller-supplied aggregate settled or held counts are not evidence.

## Not Owned

- six-mode semantics, Workflow algorithms, coordination patterns, topology
  transition, or work reallocation;
- Agent, Agent Architecture, Agent Swarm, Gate, Contract, or Checker meaning;
- user-task acceptance, repository integration, Artifact adoption or
  improvement effect;
- provider-independent rubric meaning or reward-gated target selection; and
- product Agent Runtime, Chat Gateway, conversation, or model-execution code.

## Provider Boundary

Provider-specific code and records live under `adapters/<provider>/`. The
Harbor adapter owns Harbor task packaging, CLI/version qualification,
RewardKit compatibility, trajectory collection, and Docker settlement. A
provider adapter cannot redefine this Loop's ports or any reusable Artifact.

Harbor admission is therefore expressed by this Loop's provider, credential,
platform, Oracle, privacy, budget, and semantic qualification receipts. The
project `external-tool-context/v2` contract is scoped to qualified Artifact
Plugin external surfaces; it is not a Harbor admission gate and must not be
extended merely to bypass the Simulation Loop's provider boundary.

## Evidence Boundary

Raw task bodies, prompts, trajectories, credentials, hidden verifier material,
runtime handles, and mutable job state remain under `.collab/memory/**`.
The namespace, session cursor, checkpoints, retention, expiry, and invalidation
rules come from
`artifacts/agent-loop/execution-preparation/working-memory/loop.yaml`; this
Simulation Loop owns provider evidence inside that binding, not the memory
taxonomy or cross-worktree memory policy.
Portable projections contain only revision-bound metadata, digests, normalized
outcomes, typed limitations, and settlement dispositions. A simulation report
is never acceptance evidence by itself.

The portable envelope is defined by
`schemas/engineering-workset-simulation-evidence.schema.json` and checked by
`scripts/check_simulation_evidence.py`. It admits model trials only after the
provider, platform, and complete frozen Oracle population qualify. Benchmark
eligibility requires settled resources; architecture interpretation additionally
requires at least one Artifact-aware observation. These eligibility axes remain
independent of the benchmark reward value.
An arm records its requested and allowed reasoning efforts and reusable profile
reference. Each trial separately records the observed effective effort and
usage, or a typed limitation when the provider cannot expose them. A requested
effort is not accepted as evidence of effective reasoning.

The runtime-private entry request is separately closed by
`schemas/engineering-workset-simulation-request.schema.json` and checked by
`scripts/check_simulation_request.py` before population freeze. It requires an
immutable dataset revision, distinct local and provider task identities,
explicit host and target platforms, an explicit emulation disposition, the
complete task-arm budget, and the Working Memory binding. Provider shorthand
such as `latest`, an inferred task namespace, or an implicit cross-platform
fallback cannot enter an admitted simulation.

The provider-neutral intervention contract is defined under
`algorithms/observable-quality-intervention/`. It consumes route status,
requested effort and observable obligations, topology level and operation
capability, criterion states, evidence digests, and revision budget. It never
consumes private reasoning. Provider adapters may map the two checkpoints to
native step gates but cannot change criterion ownership or turn the decision
into acceptance authority.

The complete six-mode by six-pattern by injected-subject-Swarm population is
formed by `algorithms/combination-workset-planning/`. Low-topology modes become
explicit `no_topology` units; unsupported mode or exact pattern-policy pairs
become explicit incompatibilities and spend no model tokens. The controller
Agent Architecture is never counted as a subject Swarm.

An arbitrary frozen Workset population is assigned to neutral persistent
shards by `algorithms/population-shard-planning/`. It hashes canonical item
identities and emits scheduling metadata with explicit `routingEffect: none`
and `topologySelectionEffect: none`. Queue Coordination consumes those shard
ids only after a runtime owner creates exact revision-bound queue items; neither
the queue nor the provider may reinterpret a shard as a mode or topology.
The population producer, not an individual lane, owns provider identity
canonicalization. Population Shard Planning accepts trimmed NFC identities,
preserves case, and is materialized once per operation. Lanes verify and
consume the exact request and plan digests; a disagreeing re-observation creates
a hold and successor population revision rather than a competing assignment.
Case-preserving provider identities and portable evidence identifiers are
different fields. A provider item such as `Owner/CaseSensitive-Task` remains
unchanged in the population plan and may appear in an opaque `sourceRef`; the
producer derives a separately normalized local `evidenceId` or `taskId` and
binds it to the provider identity digest. It must never lowercase the provider
identity merely to satisfy the portable-id grammar.

A persistent lane id, Hub shard, or coverage perspective is scheduling and
coverage metadata only. It cannot select the prompt's mode. Neutral shards may
contain every mode, Workflow Pattern, Architecture, and Swarm candidate. Every
task first consumes the native six-mode route decision, and
`combination-workset-unit-qualification` requires the selected matrix-unit
mode to equal that exact routed target scope. A task whose observed route does
not match a candidate matrix unit is held or returned for a compatible unit
before model-token admission; neither the lane id nor its coverage perspective
is a substitute decision.

Structural correction is owned by
`algorithms/adaptive-structure-intervention/` and operated by
`artifacts/agents/evidence-governance/architectures/engineering-workset-structure-intervention.supervisor.json`.
Its cycle is
`observe -> diagnose -> research -> reuse -> dynamic compose -> validate -> resume -> evaluate`.
A
checkpoint is an evidence input to this cycle, not the controller's purpose.
Mutable candidate coordination remains under the objective-scoped Working
Memory namespace. Sanitized immutable candidates remain under the exact claim's
`.collab/artifacts/**` boundary and may
only express a communication contract, managed-file binding, Workflow binding,
topology overlay, algorithm candidate, or environment adapter. They cannot
change tracked source, reusable ownership, the subject objective, authority,
or acceptance state. A portable native-owner proposal may be emitted only
after independent baseline-versus-resumed comparison.

The Controller first compares current high-level Component and native Artifact
coverage. It may use a validated non-topology dynamic contract without a native
Architecture or Swarm receipt, provided the plan binds the exact Artifact
digest, Components, validation evidence, finite validity, expiry, invalidation,
fallback, and operation-evidence contract. A topology-bearing dynamic blueprint
requires an exact native Subject topology receipt ref and digest. Dynamic
operation evidence stays separate from Architecture and Swarm reward.

After settlement, the current-session orchestrator—not the Simulation Loop,
lane, queue, or Controller—reviews whether the evidence supports Component
enrichment, native Artifact enrichment, a new independently owned unit,
runtime-only retention, or an external-capability boundary. Direct promotion
of the run-private candidate is neither required nor implied.

When the observed gap can be corrected by making an existing quality
responsibility explicit, the run-private candidate uses
`engineering-workset-quality-obligation-amendment/v1`. It binds the exact
criterion and evidence trigger, Subject topology, recipient roles, observable
outcome and evidence contract, acknowledgement requirement, changed
fingerprint, and invalidation conditions. A Controller message outside this
contract is not a Subject instruction, and an amendment cannot broaden
authority or become proof of operation merely because it was delivered.

The deterministic declaration checker is
`scripts/check_quality_obligation_amendment.py`. It validates the exact
kind/version, portable references, observation-to-application boundary order,
unique obligation and recipient identities, baseline-to-candidate fingerprint
change, report-only/no-authority constants, and the required
`acknowledgementRequired: true` declaration. An observation at
`route_resolution` may only target `pre_execution` or a later boundary; there
is no retroactive route-resolution application boundary. The checker
intentionally does not accept or create an acknowledgement payload. Subject
acknowledgement remains a separate native operation-evidence concern: the
native Workflow Pattern Execution Subject receipt must bind the amendment
digest and obligation ids to Subject-role acknowledgement packets and must be
validated before `resume-changed-fingerprint-workset`. Delivery of a valid
amendment declaration alone never proves that acknowledgement or operation.

## Failure Policy

Mandatory entry or Oracle failure stops later model arms. A changed provider,
platform, source revision, task population, verifier, projection, instruction,
model, or rubric creates a new comparison revision. Failed public worksets are
retained as negative qualification evidence and are not silently filtered.
