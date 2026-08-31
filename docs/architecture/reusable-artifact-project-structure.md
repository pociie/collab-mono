# Reusable Artifact Project Structure

## Decision

Reusable artifacts are organized by `family/domain/unit/native descriptor`.
The domain names the reusable concern, not the framework or first consumer that
introduced it. Consequently Agent, Gate, Workflow, Agent Swarm, and Plugin artifacts
used by Loop Architecture may live under `requirement-realization`; the
`loop-architecture` name remains on the consuming framework Loop and its owned
requirements.

## Ownership Model

```text
Loop-owned Requirement unit
  -> Workflow ref
  -> Agent Architecture ref
  -> Agent Profile refs
  -> Agent Swarm ref when bounded dynamic coordination is needed
  -> Plugin refs when qualified cross-owner capability packaging adds value
  -> Gate refs and exact bindings
  -> Contract / Checker refs
  -> runtime-evidence shape refs
```

Each arrow is a reference across semantic owners. Moving a ref does not move
the responsibility into the consumer.

| Artifact                              | Owns                                                                                                                                                                            | Does not own                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Agent Profile                         | one stable responsibility, evidence, output, decisions, stops, and escalation                                                                                                   | topology, live assignment, or acceptance                                                                   |
| Agent Agency                          | one bounded objective subject, self-directed judgment, evidence, dissent, limitations, accountability, and material-change signaling                                            | planning, capability selection, delegation, authority, effects, task widening, or self-acceptance          |
| Agent Persona                         | goal-conditioned stance, communication, epistemic/collaboration posture, correction, adaptation, and drift behavior inside Agency                                               | identity, expertise, authority, permission, truth, or acceptance                                           |
| Requirement Context Handoff Meta Loop | task- and receiver-bound requirement decomposition, concern slices, semantic identities, corrections, conflicts, unknowns, translation, and acknowledgement                     | Agent home-domain restriction, coordination pattern, transport delivery, authority, or acceptance          |
| User Understanding Delivery           | task- and mode-bound support projection, exact ref/digest/consumer/expiry delivery, individual/team context separation, minimization, correction, and timely rubric checkpoints | identity-wide profiling, team consensus inference, authority, truth, acceptance, or runtime prompt storage |
| Agent Architecture                    | static roles, dependency, independence, handoff, aggregation, and settlement topology                                                                                           | dynamic worker selection or Workflow control flow                                                          |
| Agent Swarm                           | bounded member selection, dispatch, concurrency, aggregation, stop, and resource settlement policy                                                                              | role meaning, live workers, or authority                                                                   |
| Workflow                              | high-level Loop graph and typed inter-Loop handoff                                                                                                                              | Loop-local iteration or embedded Agent/Gate definitions                                                    |
| Gate                                  | one reusable condition, normalized decision, and ref-only compatible Hook attachments                                                                                           | exact placement, Hook procedure, evidence fabrication, permission, or activation                           |
| Gate Hook                             | reusable Gate-evaluation timing, evidence capture, failure constraints, and report-only receipt contract                                                                        | Gate condition, exact consumer placement, permission, or activation                                        |
| Loop                                  | primary Requirement ownership, local Workflow, iteration, recovery, acceptance ordering, and settlement                                                                         | reusable Agent/Gate meaning                                                                                |
| Simulation Loop                       | provider-neutral workset qualification, external trial lifecycle, normalized observations, privacy, and provider-resource settlement                                            | reusable Artifact meaning, Loop Architecture algorithms, provider-independent evaluation, or acceptance    |
| Plugin                                | native capability composition, host projection, execution profiles, supply-chain verification, lifecycle, compatibility, and observability                                      | Skill/Tool/MCP/App semantics, live installation, Tool admission, credentials, effects, or authority        |

## Distributed Descriptor Rule

Requirements, Gates, and Agent profiles evolve independently. Each therefore
owns one native descriptor beside its semantic owner. Do not introduce a
central membership manifest or Concern catalog to restate that ownership.
Consumers reference exact native descriptors, and generated registries remain
disposable discovery projections.

Workflow, Agent Swarm, and Plugin descriptors are different: each file describes one
cohesive composition, so splitting every node into a global catalog would
weaken rather than improve cohesion. Their elements reference independently
owned Loop, Agent, Gate, Skill, Tool, MCP, and App descriptors. A Plugin never
copies the referenced procedure, policy, or effect meaning.

## Framework Specification, Knowledge, Component, And Skill Boundary

`artifacts/loop-architecture/core/**` is removed as a mixed compatibility
surface. Cross-family invariants now live under
`artifacts/loop-architecture/spec/**`; reusable claims, terminology, scope
decision context, and their machine projections live under
`artifacts/knowledge/**`; deterministically realizable framework behavior lives
with its owning `artifacts/loop-architecture/components/**` unit and algorithm.

Functional meaning is expressed by its native artifact even when it was first
described in core prose:

| Content                                                | Native owner                                                                                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| lifecycle, retry, convergence, recovery, or settlement | owning Loop                                                                                                                                         |
| ordering and typed handoff among Loops                 | Workflow                                                                                                                                            |
| reusable responsibility and collaboration topology     | Agent Profile and Agent Architecture                                                                                                                |
| reusable transition or effect condition                | Gate                                                                                                                                                |
| Gate-evaluation timing and receipt behavior            | Gate Hook                                                                                                                                           |
| provider-neutral facts and reusable claims             | External and Knowledge artifacts                                                                                                                    |
| external benchmark/provider operation                  | Simulation Loop with a provider adapter                                                                                                             |
| deterministic framework selection or comparison        | Component Algorithm                                                                                                                                 |
| bounded repeatable operating procedure                 | Skill under the narrowest Loop or Agent context                                                                                                     |
| reusable capability packaging and host projection      | Plugin referencing exact native owners                                                                                                              |
| cross-subject requirement and language reconciliation  | Requirement Context Handoff Meta Loop plus semantic-context-fidelity Gate and Hook                                                                  |
| consumer-bound individual/team user understanding      | User Understanding projection and delivery binding; Human Decision Loop owns HITL acknowledgement, response, correction, and outcome-join lifecycle |

A Skill owns procedure inputs, observable outputs, stop/failure/fallback
behavior, and validation only. It references rather than copies policy,
topology, Gate, Hook, authority, or acceptance meaning. Mixed core documents
must therefore be split: move semantic requirements to the native artifact,
extract only a demonstrated repeatable procedure when one exists, migrate
active consumers, regenerate disposable projections, and then reduce or remove
the core surface.

That extraction is complete. The responsibility split and reusable/runtime
artifact boundary are framework specifications; the stable pre-route router is
owned by `components/execution-routing`; scope hierarchy and ubiquitous
language are Knowledge pages; and the vocabulary is a machine-readable
Knowledge projection. Functional policies live with their Agent, Loop, Gate,
Component, Knowledge, or document owner; the Loop-composition procedure is a
reference of the existing `loop-operation` Skill. No authored compatibility
copy remains under `core/**`.

Component placement follows another non-overlapping test. A high-level
Component owns one cohesive report-only framework decision with typed ports,
compliance, research, and a deterministic algorithm. A Composition owns only
the order, connections, mode activation, injections, and exposed outputs of
those Components. Operational lifecycle, delivery, acceptance, assessment,
improvement, observation, and settlement remain with native functional
artifacts even when a Composition consumes their records.

## Current Requirement-Realization Slice

```text
artifacts/
  agent-loop/<purpose>/<loop>/
    loop.yaml
    requirements/<requirement>.requirement.json
    policy/, skill/, schemas/, scripts/
  agent-loop/assessment/engineering-workset-simulation/
    loop.yaml
    adapters/<provider>/qualification/, materialization/
  agents/requirement-realization/
    agents/*.yaml
    agents/*.agency.json
    architectures/requirement-realization.pipeline.json
    composition.json
  gates/requirement-realization/
    <gate>/gate.json
    functional-requirement-realization/gate-set.json
  gates/hooks/<hook>/
    hook.json
    protocol.md
  workflows/requirement-realization/
    functional-requirement-realization/workflow.json
  agent-swarms/requirement-realization/
    functional-requirement-realization/swarm.json
  plugins/engineering/harbor-artifact-improvement/
    artifact-plugin.json
    .codex-plugin/plugin.json
    skills/harbor-artifact-improvement/SKILL.md
```

Checks discover Loop-local requirements from their native family roots and
verify exact refs, cross-family integrity, Agent independence, Gate binding
placement, and runtime-state exclusion without granting authority. A Workflow
lists only the requirements realized by its own nodes; it does not become a
global requirement index.

## Catalog and Compatibility Boundary

A single catalog is appropriate only for a cohesive closed vocabulary whose
entries have one lifecycle and one owner. It is not appropriate for independent
Requirements, Gates, Agent Profiles, Workflows, Agent Swarms, or Plugins.

Plugin operation, Agent Agency, Persona, Requirement Context Handoff, Dynamic Agent v3,
Architecture v3, Swarm v3,
rubrics, and metric interpretations are specified in
[Artifact Plugin And Agent Agency Project Structure](artifact-plugin-project-structure.md).

Existing cross-profile files such as
`artifacts/agents/agent-authority-map.json` are compatibility classification
projections for the current shared checker. They do not own profile purpose,
output, evidence, stop, or authority meaning, and new reusable responsibility
must not be added only to that map. The native profile descriptor remains the
semantic owner. A later cross-family migration may generate or further split
the compatibility projection without coupling that work to this bounded slice.

## Runtime Realizability And Migration Evidence

Correct placement is necessary but not sufficient for runtime adoption. For a
prompt-driven composition, evaluate the complete producer-consumer chain from
the runtime-only prompt through engineering context, artifact discovery,
selection, runtime preparation, interruption or execution, receipts,
validation, settlement, and feedback. Use the
[Loop Architecture realizability profile](../../artifacts/agent-loop/assessment/engineering-evaluation/profiles/loop-architecture-realizability.profile.json)
and preserve missing typed edges as gaps; similar names or co-located source do
not establish interoperability.

External engineering simulation is a separate evaluation producer, not a
product-runtime implementation. The
[Engineering Workset Simulation Loop](../../artifacts/agent-loop/assessment/engineering-workset-simulation/loop.yaml)
owns provider qualification, task materialization, Oracle-first admission,
trial observation, and cleanup. It consumes the reusable Working Memory Loop's
objective-scoped namespace, cursor, checkpoint, retention and invalidation
binding before retaining mutable evidence. Its Harbor mechanics stay below
`adapters/harbor/**`. The
[External Workset Artifact Evaluation Workflow](../../artifacts/workflows/engineering-evaluation/external-workset-artifact-evaluation/workflow.json)
passes only settled portable evidence to Engineering Evaluation, so provider
failures and benchmark rewards cannot silently become Artifact or Loop
Architecture meaning.

Likewise, removal of `core/**`, `hooks/**`, or `package/**` is a source-owner
result, not by itself a remote integration result. Compare the exact target
revision, active consumers, generated views, schema versions, path moves,
historical evidence, rollback, and terminal consumer settlement. A generated
migration map may describe those relations but must not recreate central
semantic ownership or a permanent compatibility shim. See the current
[realizability assessment](loop-architecture-realizability-assessment.md) for
the remote-main comparison and staged closure plan.
