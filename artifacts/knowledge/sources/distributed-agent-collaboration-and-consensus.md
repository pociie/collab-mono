# Distributed Agent Collaboration And Consensus

## Knowledge Identity

- Knowledge ID: `knowledge:source:distributed-agent-collaboration-consensus`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `agent orchestration, bounded deliberation, active-owner continuity, runtime architecture transition, decentralized task redistribution, leader election, replicated control state, hierarchical tracing, and comparative evaluation`
- Owners: `loop-architecture, agent-operation, runtime, and engineering assurance owners`
- Tags: `agent, orchestration, debate, consultation, handoff, lease, fencing, runtime-transition, contract-net, auction-consensus, work-stealing, hysteresis, rollback, leader-election, raft, hierarchy, shadow-evaluation`
- Last reviewed: `2026-08-25`
- Review cadence: `90 days or on selected provider, workflow, continuity, or evaluation-contract revision`
- Content revision: `distributed-agent-collaboration-consensus/v2`
- Reuse role: `source analysis and report-only distributed-collaboration decision evidence`

## Summary

Agent opinion aggregation, bounded deliberation, active-owner transfer, leader
election, replicated state, and human acceptance solve different problems and
must not share one implicit `consensus` meaning. The smallest safe composition
keeps the canonical workflow kernel, optional collaboration protocol,
ownership/continuity lifecycle, runtime execution strategy, and evaluation
record separate.

Manager-style orchestration can remain a root bottleneck even when workers run
in parallel. Hierarchical local synthesis can reduce root fan-in, but it needs
lossless evidence and dissent retention, distinct subtree ownership, exact
handoffs, checkpoint recovery, and comparable workload measurements before an
efficiency claim is credible.

Changing an active architecture is a separate control problem. A safe candidate
needs persistent and localized diagnosis, a consistent snapshot that retains
in-flight channel state, exact task partitioning, bounded allocation protocol,
quiescence or another qualified safe point, newer owner epochs and fencing,
anti-oscillation controls, rollback, and the same-workload comparison. Contract
Net, auction-consensus, and work stealing have different applicability and do
not create execution, ownership, validation, or acceptance authority.

## Scope And Applicability

Use this analysis when designing or evaluating moderated debate, group
consultation, peer owner transfer, hierarchical delegation, synthesis-owner
recovery, provider-backed lease/election, or central-versus-hierarchical shadow
pilots. It applies to report-only contracts and future runtime qualification.

It does not establish current provider compatibility, atomicity, live runtime
support, acceptable recovery time, a production quorum, a replicated-storage
requirement, or authority to activate any mechanism. SDK handoff semantics are
interaction evidence only; project claims, leases, worktrees, validation,
acceptance, integration, and settlement remain governed locally.

## Context And Domain Facets

| Facet ID                                  | Dimension             | Scheme and value refs                                      | Scope and combination rule                                                                                                                | Valid interval or observed at | Evidence refs                                                     | Limitations                                          |
| ----------------------------------------- | --------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------- |
| `facet:collaboration:repository-revision` | temporal              | `scheme:time:repository-revision`; `2026-08-24`            | Applies to the current workflow, session, observability, and rubric contracts and combines conjunctively with the runtime-evidence facet. | observed 2026-08-24           | `source:local:runtime-session`, `source:local:workflow-registry`  | Later contract revisions can invalidate mappings.    |
| `facet:collaboration:runtime-evidence`    | technical-environment | `scheme:environment:evidence-state`; `report-only-offline` | Applies to Markdown, JSON schema, deterministic checker, and fixture evidence; excludes a live provider or orchestration runtime.         | current bounded baseline      | `source:local:workflow-registry`, `source:local:observability`    | No live capability or failure distribution.          |
| `facet:collaboration:authority`           | organizational        | `scheme:authority:effect`; `none`                          | Every claim and projection is decision support and cannot compose into execution, owner, acceptance, integration, or promotion authority. | invariant                     | `source:local:runtime-session`, `source:local:engineering-rubric` | Existing owners still decide thresholds and effects. |

Culture, language, jurisdiction, and stakeholder preference are `unknown` or
not applicable to this source baseline. They must not be inferred from agent,
provider, repository, team, locale, or worktree identity.

## Semantic Model And Typed Relationships

| Concept ID                               | Concept type | Abstraction level | Scheme ref                            | Scope note                                                                 | Claim refs                                         |
| ---------------------------------------- | ------------ | ----------------- | ------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------- |
| `concept:collaboration-protocol`         | pattern      | A3                | `scheme:distributed-collaboration/v1` | Bounded speaking, claim, termination, and dissent behavior; not ownership. | `claim:collaboration:protocol-shape-separation`    |
| `concept:active-owner-transfer`          | mechanism    | A2                | `scheme:distributed-collaboration/v1` | Digest-, claim-, lease-, epoch-, and fencing-bound owner transition.       | `claim:ownership:handoff-not-transfer`             |
| `concept:leased-owner-continuity`        | pattern      | A3                | `scheme:distributed-collaboration/v1` | Manual or provider-backed synthesis-owner recovery.                        | `claim:continuity:leased-owner-before-replication` |
| `concept:replicated-control-state`       | capability   | A4                | `scheme:distributed-control-state`    | Several replicas retaining one canonical durable control log.              | `claim:continuity:leased-owner-before-replication` |
| `concept:hierarchical-shadow-comparison` | mechanism    | A2                | `scheme:workflow-evaluation/v1`       | Paired central fan-in and hierarchical local-synthesis evaluation.         | `claim:evaluation:noncompensatory-shadow`          |

| Relation ID                               | Source ref                               | Relation type | Target ref                        | Origin            | Claim/evidence refs                                | Context facet refs                        |
| ----------------------------------------- | ---------------------------------------- | ------------- | --------------------------------- | ----------------- | -------------------------------------------------- | ----------------------------------------- |
| `relation:continuity:uses-transfer`       | `concept:leased-owner-continuity`        | uses          | `concept:active-owner-transfer`   | explicit_authored | `claim:ownership:handoff-not-transfer`             | `facet:collaboration:authority`           |
| `relation:replication:related-continuity` | `concept:replicated-control-state`       | related_to    | `concept:leased-owner-continuity` | explicit_authored | `claim:continuity:leased-owner-before-replication` | `facet:collaboration:runtime-evidence`    |
| `relation:comparison:evaluates-protocol`  | `concept:hierarchical-shadow-comparison` | related_to    | `concept:collaboration-protocol`  | explicit_authored | `claim:evaluation:noncompensatory-shadow`          | `facet:collaboration:repository-revision` |

The relationships are typed associations and use dependencies. They are not
`is_a` relationships and do not transfer authority.

## Projection Materialization Profiles

| Profile ID                                   | Record kind                     | Purpose and eligible consumer                                                                           | Canonical inputs and selection rule                                                                                         | Maximum disclosure | Materialization and persistence boundary                          | Refresh, deletion, and fallback                                                                 | Authority effect |
| -------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------- |
| `profile:collaboration:knowledge-projection` | `knowledge-projection/v1`       | Architecture and pilot planning consumers.                                                              | Select accepted claims, facets, limitations, and source refs by exact collaboration competency question.                    | D3                 | Durable profile; projection instance is derived and digest-bound. | Refresh on this page or source revision; fall back to D1 summary.                               | `none`           |
| `profile:collaboration:execution-context`    | `execution-context/v1`          | One named pilot, validator, or continuity consumer.                                                     | Materialize only the admitted protocol, transfer, continuity, metric, and unresolved-gap claims required by the assignment. | D4                 | Consumer-specific ephemeral record outside the reusable store.    | Delete at task boundary; fail closed when authority, workload, or provider evidence is missing. | `none`           |
| `profile:collaboration:knowledge-graph`      | `knowledge-graph-projection/v1` | Search and typed traversal across protocol, transfer, continuity, replication, and evaluation concepts. | Derive only explicit concept, claim, source, relation, and facet IDs from exact content digests.                            | D2                 | Disposable graph; never canonical knowledge or runtime state.     | Rebuild on page digest change; fall back to Markdown and claim/source tables.                   | `none`           |

## Bias And Coverage Assurance

| Bias ID                                     | Bias class                | Stage      | Risk mechanism                                                                               | Detection evidence                                                | Mitigation and counterevidence                                                                          | Residual limitation                                     | Review owner                |
| ------------------------------------------- | ------------------------- | ---------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------- |
| `bias:collaboration:vendor-framing`         | systemic                  | collection | Vendor examples can favor their own orchestration and runtime model.                         | source-family inventory and local-boundary comparison             | retain several provider/infrastructure sources and local owner contracts; require runtime qualification | no independent multi-provider live cohort               | knowledge review owner      |
| `bias:collaboration:success-survivorship`   | statistical-computational | evaluation | Successful fixtures can suppress stale, failed, abstaining, minority, and recovery outcomes. | negative/adversarial fixture coverage and missing-evidence counts | retain typed failure, dissent, unavailable, and no-quorum outcomes; use noncompensatory gates           | synthetic failures do not estimate production incidence | engineering assurance owner |
| `bias:collaboration:compression-preference` | human                     | evaluation | Lower root payload can be preferred despite lost evidence or dissent.                        | evidence- and dissent-retention ratios                            | gate quality and retention before comparing compression or coordinator load                             | owner-selected non-inferiority threshold is unavailable | pilot evaluation owner      |

This source set contains vendor documentation, public infrastructure
documentation, a primary consensus paper, and local owner contracts. Vendor
examples can favor their own execution model; the protocol paper does not
establish fit for agent collaboration; and local fixtures can encode project
framing. Mitigate these limits with explicit counterexamples, provider-neutral
schemas, frozen workloads, failed and dissenting observations, fault injection,
and independent review.

Do not infer superiority from documentation volume, popularity, agent count,
one successful fixture, or compression alone. Preserve missing, stale,
minority, abstaining, failed, and unavailable evidence. Mandatory authority,
fencing, recovery, privacy, evidence-retention, and settlement failures cannot
be compensated by lower latency, token use, or coordinator load.

## Knowledge Claims

| Claim ID                                           | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                               | Confidence | Source refs                                                                                                |
| -------------------------------------------------- | -------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `claim:collaboration:manager-handoff-separation`   | source         | constraint, interface | Manager-style orchestration retains control and final synthesis, while an SDK handoff changes the active agent within a run; neither behavior implements this project's claim/lease ownership transfer.                                 | high       | `source:openai:multi-agent`, `source:openai:handoffs`, `source:local:runtime-session`                      |
| `claim:collaboration:protocol-shape-separation`    | inference      | rule, procedure       | Independent concurrent consultation and iterative group discussion require different kernel bindings; iterative discussion additionally needs bounded participants, turns, termination, and dissent handling.                           | high       | `source:microsoft:agent-patterns`, `source:local:workflow-registry`                                        |
| `claim:ownership:handoff-not-transfer`             | inference      | constraint, risk      | Message or handoff delivery is insufficient for active ownership; exact acceptance, claim/lease transition, a newer epoch, and stale-owner fencing are separate required facts.                                                         | high       | `source:local:runtime-session`, `source:etcd:election`, `source:kubernetes:leases`                         |
| `claim:continuity:leased-owner-before-replication` | inference      | decision, rationale   | A manual or provider-backed leased-owner strategy is the smaller candidate for one synthesis-owner continuity problem; replicated-log consensus is considered only when several replicas must retain one canonical durable control log. | high       | `source:raft:paper`, `source:etcd:election`, `source:kubernetes:leases`                                    |
| `claim:observability:hierarchical-causality`       | source         | procedure, evidence   | Parent/child spans and span links can represent hierarchical synthesis and handoff causality, while high-cardinality owner and handoff identities remain outside bounded metric dimensions.                                             | high       | `source:opentelemetry:traces`, `source:local:observability`                                                |
| `claim:evaluation:noncompensatory-shadow`          | inference      | rule, risk            | Central fan-in and hierarchical local synthesis are comparable only under the same workload, criteria, execution profile, budget, population, and sampling policy; safety and quality gates precede bottleneck comparisons.             | high       | `source:nist:measurement`, `source:local:engineering-rubric`, `source:local:observability`                 |
| `claim:transition:consistent-safe-point`           | inference      | rule, procedure       | An active topology change must separate structural change from application work, isolate the affected closure, and use a consistent snapshot or adapter-equivalent safe point so in-flight work is neither omitted nor duplicated.      | high       | `source:kramer-magee:dynamic-change`, `source:chandy-lamport:snapshot`, `source:local:adaptive-transition` |
| `claim:allocation:protocol-separation`             | source         | rule, interface       | Contract Net negotiates announced tasks, auction-consensus iterates bundle building and conflict resolution, and work stealing lets idle workers pull eligible ready work; they are not interchangeable consensus meanings.             | high       | `source:smith:contract-net`, `source:mit:cbba`, `source:blumofe-leiserson:work-stealing`                   |
| `claim:allocation:partial-replanning-boundary`     | source         | procedure, constraint | CBBA partial replanning can reduce resetting to an affected bundle scope, but convergence and result claims remain conditional on the declared scoring, communication, and problem assumptions.                                         | medium     | `source:mit:cbba-partial-replanning`                                                                       |
| `claim:transition:anti-oscillation`                | inference      | rule, risk            | Entry/exit separation, persistence, stabilization windows, cooldown, movement budgets, and rollback suppress architecture flapping; their thresholds remain workload- and owner-selected rather than universal.                         | high       | `source:kubernetes:hpa-behavior`, `source:local:adaptive-transition`                                       |

## Sources And Provenance

| Source ID                                | Authority        | Locator                                                                                                                                                                                              | Revision or observation                | Supports                                                                                   | Limitations                                                                                            |
| ---------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `source:openai:multi-agent`              | primary-external | [OpenAI Agents SDK multi-agent orchestration](https://openai.github.io/openai-agents-python/multi_agent/)                                                                                            | observed 2026-08-24                    | `claim:collaboration:manager-handoff-separation`                                           | SDK control model; not a cross-session ownership protocol.                                             |
| `source:openai:handoffs`                 | primary-external | [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)                                                                                                                | observed 2026-08-24                    | `claim:collaboration:manager-handoff-separation`                                           | Run-local handoff behavior does not grant project authority.                                           |
| `source:microsoft:agent-patterns`        | primary-external | [Microsoft AI agent orchestration patterns](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns)                                                               | observed 2026-08-24                    | `claim:collaboration:protocol-shape-separation`                                            | Vendor architecture guidance; local runtime parity remains unverified.                                 |
| `source:raft:paper`                      | primary-external | [In Search of an Understandable Consensus Algorithm](https://raft.github.io/raft.pdf)                                                                                                                | USENIX ATC 2014 paper                  | `claim:continuity:leased-owner-before-replication`                                         | Replicated-log consensus, not agent opinion or human acceptance.                                       |
| `source:etcd:election`                   | primary-external | [etcd concurrency election API](https://etcd.io/docs/v3.6/dev-guide/api_concurrency_reference_v3/)                                                                                                   | v3.6 documentation observed 2026-08-24 | `claim:ownership:handoff-not-transfer`, `claim:continuity:leased-owner-before-replication` | Adapter atomicity and failure behavior need project qualification.                                     |
| `source:kubernetes:leases`               | primary-external | [Kubernetes Leases](https://kubernetes.io/docs/concepts/architecture/leases/)                                                                                                                        | observed 2026-08-24                    | `claim:ownership:handoff-not-transfer`, `claim:continuity:leased-owner-before-replication` | Lease metadata alone does not implement project transition receipts.                                   |
| `source:opentelemetry:traces`            | primary-external | [OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/)                                                                                                                       | observed 2026-08-24                    | `claim:observability:hierarchical-causality`                                               | Trace model does not select local metric budgets or acceptance rules.                                  |
| `source:nist:measurement`                | primary-external | [NIST AI Measurement and Evaluation](https://www.nist.gov/ai-measurement-and-evaluation)                                                                                                             | observed 2026-08-24                    | `claim:evaluation:noncompensatory-shadow`                                                  | General measurement program; thresholds remain project-owned.                                          |
| `source:local:runtime-session`           | owner-document   | [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)                                                                                                   | current branch revision                | `claim:collaboration:manager-handoff-separation`, `claim:ownership:handoff-not-transfer`   | Governance intent does not prove first-class runtime records.                                          |
| `source:local:workflow-registry`         | owner-document   | [Workflow Pattern Registry Contract](../../agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/contract.md)                                                                      | current branch revision                | `claim:collaboration:protocol-shape-separation`                                            | Closed-kernel and report-only registry boundary.                                                       |
| `source:local:observability`             | owner-document   | [Operational Observability Contract](../../agent-loop/observation/execution-supervision/operational-observability/contract.md)                                                                       | current branch revision                | `claim:observability:hierarchical-causality`, `claim:evaluation:noncompensatory-shadow`    | Catalog validity does not create measurements.                                                         |
| `source:local:engineering-rubric`        | owner-document   | [Engineering Decision Rubric Contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                                                                               | current branch revision                | `claim:evaluation:noncompensatory-shadow`                                                  | Report-only criteria do not grant promotion authority.                                                 |
| `source:kramer-magee:dynamic-change`     | primary-external | [The Evolving Philosophers Problem: Dynamic Change Management](https://doi.org/10.1109/32.60317)                                                                                                     | IEEE TSE 1990                          | `claim:transition:consistent-safe-point`                                                   | General distributed-software change model; local agent runtime capability remains unverified.          |
| `source:chandy-lamport:snapshot`         | primary-external | [Distributed Snapshots: Determining Global States of a Distributed System](https://www.microsoft.com/en-us/research/publication/distributed-snapshots-determining-global-states-distributed-system/) | ACM TOCS 1985                          | `claim:transition:consistent-safe-point`                                                   | Assumptions of the original channel model must be translated per adapter.                              |
| `source:smith:contract-net`              | primary-external | [The Contract Net Protocol](https://cse-robotics.engr.tamu.edu/dshell/cs631/papers/smith80contract.pdf)                                                                                              | IEEE Transactions on Computers 1980    | `claim:allocation:protocol-separation`                                                     | Negotiation protocol does not provide project ownership, validation, or acceptance.                    |
| `source:mit:cbba`                        | primary-external | [Consensus-Based Bundle Algorithm](https://acl.mit.edu/projects/consensus-based-bundle-algorithm)                                                                                                    | observed 2026-08-25                    | `claim:allocation:protocol-separation`                                                     | Allocation guarantees are conditional on problem and scoring assumptions.                              |
| `source:mit:cbba-partial-replanning`     | primary-external | [Partial Replanning for Decentralized Dynamic Task Allocation](https://people.csail.mit.edu/nbuckman/pdfs/aiaa2019.pdf)                                                                              | AIAA SciTech 2019                      | `claim:allocation:partial-replanning-boundary`                                             | Multi-agent task-allocation evidence; not direct evidence for this runtime.                            |
| `source:blumofe-leiserson:work-stealing` | primary-external | [Scheduling Multithreaded Computations by Work Stealing](https://doi.org/10.1145/324133.324234)                                                                                                      | JACM 1999                              | `claim:allocation:protocol-separation`                                                     | Bounds rely on fully strict computations and do not cover arbitrary effectful agent tasks.             |
| `source:kubernetes:hpa-behavior`         | primary-external | [HorizontalPodAutoscaler behavior](https://kubernetes.io/docs/reference/kubernetes-api/autoscaling/horizontal-pod-autoscaler-v2/)                                                                    | observed 2026-08-25                    | `claim:transition:anti-oscillation`                                                        | Stabilization is analogous control-loop evidence, not a direct architecture-transition implementation. |
| `source:local:adaptive-transition`       | owner-document   | [Adaptive Agent Architecture Transition Contract](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/adaptive-agent-architecture-transition/contract.md)                            | current branch revision                | `claim:transition:consistent-safe-point`, `claim:transition:anti-oscillation`              | Report-only project synthesis does not prove live transition support.                                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `implementation owner against primary documentation, the Raft paper, local owner contracts, and deterministic contract fixtures`
- Method: `claim-to-source mapping, interaction/ownership/replication authority separation, counterexample review, schema/checker validation, and negative/adversarial fixtures`
- Residual uncertainty: `no live hierarchical cohort, no qualified election adapter, no fault-injection recovery distribution, no owner-selected non-inferiority threshold, and no proven replicated-control-state requirement`

## Transformation And Evaluation

The page synthesizes external source semantics into project vocabulary and is
therefore lossy. It does not copy provider payloads or protocol algorithms.
The reusable contract evaluation uses closed schemas, deterministic checkers,
and typical/negative/adversarial mutations. Those fixtures establish structural
behavior only. A runtime evaluation must bind exact workload and criteria
digests, execution profile, budgets, capability evidence, traces, observations,
settlement, and independent validation.

## Relationships

- [Distributed Collaboration Contract](../../agent-loop/meta/agent-coordination-policy/distributed-collaboration/contract.md)
- [Adaptive Agent Architecture Transition Contract](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/adaptive-agent-architecture-transition/contract.md)
- `knowledge:source:engineering-loop-algorithms-evaluation`
- `knowledge:operation:agent-workflow-pattern-reliability-runtime`
- `knowledge:operation:work-coordination-promotion-readiness`

## Retrieval Cues

`orchestrator bottleneck`, `hierarchical delegation pilot`, `local synthesis`,
`moderated debate rounds speakers termination dissent`, `group consultation`,
`peer handoff active owner`, `lease epoch fencing`, `synthesis owner failover`,
`leader election`, `Raft agent consensus`, `central fan-in shadow comparison`,
`subtree compression`, `coordinator throughput`, `runtime architecture
transition`, `Contract Net`, `auction consensus`, `CBBA partial replanning`,
`work stealing`, `consistent snapshot`, `quiescence`, `hysteresis`, `cooldown`,
`rollback`.

## Unknowns And Conflicts

- No live hierarchical-delegation runtime cohort currently exists.
- No etcd, Kubernetes, or other provider-backed election adapter is qualified
  for this repository.
- Lease-provider availability can remove an application bottleneck while adding
  control-plane dependency and operational cost; no project comparison exists.
- Local synthesis may reduce root context but can lose evidence, dissent, or
  cross-subtree relationships; retention must be measured independently.
- No requirement currently proves the need for replicated canonical control
  state, membership changes, or a project-owned Raft deployment.
- No registered execution strategy currently has accepted qualification
  evidence for active-workflow runtime transition.
- Work-stealing guarantees for fully strict multithreaded computations do not
  transfer to arbitrary agent tasks with external effects; eligibility must be
  constrained to classified ready and movable work.

## Invalidation And Refresh

Refresh when the workflow kernel/adapter registry, handoff or runtime-session
contract, observability catalog, selected provider election API, OpenTelemetry
trace model, evaluation rubric, workload population, or promotion policy
changes. Quarantine comparative conclusions when any workload, criteria,
profile, budget, population, sampling, or observation digest no longer matches.

## Non-Authority Boundary

This page cannot dispatch an agent, moderate a live debate, transfer a claim or
lease, elect a synthesis owner, reject a stale write, activate a provider,
replicate state, accept a result, settle a resource, select a threshold, or
promote a report-only contract.

## Change History

- 2026-08-25: Added active architecture transition, consistent snapshot,
  Contract Net, auction-consensus/partial replanning, work stealing,
  anti-oscillation, rollback, and generalized comparison evidence and limits.
- 2026-08-24: Added source-backed separation of deliberation, ownership,
  election, replicated state, and acceptance plus hierarchical pilot,
  observability, bias, and noncompensatory evaluation guidance.
