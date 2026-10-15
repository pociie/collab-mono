# Claude Code Internals Study Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:claude-code-internals-study`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: provider-neutral preparation plus qualified session execution, role
  composition, research, observation, adaptation, validation, and settlement
  for the Claude Code internals study
- Owners: `study requirement, external-software-study capability, framework conformance, and session runtime owners unassigned`
- Tags: `Claude Code, study, progressive research, framework agent, team agent, individual agent, dynamic composition, Orca adapter, validation`
- Last reviewed: `2026-09-22`
- Review cadence: `on requirement, source, role catalog, lifecycle, or evidence-policy change`
- Content revision: `collab-mono@1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`
- Projection profile ref: `profile:claude-code-internals-study-operation/v1`

## Summary

This procedure prepares and executes a repeatable, multi-domain study without
making an external runtime product or provider-specific lifecycle the semantic
owner. It reuses the repository's six-mode routing, progressive knowledge
research, dynamic Agent composition, Workflow-pattern selection, coordination,
adaptive reassessment, validation, and settlement boundaries. After an explicit
session activation, a selected session controller may dynamically spawn,
coordinate, adapt, and release the admitted Agent bindings through a qualified
runtime adapter.

The study does not create a permanent team of generic source analysts and
reviewers. It composes each task from two independent axes:

```text
operating responsibility
  + selected domain capability
  + competency question and evidence gap
  + fixed source projection
  + output and validation contract
  + finite budget and stop condition
```

A source-reading responsibility and an explainer-checking responsibility are
performed inside the selected domain lane so the same technical vocabulary and
version boundary govern both. Cross-domain integration and independent
validation remain separate responsibilities.

Requirement revision 3 adds the two requested videos, their companion articles,
analysis-method extraction, prerequisite assessment, and a six-depth causal
explanation contract. These are bound through the
[evidence and method map](../sources/claude-code-internals-study-evidence-and-method-map.md)
rather than being appended as unversioned prompt history.

Requirement revision 4 adds a separate report-authorship and PDF-production
pipeline. Requirement revision 5 adds capability-gap-driven RSI: Agents may
help evolve needed Skills and tool bindings, but only as frozen, independently
validated candidates adopted at a successor checkpoint. Neither revision
permits live self-mutation, implicit installation, automatic tool invocation,
or evidence-free completion.

## Scope And Applicability

Use this procedure when the consumer wants a source-grounded understanding of
Claude Code at one or more bounded domains. It supports preparation, a vertical
slice pilot, later domain waves, and requirement additions during preparation.

The repository now contains a report-only reusable candidate under
`artifacts/agent-loop/work/external-software-system-study/` with separate
Framework and Study Subject Architectures/Swarms. This closes the represented
contract gap, but not lifecycle acceptance or runtime activation. The existing
`component-algorithm-research` topology is still not reused because its output
contract is restricted to Loop Architecture component-algorithm research.

Provider-specific Run, Task, Dispatch, worker, terminal, or release records are
not part of this operation's semantic model. They are required execution
receipts when a qualified adapter runs the study. The prepared default is the
existing `codex_subagent` surface. Orca is an explicit exception handled only
by a separately assigned `study-runtime-adapter-operator`; without exact
selection and activation it remains `not_selected`. A runtime adapter may map
accepted internal bindings to provider operations only after separate
capability and lifecycle qualification; that mapping cannot replace an internal
research task, evidence packet, claim, validation, transition, or settlement
record.

## Composition Purpose

- Objective: select the smallest capability-complete study composition, execute
  it through session-spawned Agents, and adapt it safely when preparation or
  in-session requirements change.
- Intended consumers and use: study facilitator, requirement planner, domain
  expert, source validator, architecture integrator, independent validator,
  and publication owner.
- Target refs and revisions: local Loop Architecture HEAD, the source baseline,
  selected external SHAs, and one immutable study requirement revision.
- Risk class and failure concerns: `high`; authority leakage, source/version
  conflation, unlicensed copying, static-team overreach, author-validator
  collapse, correlated evidence, unbounded research, and false completion.
- Context budget: maximum three simultaneous domain specialists and five active
  members; two research rounds per gap; one model revision per fingerprint;
  one correction of the same rejected fingerprint; twelve external sources and
  thirty code/document units per pilot.
- Work kind and phase: `research operation / preparation through validation`.
- Required consumer capabilities: six-mode routing, progressive research,
  source assurance, work-pattern selection, dynamic composition, session
  execution, runtime-adapter operation, terminal-surface management, runtime
  reconciliation, and independent validation.

## Projection Binding

- Record kind: `knowledge-projection/v1 plus consumer execution-context/v1`
- Projection identity and revision policy: every operation binds requirement,
  source manifest, domain map, role catalog, pattern, topology, criteria, and
  budget revisions. Material change creates one successor revision.
- Authority policy and governing scope: all selection, research, synthesis,
  and validation records are report-only with `authorityEffect: none`.
- Source snapshots: [study source baseline](../sources/claude-code-internals-study-source-baseline.md),
  [evidence and method map](../sources/claude-code-internals-study-evidence-and-method-map.md),
  plus a fresh official-source observation where current behavior matters.
- Phase view: source assurance, demand mapping, composition, domain research,
  triangulation, synthesis, validation, settlement, and publication decision.
- Integrity evidence: exact run artifacts require canonical digests and the
  repository's runtime-artifact bundle checks before any activation claim.

## Context And Domain Facets

| Facet ID                     | Dimension             | Scheme and value                               | Project scope and combination rule                                                                                   | Valid interval or observed at | Evidence refs                 | Limitations                                      |
| ---------------------------- | --------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------- | ------------------------------------------------ |
| `facet:study-revision`       | temporal              | immutable requirement revision                 | every question, role binding, and candidate uses one revision; changed requirements create a successor               | one operation revision        | requirement and route records | conversation continuity alone does not prove it  |
| `facet:product-version`      | temporal              | snapshot, observed, or current lane            | claims from different product versions remain separate unless an explicit comparison relates them                    | claim-specific                | source baseline               | official public behavior omits private internals |
| `facet:research-environment` | technical-environment | static, disposable, or prohibited              | static analysis is default; disposable observation requires separate admission; credentialed live work is prohibited | task binding                  | execution context             | runtime parity is not established                |
| `facet:evidence-provenance`  | situational           | owner, artifact, secondary, runtime, inference | evidence tier constrains claim status and corroboration; correlated sources share one family                         | source revision               | source manifest               | unavailable owner source remains an explicit gap |
| `facet:consumer-perspective` | stakeholder-viewpoint | learner, engineer, assurance, publisher        | a Projection may order claims differently but cannot change meaning, status, or authority                            | named consumer and phase      | execution context             | one view cannot stand for all consumers          |

## Semantic Model And Typed Relationships

| Concept ID                         | Concept type | Abstraction level | Scheme ref                       | Project role and scope                                                           | Claim refs                 |
| ---------------------------------- | ------------ | ----------------- | -------------------------------- | -------------------------------------------------------------------------------- | -------------------------- |
| `concept:operating-responsibility` | capability   | A3                | local responsibility catalog     | owns one research, integration, validation, facilitation, or publication duty    | `claim:two-axis-binding`   |
| `concept:domain-capability`        | capability   | A3                | Claude Code study domain catalog | owns interpretation of one bounded technical concern                             | `claim:two-axis-binding`   |
| `concept:task-binding`             | mechanism    | A2                | study composition contract       | combines responsibility, domain, question, source, output, validator, and budget | `claim:dynamic-not-static` |
| `concept:claim-ledger`             | artifact     | A2                | progressive research output      | preserves evidence, counterevidence, status, version, and freshness              | `claim:dynamic-not-static` |
| `concept:successor-composition`    | artifact     | A2                | adaptive execution decision      | preserves a predecessor while rebinding changed work                             | `claim:dynamic-not-static` |

| Relation ID                          | Source ref                         | Relation type | Target ref                      | Origin                | Claim/evidence refs                 | Context facet refs          |
| ------------------------------------ | ---------------------------------- | ------------- | ------------------------------- | --------------------- | ----------------------------------- | --------------------------- |
| `relation:responsibility-binding`    | `concept:operating-responsibility` | uses          | `concept:domain-capability`     | explicit_authored     | two-axis role model                 | `facet:study-revision`      |
| `relation:binding-produces-ledger`   | `concept:task-binding`             | realizes      | `concept:claim-ledger`          | deterministic_derived | operation lifecycle/output contract | `facet:evidence-provenance` |
| `relation:change-successor`          | `concept:successor-composition`    | supersedes    | `concept:task-binding`          | deterministic_derived | adaptive composition procedure      | `facet:study-revision`      |
| `relation:ledger-supports-successor` | `concept:claim-ledger`             | supports      | `concept:successor-composition` | explicit_authored     | dependency/invalidation evidence    | `facet:product-version`     |

## Internal Owner Chain

| Concern                                                      | Native owner                                                                 |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| request relation and six-mode decision                       | `artifacts/loop-architecture/components/execution-routing/`                  |
| route-bound reasoning envelope lifecycle                     | `artifacts/loop-architecture/components/mode-reasoning-control/`             |
| reusable coverage and explicit gap                           | `artifacts/loop-architecture/components/artifact-reuse-resolution/`          |
| domain/work-shape requirements                               | `artifacts/loop-architecture/components/work-pattern-context-resolution/`    |
| least required structural topology level                     | `artifacts/loop-architecture/components/execution-topology-requirement/`     |
| Workflow-pattern qualification                               | `artifacts/loop-architecture/components/agentic-architecture/`               |
| Architecture/Swarm topology                                  | `artifacts/loop-architecture/components/agent-execution-topology-selection/` |
| finite role waves, fan-in, dissent, and closure              | `artifacts/loop-architecture/components/agent-architecture-coordination/`    |
| immutable Workflow frontier, holds, and convergence          | `artifacts/loop-architecture/components/workflow-execution-coordination/`    |
| persistent-lane claims and population accounting when used   | `artifacts/loop-architecture/components/work-queue-coordination/`            |
| changed-requirement successor and bounded reallocation       | `artifacts/loop-architecture/components/adaptive-execution-control/`         |
| competency questions, gaps, evidence, claims, and saturation | `artifacts/agent-loop/work/progressive-knowledge-research/`                  |
| task-local profile gap                                       | `artifacts/agents/spec/dynamic-agent-composition/`                           |
| material model-instruction contract                          | `artifacts/agent-loop/execution-preparation/prompt-assistance/`              |
| workflow execution and terminal evidence                     | `artifacts/agent-loop/work/workflow-pattern-execution/`                      |
| provider-neutral operational observation                     | `artifacts/agent-loop/observation/execution-supervision/`                    |
| session-slice delivery and acknowledgement                   | `artifacts/agent-loop/work/session-slice-delivery/`                          |
| successor activation                                         | `artifacts/agent-loop/work/successor-activation/`                            |

## Prepared Coverage Without Automatic Participation

Preparation inventories every Agent and Artifact needed to satisfy applicable
Loop Architecture requirements, including concerns that are not part of the
current study question. Inventory does not make them active participants. Each
item receives one explicit scope disposition:

| Scope disposition        | Meaning                                                                                                | May produce study content? | Activation rule                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------- | -------------------------------------------------------------------------------- |
| `subject_operation`      | selected responsibility-domain binding owns an in-scope material contribution                          | yes                        | exact route, question, capability, output, validator, and lifecycle are admitted |
| `coverage_stimulus_only` | reusable Agent/Artifact is inspected to prove coverage, gap, or evaluation stimulus                    | no                         | may become Subject only after a successor selection                              |
| `context_only`           | ambient governance or knowledge constrains the work without owning an operation                        | no                         | a material gap creates a new bounded responsibility decision                     |
| `control_plane_only`     | Controller, gate, validator catalog, or lifecycle owner observes or decides within its native boundary | no domain content          | only its declared trigger and authority boundary permit a report                 |
| `not_selected`           | candidate is known but unnecessary, incompatible, duplicated, or not ready                             | no                         | requires changed evidence and a new selection                                    |

The preparation inventory records:

- exact owner and artifact/profile revision;
- required concern and current coverage or gap;
- scope disposition and why it is not a Subject;
- readiness for context, capability, authority, validation, recovery, and
  lifecycle;
- activation trigger, expected input/output, dependencies, and validator;
- privacy and effect ceiling, invalidation signals, fallback, and settlement
  expectation.

Minimum inventory families are routing and mode reasoning, requirement and
context resolution, reusable-artifact discovery, progressive research,
work-pattern and topology selection, role-context projection, prompt contract,
tool/effect qualification when applicable, source and semantic validation,
adaptive reassessment, workflow execution, successor activation, runtime bundle,
knowledge publication, and settlement. A family can be `not_applicable`, but it
cannot silently disappear.

### Initial Prepared Readiness Inventory

The following baseline is bound to committed revision
`1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`. `candidate_present` means only that
the native candidate and its contract/checker surface exist at that revision;
it does not mean that the candidate is selected, qualified for this study, or
runtime-ready. Phase 10 must refresh every row, bind exact digests, and split a
grouped row when its members receive different dispositions.

| Concern family                      | Native owner and prepared candidate                                                                                                                                                                                                             | Current disposition                                                       | Preparation status                                         | Activation trigger                                                 | Required receipt, fallback, and settlement                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| request relation and six-mode route | `components/execution-routing/`; `compositions/default-ai-execution-control/`                                                                                                                                                                   | `control_plane_only`                                                      | `candidate_present`; request facts still bind per revision | every new or materially changed request                            | route report; `require_context` on missing source truth; report-only invocation creates no study worker            |
| mode reasoning control              | `components/mode-reasoning-control/`; native mode-aware prompt-assistance Meta Loop                                                                                                                                                             | `control_plane_only`                                                      | `candidate_present`; study envelope absent                 | initial route and each material route/context change               | envelope decision and delivery binding; hold on omission; runtime-private material expires with binding            |
| reusable coverage and gap           | `components/artifact-reuse-resolution/`; `agents/agent-operation/agents/reusable-artifact-discovery-curator.yaml`                                                                                                                               | `control_plane_only`                                                      | `candidate_present`; study-specific comparison pending     | after route and requirement digest                                 | reuse/gap decision; preserve `uncovered`; settle inspection without promoting a candidate                          |
| demand and context                  | `components/work-pattern-context-resolution/`; `agent-loop/execution-preparation/context-resolution/`; `agents/agent-operation/agents/knowledge-demand-planner.yaml`                                                                            | `context_only`; planner is `coverage_stimulus_only`                       | `candidate_present`; Phase 10 projection pending           | accepted demand questions and source/version facets                | bounded context projection; request missing facets; discard mutable context after the owning Task settles          |
| prompt/instruction contract         | `agent-loop/execution-preparation/prompt-assistance/`                                                                                                                                                                                           | `control_plane_only`                                                      | `candidate_present`; no study prompt body is tracked       | a material model instruction is admitted                           | prompt-engineering contract and validation; hold on privacy gap; contract settles independently of content         |
| structural topology requirement     | `components/execution-topology-requirement/`                                                                                                                                                                                                    | `control_plane_only`                                                      | `candidate_present`; study level unresolved                | route plus qualified operation capabilities                        | `none`, Architecture-only, or Architecture-plus-Swarm decision; hold on missing lifecycle evidence                 |
| workflow-pattern qualification      | `components/agentic-architecture/`                                                                                                                                                                                                              | `control_plane_only`                                                      | `candidate_present`; planned pipeline is not yet accepted  | contribution shape and dependency graph are complete               | qualified pattern or explicit rejection; replan on mismatch; no worker identity                                    |
| topology and Subject scope          | `components/agent-execution-topology-selection/`, including `subject-operation-scope-binding`                                                                                                                                                   | `control_plane_only`                                                      | `candidate_present`; external-study topology gap remains   | qualified pattern plus responsibility/capability bindings          | topology/scope report; keep uncovered gap; selection receipt must settle before runtime                            |
| coordination and role context       | `components/agent-architecture-coordination/`                                                                                                                                                                                                   | `control_plane_only`                                                      | `candidate_present`; no coordination plan selected         | two or more material contributions or a validator boundary         | finite coordination plan and closure receipt; fall back to single owner; settle every resource                     |
| Workflow frontier and convergence   | `components/workflow-execution-coordination/`                                                                                                                                                                                                   | `control_plane_only`                                                      | `candidate_present`; no admitted study graph               | complete execution-structure bundle and immutable Workflow graph   | ready/held/waiting frontier and convergence report; runtime applies separately; settle exact attempt owners        |
| persistent queue when selected      | `components/work-queue-coordination/`                                                                                                                                                                                                           | `not_selected`                                                            | `candidate_present`; persistent lanes are not yet required | an accepted topology introduces persistent multi-item lanes        | claim/frontier/settlement reports; otherwise `not_applicable`; queue runtime owns atomic mutation                  |
| progressive research                | `agent-loop/work/progressive-knowledge-research/`                                                                                                                                                                                               | `coverage_stimulus_only`                                                  | `candidate_present`; Phase 30 use is conditional           | accepted questions, evidence policy, topology, and finite budget   | acquisition record and saturation decision; stop on evidence ceiling; settle rounds and packets                    |
| reusable study-role candidates      | `knowledge-demand-planner`, `external-evidence-scout`, `knowledge-model-curator`, `source-evidence-reviewer`, and `independent-knowledge-verifier` profiles                                                                                     | `coverage_stimulus_only`                                                  | partial responsibility coverage; domain fit unproven       | an exact responsibility-domain binding passes Phase 20 validation  | bound profile receipt or rejected-reason/fallback; release after handoff                                           |
| external-software study candidate   | `agent-loop/work/external-software-system-study/`; separate Framework/Study Architectures and Swarms; team coordinator, neutral domain Subject, synthesizer, controller, adapter, observation, adaptation, settlement, and conformance profiles | `coverage_stimulus_only` until an active phase selects exact bindings     | report-only candidate; deterministic checks pass           | accepted Phase 10 gap plus reusable-artifact operation admission   | accept, revise, or retain task-specific; no runtime participant before activation and cold-start admission         |
| source and semantic assurance       | `source-evidence-reviewer`; `independent-knowledge-verifier`; architecture-coherence validator responsibility                                                                                                                                   | profiles are `coverage_stimulus_only`                                     | partial candidates; exact independence binding pending     | frozen evidence packet or synthesis digest                         | accept/reject receipt; return corrections to author; validator settles without editing the candidate               |
| operational observation             | `agent-loop/observation/execution-supervision/`; `execution-bottleneck-inspector`; `structural-operability-observer`                                                                                                                            | contracts are `control_plane_only`; profiles are `coverage_stimulus_only` | partial candidates; study-specific source adapter absent   | admitted execution plus observable checkpoint                      | normalized observation and limitation report; no automatic effect; observer settles independently                  |
| tool and effect qualification       | `agent-loop/execution-preparation/tool-capability-resolution/`                                                                                                                                                                                  | `control_plane_only`                                                      | `candidate_present`; pilot ceiling is read-only            | a selected question requires a tool or effect                      | capability/effect binding; deny or request authority on gap; settle tool session and effect receipt                |
| Skill/tool capability evolution     | reusable-artifact capability lifecycle, tool-capability resolution, and `study-capability-evolution.pipeline.json`                                                                                                                              | candidate roles are `not_selected` in prepared readiness                  | lifecycle and resolution candidates are present            | an exact capability gap blocks or weakens an accepted output       | reuse decision, frozen Skill/tool candidate, independent validation, successor adoption or explicit fallback       |
| report and PDF production           | deep-report/PDF operation reference, report profile, renderer, author, operator, validator, and final-verifier profiles                                                                                                                         | Phase 50 `subject_operation` bindings only after phase activation         | prepared report-only pipeline and tests                    | accepted validated synthesis and report-production profile         | manuscript/PDF bundle, actual-PDF checks, reader validation, final verification, delivery settlement               |
| runtime-adapter execution           | `study-runtime-adapter-operator`; prepared `codex_subagent` binding; separately inventoried Orca exception requiring version-matched capability and target evidence                                                                             | selected adapter is `control_plane_only`; Orca remains `not_selected`     | report-only binding candidate                              | selected Phase 30 runtime with exact adapter and lifecycle receipt | normalized spawn/message/read-back/release receipts; Orca terminal/UI receipts only after explicit Orca activation |
| material-change adaptation          | `components/adaptive-execution-control/`; `agents/agent-operation/agents/dynamic-agent-composition-designer.yaml`                                                                                                                               | Component is `control_plane_only`; profile is `coverage_stimulus_only`    | `candidate_present`; no successor exists                   | a requirement or material execution fact changes                   | impact and successor decision; preserve predecessor; settle superseded bindings                                    |
| workflow record and successor       | `agent-loop/work/workflow-pattern-execution/`; `agent-loop/work/successor-activation/`                                                                                                                                                          | `control_plane_only`                                                      | `candidate_present`; inactive while roadmap is planned     | selected phase and admitted execution, then terminal evidence      | execution/closure and activation receipts; hold on unsettled state; never infer successor from completion          |
| runtime bundle                      | `agent-loop/spec/runtime-artifact-bundle/`                                                                                                                                                                                                      | `control_plane_only`                                                      | `candidate_present`; no study run bundle exists            | Phase 30 entry gate succeeds                                       | manifest validation; reject incomplete bundle; archive or quarantine after settlement                              |
| publication and shared settlement   | `knowledge-projection-curator`; `agent-loop/work/shared-worktree-coordination/`; repository reference-knowledge governance                                                                                                                      | curator is `coverage_stimulus_only`; settlement is `control_plane_only`   | candidates present; accepting owners unassigned            | accepted frozen knowledge candidate or shared write                | publish/quarantine and settlement receipts; keep local on missing owner; release claims/worktrees explicitly       |

The unqualified reusable Agent candidates and the external-software topology
gap are preparation evidence, not an invitation to create profiles during a
study run. Their only allowed next step is the Phase 10 or Phase 20 decision
named in the table.

Coverage, ambient context, and Controller scopes do not consume the active
domain-member budget and cannot be counted as completed Subject work. Before
session activation they cannot dispatch themselves. After activation, an
explicitly selected control-plane or observation Agent may run, emit its native
report, and ask the selected session controller to apply an admitted operation.
It still cannot insert a new domain role, edit a candidate, widen authority, or
infer acceptance. This prevents self-activation while permitting real dynamic
operation inside an accepted session contract.

## Role Model: Responsibility And Domain Are Separate

### Operating Responsibility Axis

These are responsibilities, not permanent worker identities.

| Responsibility ID                  | Owns                                                                                                                                                                       | Must not own                                                                                    | Output and handoff                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `study-demand-owner`               | consumer, decision, success, non-scope, competency questions, required depth and freshness                                                                                 | source interpretation, claim acceptance, provider dispatch                                      | `knowledge-demand-model/v1` to coverage and composition                           |
| `study-composition-controller`     | route, reuse/gap record, domain-capability selection, dependency graph, finite budget, native memory-binding requests, successor composition                               | domain truth, authoring domain findings, acceptance, runtime transport, session-ledger mutation | composition decision and digest-bound task/memory-view bindings to selected roles |
| `study-session-controller`         | materialize an accepted composition, request Agent spawn/release, advance admitted Workflow frontiers, pause affected work, and apply accepted successor bindings          | domain truth, Component decisions, provider command invention, acceptance                       | session-execution plan and bounded operations to runtime operator                 |
| `session-runtime-operator`         | load the version-matched provider guides, execute admitted spawn/message/wait/terminal/worktree/UI operations, and return read-back receipts                               | route, role or topology selection, task meaning, acceptance, settlement inference               | provider operation and terminal-surface receipts to reconciler                    |
| `runtime-observation-projector`    | normalize provider, terminal, task, handoff, timing, resource, and data-quality facts into provider-neutral observations                                                   | worker control, metric-triggered mutation, domain conclusions                                   | observation snapshots and trigger candidates to native decision owners            |
| `workflow-frontier-coordinator`    | evaluate immutable Workflow observations through the native frontier/hold/convergence Component and submit admitted ready work to the controller                           | graph mutation, provider launch, completion manufacture                                         | frontier and convergence reports plus operation requests                          |
| `adaptive-execution-controller`    | classify material change, invoke the earliest native owner chain, invalidate affected memory views, produce a successor-only composition, and request bounded reallocation | predecessor mutation, direct worker edits, automatic retry, acceptance                          | change impact, successor binding, and reallocation request to session controller  |
| `runtime-settlement-reconciler`    | join task bindings with provider child, terminal, acknowledgement, validation, session cursor/checkpoint, memory retention, bundle, release, and worktree receipts         | domain validation, provider success as completion, destructive cleanup                          | convergence and per-resource settlement report                                    |
| `framework-conformance-validator`  | independently verify coverage, native memory/context/session/handoff/bundle/successor owners, scope separation, adapter joins, and settlement completeness                 | control execution, study validation, candidate repair, phase acceptance                         | accepted/rejected framework-conformance report                                    |
| `study-team-coordinator`           | own one accepted team objective slice, shared context, individual membership requests, local handoffs, capacity, and team closure                                          | framework selection/provider dispatch, individual output authorship, truth or acceptance        | versioned team plan and member-operation requests to framework controller         |
| `domain-evidence-author`           | one domain question, source observations, counterevidence, bounded model contribution                                                                                      | unrelated domains, official intent, legal permission, self-validation                           | immutable domain evidence packet to evidence validator and integrator             |
| `cross-domain-integrator`          | typed relationships, conflicting models, version lanes, frozen study candidate, traceability                                                                               | new source retrieval, silent conflict resolution, validation, publication                       | exact candidate digest to architecture validator                                  |
| `source-traceability-validator`    | SHA/path/claim alignment, evidence tier, applicability, source correlation, negative evidence                                                                              | repairing evidence, writing domain conclusions, publication                                     | accepted/rejected evidence disposition to integrator                              |
| `architecture-coherence-validator` | frozen candidate integrity, cross-domain invariants, omissions, dissent, requirement coverage                                                                              | candidate mutation, source retrieval, final publication                                         | independent verification to settlement owner                                      |
| `study-facilitator`                | session agenda, accepted material delivery, unresolved-question visibility, feedback collection                                                                            | technical truth, phase transition, publication authority                                        | consumer-facing study packet and feedback to requirement owner                    |
| `knowledge-publication-owner`      | explicit acceptance of a maintained reference Projection and index update                                                                                                  | runtime activation, source rights inference, task assignment                                    | publication or quarantine decision                                                |

All runtime responsibilities above are realized as session-executed Agent
bindings, not hidden human coordination. A human remains necessary only where a
separate authority, rights, safety, publication, or acceptance decision
explicitly requires one. A single Agent may carry compatible report-only roles
when context remains bounded, but author/validator, Subject/Controller, and
runtime-operator/settlement-reconciler separation cannot be collapsed.

Framework-scope responsibilities are the composition/session controllers,
runtime operator, observation projector, frontier coordinator, adaptive
controller, settlement reconciler, and framework-conformance validator.
Team-scope responsibilities are the demand owner, team coordinator,
cross-domain integrator, and facilitator. Evidence authors and both objective
validators are individual-scope responsibilities; the publication owner is an
individual or external authority binding outside authoring. These defaults may
be narrowed by accepted evidence but cannot be crossed by one runtime instance.

### Framework And Study Composition Separation

The operation has exactly two semantic Agent compositions. Provider adapters
are implementation bindings inside the framework composition, not a third
semantic team.

| Composition ID                          | Purpose                                                                                                | Included responsibilities                                                                                                                                                                                                             | Prohibited responsibility                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `cc-study.framework-operation/v1`       | guarantee applicable Loop Architecture selection, execution, observation, adaptation, and settlement   | composition controller, session controller, runtime operator, runtime observation projector, Workflow-frontier coordinator, adaptive execution controller, runtime settlement reconciler, independent framework-conformance validator | source interpretation, domain claims, cross-domain synthesis, study acceptance/publication |
| `cc-study.study-objective-operation/v1` | answer the accepted Claude Code study questions and produce independently validated learning artifacts | demand owner, responsibility-domain evidence authors, cross-domain integrator, source-traceability validator, architecture-coherence validator, study facilitator, knowledge-publication owner                                        | routing/topology selection, provider commands, Workflow mutation, runtime settlement       |

```text
accepted study demand
  -> Framework Agent Composition
       -> exact objective bindings + runtime context
          -> Study Objective Agent Composition
             -> evidence packets + frozen candidate + objective validation
       <- provider-neutral observations + handoff/settlement facts
  -> independent framework-conformance and objective-acceptance decisions
```

The interface is limited to digest-bound records:

- `study-demand-model/v1` enters the framework composition;
- `objective-agent-binding-set/v1` and minimized context Projections enter the
  study composition;
- `study-evidence-packet/v1`, `study-candidate/v1`, and objective validation
  receipts return from the study composition;
- `framework-control-receipt/v1`, observation snapshots, holds, and settlement
  facts return without editing study content; and
- `material-change-request/v1` restarts the earliest affected native owner and
  produces separate successor revisions for each affected composition.

No runtime Agent instance may carry responsibilities from both composition
classes. The two compositions use separate role IDs, context projections,
budgets, topology bindings, terminal labels, output namespaces, validators, and
settlement rows. Framework success cannot accept a study claim, and study
success cannot prove routing, runtime, or settlement conformance.

Within those two semantic planes, every runtime Agent binding has exactly one
independently manageable scope class:

| Scope class  | Unit and examples                                                                                            | Own lifecycle and records                                                                                                   | Must not do                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `framework`  | framework composition, session controller, runtime operator, observer, frontier/adaptation/settlement Agents | framework ID/revision, Component coverage, adapter/context bindings, capacity, checkpoints, control receipts, settlement    | author study evidence, merge team outputs, accept study claims                                |
| `team`       | one bounded study team, its team coordinator, cross-domain integrator, and facilitator                       | team ID/revision, objective slice, shared-context Projection, member admission, capacity, aggregation, handoffs, settlement | select its own topology, invoke provider commands, silently absorb another team or individual |
| `individual` | one evidence author, source validator, coherence validator, or another atomic responsibility-domain task     | Agent binding ID/revision, one task/question, context, tools, budget, output, validator, checkpoint, terminal disposition   | widen task/team scope, self-validate, mutate framework or team lifecycle                      |

The planned pilot uses one Framework Agent Composition, one vertical-slice Team
Agent binding, and multiple Individual Agent bindings. Added requirements may
reuse the team, split a distinct team, add or release an individual, or change
the framework. Each unit is controlled separately:

- an individual-only fact change creates an individual successor and invalidates
  only dependent packet edges;
- a team objective, shared-context, dependency, aggregation, or membership
  change creates a team successor and recomputes only affected individuals;
- a route, Component, topology, provider adapter, session, observation,
  capacity, or settlement change creates a framework successor and holds only
  the affected teams; and
- every upward or downward handoff uses an exact parent/child ref and digest;
  file location, terminal grouping, or provider lineage cannot establish that
  relationship.

Each binding records `scopeClass`, `scopeId`, `revision`, `parentRef`, objective
or control concern, owner, context ref, capability, budget, authority/effect
ceiling, output, validator, activation trigger, status, handoffs, and terminal
disposition. Framework, team, and individual namespaces remain separate in the
run bundle and in provider-neutral runtime labels.

This scope model does not itself select `hierarchical_delegation`. That Workflow
pattern still requires evidence of multiple ownership levels, non-overlapping
subareas, local synthesis, coordinator context pressure, and a global fan-in.
Without those facts, the team and individual units operate through the selected
pipeline, expert-pool, fan-out/fan-in, and generator-validator boundaries.

The earlier generic lanes are redistributed as follows:

- `source analyst` and `explainer reviewer` become activities of every selected
  domain-evidence author, using one shared source manifest and claim schema;
- `local operating-model curator` becomes part of the composition controller
  for task structure and the cross-domain integrator for semantic synthesis;
- `integrator` is separated from source retrieval and validation;
- `independent validator` is split into source traceability and architecture
  coherence so factual provenance and model quality cannot compensate for one
  another.

### Domain Capability Axis

| Domain role ID                             | Owns and answers                                                                                                  | Required evidence                                                                | Must not own                                                   | Primary handoff                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `cc-study.domain.provenance-method`        | source identity, reconstruction method, version, license facts, evidence ceiling, safe reverse-engineering method | repository metadata, exact SHAs, manifests, owner terms, method record           | legal permission, factual acceptance for technical domains     | mandatory constraints to all roles; rights questions to authorized owner |
| `cc-study.domain.runtime-session-ui`       | CLI bootstrap, interactive/headless routing, session lifecycle, terminal/Ink state                                | entrypoint, session, UI, transport paths at fixed revision                       | model-loop semantics, completion truth from UI state           | runtime map to loop and observability roles                              |
| `cc-study.domain.agent-loop-recovery`      | streaming turn state, model request/response, tool-result reinjection, retry, stop, continuation                  | exact loop paths, official behavior, bounded state-transition evidence           | model quality or product intent                                | loop map to context, tools, and integrator                               |
| `cc-study.domain.context-prompt-memory`    | instruction layering, history, memory, skills, compaction, token budget, omission and invalidation                | context/memory/compact paths and provenance-safe summaries                       | storing prompt bodies, transcripts, or private reasoning       | context lineage to loop, tools, privacy, and integrator                  |
| `cc-study.domain.tool-edit-execution`      | tool contract, registry, filtering, concurrency, edit/effect path, result reconciliation                          | Tool, registry, executor, FileEdit, and Bash paths plus negative cases           | permission or safety guarantees                                | effect map to security validator and integrator                          |
| `cc-study.domain.permission-security`      | rule precedence, trust, sandbox, hook/classifier boundary, cross-session authority, failure modes                 | permission, Bash security, sandbox, hook, official security material             | authorizing effects or certifying product security             | threat/counterevidence packet to tool and orchestration roles            |
| `cc-study.domain.extension-surfaces`       | Hooks, Skills, plugins, MCP, and bridges: discovery, registration, capability and failure boundary                | extension registry, transport, auth, schema, and official compatibility evidence | installation permission or current compatibility by name alone | extension map to tools, security, and runtime roles                      |
| `cc-study.domain.task-agent-orchestration` | task/subagent/team/workflow/background lifecycle, context isolation, cancellation, handoff, settlement            | AgentTool, task, team/coordinator paths, official current behavior               | Git effect authority, acceptance from worker completion        | lifecycle graph to security, observability, and integrator               |
| `cc-study.domain.observability-privacy`    | event/metric/log/cost/transcript producers, consumers, correlation, redaction, freshness                          | exact telemetry paths, official monitoring material, privacy constraints         | treating metrics as truth, authority, or completion            | evidence-quality limits to every domain and validator                    |

One Agent subject may receive one responsibility-domain binding when context is
small, but the binding does not merge the two catalogs or widen authority.
High-risk security, provenance, and privacy questions require their named
capability even when another domain finds the triggering evidence.

## Loop Architecture Conformance And Agentized Control Plane

An Agent may execute, observe, or apply a native decision, but it does not
replace the Component, Composition, Agent Loop, or authority owner that defines
the decision. The session projects the complete committed Component inventory
into these bounded operating roles:

| Native mechanism                              | Session-executed role                                                                     | Activation boundary                                                           | Required evidence                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Execution Routing                             | `study-composition-controller`                                                            | every request revision and session-control request                            | six-mode decision, continuity facts, missing/conflicting facts, exact policy digest  |
| Mode Reasoning Control                        | composition controller plus runtime-private context materializer                          | initial route, material change, recovery, pre-aggregation, and post-execution | envelope decision, delivery binding or explicit absence, expiry and outcome join     |
| Artifact Reuse Resolution                     | `study-composition-controller`                                                            | after route, before any dynamic blueprint                                     | reused/rejected candidates, residual gap, run-private composition decision           |
| Work Pattern Context Resolution               | composition controller before execution; `runtime-observation-projector` during and after | selection, observable handoff/reallocation/recovery, post-outcome             | assessment plus in-execution and post-outcome pattern observations                   |
| Execution Topology Requirement                | `study-composition-controller`                                                            | after route and operation-capability qualification                            | `none`, Architecture-only, or Architecture-plus-Swarm decision                       |
| Agentic Architecture                          | `study-composition-controller`                                                            | when a separate topology is required                                          | selected and rejected Workflow-pattern candidates with non-compensatory gates        |
| Agent Execution Topology Selection            | composition controller plus `study-session-controller`                                    | every bounded scope; topology selection when required                         | Subject binding, non-Subject dispositions, Architecture/Swarm qualification          |
| Agent Architecture Coordination               | composition controller for plan; session controller for application                       | selected topology with more than one material contribution                    | coordination plan, acknowledgements, dissent, fan-in and closure receipt             |
| Workflow Execution Coordination               | `workflow-frontier-coordinator`                                                           | before every dispatch and after every normalized observation                  | immutable graph/binding digests, ready/active/held/waiting sets, convergence report  |
| Adaptive Execution Control                    | `adaptive-execution-controller`                                                           | any material requirement, evidence, capability, lifecycle, or runtime change  | earliest-owner reassessment, successor-only topology, bounded reallocation request   |
| Work Queue Coordination                       | frontier coordinator plus a separately bound queue adapter                                | only when persistent multi-item lanes are selected                            | revision-bound frontier, atomic claim decision, terminal receipt, population account |
| Default AI Execution Control Composition      | `study-composition-controller`                                                            | every bounded scope                                                           | stage activation/skip reasons, connections, injected refs, exposed outputs           |
| Workflow Pattern Execution and delivery Loops | `study-session-controller` plus `session-runtime-operator`                                | after an admitted session plan                                                | activated/completed/accepted/converged distinctions, delivery acknowledgements       |
| Operational Observability                     | `runtime-observation-projector`                                                           | each declared checkpoint and terminal event                                   | source refs, completeness, join quality, limitations, bounded signals                |
| Successor activation and settlement           | `runtime-settlement-reconciler`                                                           | terminal recommendation, phase change, recovery, or shutdown                  | exact successor decision and per-resource terminal/release reconciliation            |

Every run must materialize a `loop-architecture-coverage-matrix/v1` before the
first spawn. It enumerates the exact default Composition revision, every
Component in that Composition, every conditionally relevant standalone
Component such as Work Queue Coordination, and the selected functional Agent
Loops. Each row has exactly one of:

- `active`: exact input, output, executor role, checker, trigger, and receipt are
  bound;
- `coverage_or_control_only`: the mechanism observes or constrains the run but
  owns no Subject contribution;
- `not_applicable`: the exact Composition activation rule, route, topology, or
  absent capability proves why it is skipped.

Missing rows, implicit skips, stale digests, failed non-compensatory gates, or
an `active` row without a session role and receipt hold the run. Coverage is
evaluated per row; a passing aggregate score cannot hide one missing owner,
port, validator, effect, or settlement obligation. This is the operational
meaning of guaranteeing the applicable Loop Architecture content: complete
accounting and evidence for every selected or skipped mechanism, not forced
execution of components whose own activation rules say they are inapplicable.

Existing reusable profiles provide partial coverage only. The
`execution-bottleneck-inspector` can classify a supervision fingerprint, and
the `structural-operability-observer` can observe topology operability. The
engineering-workset intervention/controller profiles are scoped to their own
Workset contracts, while the loop-conformance inspector and validator assess a
reusable Loop artifact rather than a live study run. Phase 20 must therefore
qualify a narrowed reuse or create run-private blueprints for the study runtime
observer, adaptive controller, session operator, frontier coordinator, and
settlement reconciler; no name similarity establishes coverage.

## Competency Questions And First Pilot

The first pilot studies one vertical slice from a user's request to a returned
result:

1. where the CLI/runtime selects a session path;
2. how instructions, memory, and context are assembled;
3. how a model turn streams and requests one tool;
4. how one edit or command is permissioned, executed, and reconciled;
5. how the result re-enters the loop and becomes observable; and
6. which findings are limited by provenance, missing code, or version drift.

All domains receive a D1/D2 catalog entry. R3 deep-dive activation is initially
limited to provenance, Agent loop, context/prompt/memory, tool/edit execution,
and permission/security. Runtime/UI and observability contribute only the paths
required by the vertical slice. Extensions and multi-agent orchestration remain
explicit gaps until a requirement selects them.

Before an R3 deep dive, the demand owner assesses the prerequisite outcomes in
the evidence/method catalog. The first study wave also uses the requested
teaching materials as method specimens: it reconstructs their layer maps,
vertical traces, pseudocode reductions, and framework tutorials, then tests
each generalized claim against exact source boundaries and counterexamples.

Every activated domain must produce all six explanation depths: mental model,
observable trace, exact mechanism, invariants and alternatives, failure/recovery
and security, and limits/conflicts/unknowns. Direct Agent exchanges carry exact
questions, code anchors, and counterexamples between dependent domain owners;
the coordinator does not simulate these peer reviews.

## Operation Lifecycle

```text
P0 bind requirement and exact source revisions
  -> F0 bind evidence families, analysis methods, and prerequisite readiness
  -> R0 orient local catalogs and owner sources
  -> R1 map domains, concepts, facets, and coverage
  -> R2 create typed gaps and responsibility-domain bindings
  -> S0 validate complete Loop Architecture coverage and activate the session
  -> R3 selected domain deep dives
  -> R4 triangulate source, explainer, official, and bounded observation
  -> S1 observe, reconcile, and adapt at declared runtime boundaries
  -> R5 integrate, independently validate, and assess saturation
  -> C0 resolve observed Skill/tool capability gaps through successor candidates
  -> R6 author, freeze, render, and validate the reader-facing report bundle
  -> settle roles and emit continue | request_context | stop
  -> separate delivery/publication decision
```

| Stage                               | Required input                                                                                          | Output                                                                                              | Stop condition                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `P0 source freeze`                  | consumer, decision, non-scope, source locators, local owner catalogs                                    | requirement revision, source manifest, and prepared coverage inventory                              | unresolved target, SHA, rights boundary, native owner, or publication owner                   |
| `F0 evidence and learning baseline` | fixed source manifest, requested media, companion material, learner profile                             | evidence/method catalog, prerequisite disposition, selected domain questions, explanation contract  | transcript or version overclaim, correlated-source inflation, or blocking prerequisite gap    |
| `R0-R1 orient/map`                  | local catalogs and D0/D1 source descriptors                                                             | provisional taxonomy, facets, and coverage map                                                      | mixed source snapshots or unclassified evidence                                               |
| `R2 decompose/bind`                 | competency questions, coverage, and prepared inventory                                                  | typed gaps, Subject task bindings, and non-Subject scope dispositions                               | role candidates differ only by label, not capability                                          |
| `S0 session activation`             | selected phase, topology, context/prompt contracts, adapter qualification, and complete coverage matrix | run bundle, session plan, spawned control/observation/Subject Agent bindings, terminal-surface map  | missing Component row, unqualified provider guide, stale target, or unsettled prior resource  |
| `R3 deep dive`                      | one selected gap, exact source boundary, output, validator, budget                                      | domain evidence packet with counterevidence                                                         | source revision change, exhausted budget, unsafe content handling, or missing owner           |
| `R4 triangulate`                    | source, explainer, official, and admitted observation packets                                           | claim ledger with `verified`, `plausible`, `unsupported`, `outdated`, or retained conflict          | correlated sources are being counted as independent support                                   |
| `S1 observe/adapt`                  | normalized runtime observations, frontier decision, material-change triggers, and current bindings      | continue/hold report or accepted successor composition plus bounded spawn/rebind/release operations | incomplete joins, metric-driven mutation, unchanged blocker, or missing acknowledgement       |
| `R5 integrate/validate`             | settled domain packets and model revisions                                                              | frozen candidate, independent verification, terminal recommendation                                 | mandatory gap, material conflict, changed candidate, or author-validator collapse             |
| `C0 capability evolution`           | observed capability gap, output contract, allowed effects, fallback, and checkpoint                     | reuse selection or frozen Skill/tool candidate plus independent validation and adoption decision    | live self-mutation, automatic invocation, missing owner, unqualified tool, or unchanged gap   |
| `R6 report/PDF production`          | accepted synthesis, latest report profile, frozen claim ledger, report-role bindings                    | manuscript, HTML, PDF, render receipt, actual-PDF inspection, reader validation, final verification | file-only completion, hidden gap, digest drift, validator dependence, or claim-ceiling breach |
| `settlement/publication`            | validation, per-role output and lifecycle dispositions                                                  | settled run bundle and separate publication decision                                                | any unresolved role, output, dissent, or publication authority                                |

Every material claim record includes `claimId`, competency question, domain,
applicable version, source and explainer revisions, evidence tier, evidence and
counterevidence refs, status, uncertainty, validator, review date, and freshness
trigger.

## Workflow-Pattern And Topology Decision

The planned operating shape is a pipeline because source freeze, demand model,
evidence, synthesis, validation, and settlement are ordered. It nests other
patterns only with their own activation evidence:

| Condition                                                            | Pattern               | Constraint                                                                                    |
| -------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------- |
| one evidence gap has multiple capability-distinct candidates         | `expert_pool`         | enumerate at least two capabilities, select exactly one, record rejected reasons and fallback |
| two or more domain outputs are independent and share immutable input | `fan_out_fan_in`      | one fan-in owner, lossless origin attribution, retained dissent, and no shared write target   |
| one frozen synthesis candidate needs independent review              | `generator_validator` | validator did not author the candidate; one revision for the same fingerprint                 |
| outputs have real ordering dependencies                              | `pipeline`            | explicit output-to-input edges and one integration owner                                      |

`supervisor` is not selected for the prepared study because the domain catalog
and reassessment points are known. `hierarchical_delegation` is not selected
because multi-level local synthesis and coordinator context overflow are not
established. New requirements trigger reassessment; they do not automatically
promote to either pattern.

The reusable topology gap must be closed before runtime activation:

- existing knowledge-demand, evidence-scout, evidence-review, model-curation,
  and independent-verification profiles are candidates for reuse;
- generic external evidence scouting does not cover code-structure recovery;
- the component-algorithm synthesizer cannot emit an external-software system
  model;
- missing roles should first be task-local `dynamic-agent-blueprint/v3`
  candidates in `.collab/artifacts/**`; reusable promotion requires repeated
  evidence and its own lifecycle decision;
- a provider-neutral external-software study Architecture/Swarm is a Phase 20
  deliverable, not an inferred current capability.

## Added-Requirement Intake And Adaptive Composition

Every preparation-stage addition creates a new requirement revision and runs
the following procedure before more research:

1. classify the relation as `continuation`, `correction`, `constraint_refinement`,
   `replacement`, or `separate_workstream` while preserving one outer objective;
2. compare immutable prior/current evidence and identify changed competency
   questions, source/version facets, risk, output, and acceptance criteria;
3. map affected domains and required capabilities, then compare them with
   registered profiles, task-local bindings, settled coverage, and every
   prepared non-Subject Agent/Artifact whose activation trigger now matches;
4. assign each current binding one disposition:
   - `reuse`: responsibility, question, source boundary, and output are unchanged;
   - `specialize`: responsibility remains but its Knowledge Projection narrows
     or changes;
   - `add`: a distinct material output and capability gap exist;
   - `release`: its question is settled or superseded and every handoff is settled;
5. recompute contribution shape and dependencies; reselect Workflow pattern,
   topology, and coordination only when those facts materially change;
6. create a successor composition instead of mutating the accepted predecessor;
7. invalidate only claims, packets, and synthesis edges that depend on changed
   evidence; preserve unrelated immutable packets by digest;
8. re-evaluate independence if an author becomes a validator or vice versa;
9. update Subject bindings, non-Subject dispositions, role-context projections,
   handoffs, budgets, stop conditions, and settlement obligations before
   resuming; a prepared coverage or Controller item becomes a Subject only
   through the new selection;
10. when the session is not active, update the future session-execution plan
    and terminal-surface plan without invoking the provider;
11. when the session is active, hold only the affected Workflow frontier,
    require affected-role acknowledgement, and let the session controller issue
    exact `spawn`, `rebind`, `message`, `pause`, or `release` operations through
    the runtime operator; terminal/UI adjustment is included only when the
    selected adapter explicitly owns and admits it;
12. require provider read-back and runtime reconciliation before the successor
    resumes, preserving unaffected Agent bindings and evidence by digest; and
13. stop rather than create another equivalent task or role for an unchanged
    blocker or rejected fingerprint.

Keyword matching may propose affected domains, but it cannot select a role,
pattern, topology, or authority. At least the competency question, capability
gap, output contract, dependencies, and validator must support the decision.

## RSI Skill And Tool Capability Evolution

RSI in this operation means controlled improvement of the next admissible
capability binding, not recursive self-editing of a live Agent. The prepared
capability-evolution composition contains six dormant responsibilities:

| Responsibility                 | Owns                                                                                             | Cannot do                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| capability assessor            | classify the exact gap, output impact, authority ceiling, fallback, and checkpoint               | build or adopt its own solution           |
| reuse-discovery curator        | search and compare existing repository-owned Skills and reusable artifacts                       | prefer creation without reuse evidence    |
| tool-binding curator           | resolve capability, adapter, target, effects, recovery, and validation without invoking the tool | execute, install, or grant authority      |
| capability-candidate builder   | specialize or construct one bounded Skill/tool candidate in a claimed write root                 | validate or promote its own candidate     |
| capability-candidate validator | test the frozen Skill/instruction candidate against success, privacy, and negative cases         | repair the candidate during review        |
| tool-binding validator         | independently verify target, version, effect, recovery, and receipt semantics                    | invoke the bound tool or infer acceptance |

The responsibilities remain `not_selected`, with no write path or atomic claim,
until a runtime observation records a gap. Activation follows this state
machine:

```text
observed gap
  -> assessed and bounded
  -> reuse candidates compared
  -> reuse | specialize | create | hold
  -> tool capability resolved without invocation
  -> candidate written in a separate scope
  -> candidate frozen
  -> Skill validation + tool-binding validation
  -> successor-checkpoint adoption | reject | fallback | hold
```

Unrelated ready work continues. Adoption creates new context/tool/memory,
capability, lifecycle, prompt/instruction, message, and settlement bindings for
the affected Agent only. A new Skill body, provider installation, external
credential, irreversible effect, or publication remains a separate owner and
authority decision. The current Agent cannot change its own instructions,
tools, validation criteria, authority, or memory policy in place.

Report authorship uses the same gap path. Missing PDF extraction, font
qualification, PDF/UA assistive-technology review, or PDF/A validation is a
preserved capability gap, never an invitation to lower the report profile or
claim conformance from the HTML source alone.

## Rich Agent Communication Contract

Direct Agent exchange uses one `agent-semantic-payload/v1` semantic unit, not a
sequence of untyped prose summaries. Exactly one structured JSON representation
is canonical. Markdown, plain text, tables, diagrams, exact-revision code
anchors, diffs, sanitized images, and validation receipts are linked views or
evidence with their own byte digests. A semantic digest is independent of those
views, and the representation-set digest makes additions or removals visible.

Each recipient has an exact capability-profile digest, accepted and preferred
formats, byte limit, private accessibility-profile ref, required fallbacks, and
selected representation refs. A diagram or image includes source/provenance,
alt text, and a plain-text or table fallback. A lossy or partial view lists its
omissions and limitations. No renderer may silently remove a constraint,
conflict, unknown, dissent, stop condition, privacy boundary, or authority
limit.

Delivery acknowledgement proves only that exact bytes were observed. Semantic
alignment, owner acceptance, application, verification, and accepted-outcome
join remain separate receipts. A validation representation binds the exact
semantic and representation digests but remains evidence; it cannot turn Agent
agreement into truth or approval. The deterministic schema, positive example,
negative tests, and checker live under
`artifacts/agent-loop/work/external-software-system-study/`.

The direct exchange between the framework-artifact architect and study-
operations designer was used as design evidence: one side proposed assignment,
scope, cold-start, and message fields; the other replied with corrections to
assignment identity, single-recipient envelopes, selective fan-in holds,
receipt separation, and adapter binding. This proves that the collaboration
surface supports direct request/reply. It does not by itself activate the
reusable candidate or accept its semantics.

## Session Execution And Runtime Adapter Contract

The execution surface is selected after the semantic route and topology. The
prepared example selects `codex_subagent`; a different provider is valid only
with its own exact capability and lifecycle evidence. The adapter is transport
and effect machinery. Internal Components, the selected Workflow, and their
functional Agent Loops remain the semantic owners.

Before the first provider operation, the `study-runtime-adapter-operator` must:

1. bind exactly one selected execution surface, target, capability receipt,
   allowed operation set, expiry, attempt budget, recovery, and settlement;
2. prove that every selected Agent completed its cold-start set and instruction
   admission for the current revisions;
3. confirm exact runtime, repository, worktree, session, and applicable surface
   targets by read-back;
4. validate the adapter binding against the session-execution plan and
   authority/effect ceiling; and
5. return a readiness receipt before any spawn, mutation, message, or structured
   dispatch.

The `study-composition-controller` translates only admitted Workflow-frontier
items into provider-neutral operations. The operator must not invent commands,
rewrite semantic payloads, use terminal polling as the semantic coordination
protocol, or infer completion from provider state.

Orca is the explicit exception to the ordinary-Agent prohibition. Only a
separate runtime-adapter-operator assignment may use Orca CLI, Orca Skills, or
Orca UI operations, and only when an exact `orca_orchestration` binding is
selected. It then loads version-matched guides and proves exact app, repository,
worktree, session, terminal, and UI targets before an effect. When the binding
is `not_selected`, no Orca check is required and no Orca evidence is claimed.
No Orca Skill or provider lifecycle meaning is added under
`artifacts/loop-architecture/**`.

Every spawned Agent receives a cold-start binding containing the exact
responsibility, optional domain capability, question or control concern,
context Projection, source boundary, output contract, validator, budget,
effect ceiling, unread-message state, checkpoint triggers, handoffs, and
stop/release conditions. Control and observation Agents are spawned from their
own bindings and do not become Subject authors.

The `study-observation-projector` reads provider facts through qualified source
adapters and emits provider-neutral observations. It may trigger frontier
reevaluation, bottleneck inspection, work-pattern observation, or material-
change reassessment. Only the owning Component or Loop decides the next
semantic operation. Read-back receipts return to the
`study-runtime-settlement-reconciler`, which keeps spawned, delivered, aligned,
validated, accepted, released, and converged states distinct.

At shutdown or recomposition, every provider child, surface, worktree claim,
message handoff, retained role, and pending effect receives an exact terminal,
released, explicitly retained, or held-with-wake-condition disposition. A
provider success state, closed terminal, or finished Agent is never sufficient
by itself to complete a study Task, Workflow node, phase, or publication
decision.

Here, “runtime-adapter evidence” means a fresh, exact-target receipt showing
what the selected provider operation attempted, what it read back, and how its
resources settled. It is needed only for claims about that provider operation;
it is not a prerequisite for static source analysis and it never proves the
study's semantic result. Therefore Orca runtime evidence is required only when
the dedicated Orca operator was explicitly selected and an Orca-specific claim
is being made.

## Runtime And Persistence Boundary

The study owns domain observations, attributed claims, comparisons, synthesis,
and independent-validation payloads. It does not own a second runtime or
persistence model. A fixed-revision framework review assigned the remaining
state concerns to these native owners:

| State concern                                                          | Native owner                                                                                                             | Study-side binding                                                             | Prohibited inference                                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| objective-scoped memory metadata                                       | `artifacts/agent-loop/execution-preparation/working-memory/`                                                             | `working-memory-binding/v1` ref and digest                                     | memory presence is not truth or completion                                 |
| context, tools, and five memory classes for one consumer               | `artifacts/agent-loop/spec/ai-execution-envelope/`                                                                       | per-Agent `context-tool-memory-binding/v1` ref and digest                      | a report-only binding grants no capability or authority                    |
| session, run, assignment, event, claim, checkpoint, and recovery facts | `artifacts/agent-loop/work/session-handoff-resume/`                                                                      | canonical `.collab/memory/session.db` refs and event cursor                    | JSON/Markdown projections cannot mutate canonical facts                    |
| cross-Agent meaning transfer                                           | `artifacts/agent-loop/meta/requirement-context-handoff/`                                                                 | immutable context capsule/output ref, digest, receiver acknowledgement         | delivery and claim transfer do not prove semantic alignment                |
| sanitized immutable run evidence                                       | `artifacts/agent-loop/spec/runtime-artifact-bundle/`                                                                     | `runtime-artifact-bundle/v1` manifest and per-artifact producer refs           | a bundle does not rehydrate mutable runtime state                          |
| successor selection and final convergence                              | `artifacts/agent-loop/work/successor-activation/` and `artifacts/agent-loop/observation/post-completion-reconciliation/` | successor, close-checkpoint, convergence, and per-resource settlement receipts | `worker_done`, Git, UI, provider, or memory state is not global completion |

The two preparation examples intentionally have different scopes. The
working-memory binding selects the objective namespace and cursor. The
context/tool/memory binding demonstrates the preparation controller consumer;
the session controller must materialize and validate a distinct binding for
each selected Agent immediately before dispatch.

```mermaid
flowchart LR
  R[Requirement/objective revision] --> W[Working-memory binding]
  W --> C[Per-Agent context/tool/memory binding]
  C --> S[Canonical session ledger]
  S --> M[Typed Agent message]
  M --> H[Immutable capsule or output handoff]
  H --> B[Runtime artifact bundle]
  B --> V[Independent validation]
  V --> X[Convergence and per-resource settlement]
  R -. material change .-> N[Successor revision and fresh bindings]
```

Agents never read or merge a peer's partial working memory. They exchange a
source-attributed immutable capsule or output plus a semantic acknowledgement;
ownership transfer remains a separate canonical decision. A requirement,
objective, cursor, namespace, sensitivity, retention, checkpoint, source
digest, capability, or target change invalidates the affected binding and
restarts admission from the earliest native owner. The predecessor remains
immutable, and unaffected lanes may continue only while their own binding is
still valid.

When Phase 20 admits an execution topology, one run uses the standard runtime
artifact bundle shape. Files named `*-ref.json` contain only portable opaque
refs and digests, never the live ledger, prompt, transcript, provider handle,
or replayable approval:

```text
.collab/artifacts/claude-code-internals-study/<run-id>/
  manifest.json
  provenance/source-manifest.json
  preparation/coverage-readiness-inventory.json
  preparation/loop-architecture-coverage-matrix.json
  preparation/working-memory-binding-ref.json
  preparation/context-tool-memory-binding-refs.json
  composition/framework-selection.json
  composition/study-objective-selection.json
  composition/framework-study-bridge.json
  composition/subject-scope-bindings.json
  framework/<framework-id>/binding.json
  teams/<team-id>/binding.json
  teams/<team-id>/shared-context.json
  individuals/<agent-id>/binding.json
  individuals/<agent-id>/blueprint.json
  runtime/provider-adapter-binding.json
  runtime/session-execution-plan.json
  runtime/canonical-session-ledger-ref.json
  runtime/spawn-bindings.json
  runtime/terminal-surface-map.json
  runtime/provider-operation-receipts.json
  runtime/operational-observation-snapshot.json
  runtime/workflow-frontier-record.json
  outputs/research/progressive-knowledge-acquisition.json
  outputs/domains/<domain-id>.json
  outputs/claims/claim-ledger.json
  outputs/synthesis/operating-model-candidate.json
  validation/source-traceability-review.json
  validation/architecture-coherence-review.json
  validation/loop-architecture-conformance-review.json
  settlement/workflow-pattern-execution-record.json
  settlement/runtime-reconciliation.json
```

Mutable assignment, phase, retry, approval, tool observation, and recovery state
belongs under the single active `.collab/memory/**` namespace for the selected
worktree. `.collab/memory/session.db` is the canonical transactional ledger;
human-readable files are rebuildable projections. `.collab/memory/shared/**`
contains only sanitized, portable, non-authoritative projections after its
publication checks. `.collab/archive/**` is evidence-only preservation and can
never be an active or recovery fallback. Cross-worktree inventory is
metadata-first and preserves every source namespace and divergent digest; it
does not merge peer memory.

Maintained knowledge moves to `docs/reference/**` only after independent
validation and an explicit publication-owner decision. Reusable procedures stay
under source-managed `artifacts/**`; immutable generated evidence stays under
`.collab/artifacts/<work-id>/<run-id>/`. Prompt bodies, transcripts, private
reasoning, credentials, personal data, provider handles, and mutable cursors
remain runtime-private. Lease expiry does not transfer ownership, and no
projection, checkpoint, bundle, archive, message delivery, Agent agreement,
provider state, Git state, or checker pass establishes truth, acceptance,
publication, completion, or settlement by itself.

## Projection Materialization Profiles

| Profile ID                    | Record kind                     | Consumer                     | Inputs and exclusions                                                                                             | Maximum disclosure | Persistence                | Refresh and fallback                                        | Authority effect |
| ----------------------------- | ------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------- | ----------------------------------------------------------- | ---------------- |
| `profile:cc-study-demand`     | `knowledge-projection/v1`       | composition controller       | requirement, source baseline, domain catalog; excludes raw prompt                                                 | D2                 | immutable run artifact     | successor on requirement/source change                      | none             |
| `profile:cc-study-framework`  | `execution-context/v1`          | Framework Agent Composition  | route, Component coverage, topology, adapter, observation and settlement; excludes study source content           | D2                 | runtime-private            | successor on framework fact change; hold affected teams     | none             |
| `profile:cc-study-team`       | `knowledge-projection/v1`       | one Team Agent binding       | objective slice, member bindings, shared facts, dependencies, aggregation and handoffs; excludes provider handles | D3                 | immutable team revision    | successor on team-scope change; preserve unaffected members | none             |
| `profile:cc-study-individual` | `execution-context/v1`          | one Individual Agent binding | one responsibility, optional domain, question/control concern, source subset, output, validator and budget        | D3                 | runtime-private            | expire or supersede independently on settlement/change      | none             |
| `profile:cc-study-synthesis`  | `knowledge-projection/v1`       | integrator and validators    | accepted/rejected packets, dissent, model revision, traceability                                                  | D4                 | immutable candidate bundle | one bounded correction then replan                          | none             |
| `profile:cc-study-graph`      | `knowledge-graph-projection/v1` | optional retrieval consumer  | explicit concepts, typed relations, claim and facet refs; excludes inferred authority                             | D2                 | derived and disposable     | rebuild from accepted ledger; lexical fallback required     | none             |

## Bias And Coverage Assurance

| Bias ID                   | Bias class                | Stage            | Risk                                          | Detection and mitigation                                                        | Residual limitation                          | Owner                  |
| ------------------------- | ------------------------- | ---------------- | --------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------- |
| `bias:static-team`        | systemic                  | demand           | preselected roles distort questions           | create questions and gaps before task binding; inactive domains remain explicit | initial taxonomy still frames discovery      | composition controller |
| `bias:domain-silo`        | systemic                  | synthesis        | local conclusions hide cross-domain effects   | typed dependency edges, dissent-preserving fan-in, architecture validator       | some hidden coupling remains in missing code | integrator             |
| `bias:source-correlation` | statistical-computational | source assurance | explainer repeats source snapshot             | evidence-family labels and independent-source requirement                       | official internals unavailable               | source validator       |
| `bias:self-validation`    | human                     | evaluation       | author accepts its own model                  | separate frozen candidate and independent validator                             | model/provider correlation may remain        | settlement owner       |
| `bias:scope-expansion`    | systemic                  | feedback         | new request silently broadens the current run | successor revision and adaptive disposition                                     | requester intent may remain ambiguous        | requirement owner      |

## Knowledge Claims

| Claim ID                           | Origin             | Epistemic kind   | Project roles              | Source authority            | Lifecycle   | Statement                                                                                                                                                     | Confidence | Inputs                                                 |
| ---------------------------------- | ------------------ | ---------------- | -------------------------- | --------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------ |
| `claim:two-axis-binding`           | operation design   | decision-context | protected composition rule | local owner source          | draft       | operating responsibility and domain capability are selected separately and combined per task                                                                  | high       | user constraints and internal Agent contracts          |
| `claim:dynamic-not-static`         | operation design   | procedure        | protected routing rule     | local owner source          | draft       | changed requirements cause coverage and contribution reassessment, not keyword-to-agent activation                                                            | high       | Adaptive Execution Control and Work Pattern Context    |
| `claim:topology-candidate`         | catalog inspection | fact             | lifecycle candidate        | local repository candidate  | report-only | a reusable external-software study Architecture/Swarm and separate Framework control topology are represented but not accepted or activated                   | high       | study package and Agent/Swarm checker receipts         |
| `claim:no-provider-semantic-owner` | user constraint    | decision-context | protected non-scope        | requester                   | active      | provider-specific lifecycle records do not define this study's roles or settlement                                                                            | high       | current requirement revision                           |
| `claim:prepared-non-participation` | operation design   | procedure        | protected composition rule | requester and local owner   | draft       | required Loop Architecture Agents and Artifacts are inventoried during preparation but do not participate without an admitted Subject binding                 | high       | subject-scope binding and current requirement revision |
| `claim:session-agent-execution`    | operation design   | procedure        | execution requirement      | requester                   | draft       | after explicit activation, session-executed control, observation, Subject, validation, and settlement Agent bindings operate the study dynamically            | high       | session execution and adapter contract                 |
| `claim:complete-owner-accounting`  | operation design   | constraint       | protected conformance rule | local owner source          | draft       | every committed Composition Component and conditionally relevant standalone Component has an active, control-only, or evidenced not-applicable row            | high       | coverage matrix and committed Component inventory      |
| `claim:orca-adapter-boundary`      | user constraint    | decision-context | protected interface rule   | requester and runtime owner | draft       | Orca orchestration and terminal/UI surfaces execute admitted operations but do not own roles, evidence meaning, acceptance, or settlement                     | high       | provider adapter binding and read-back receipts        |
| `claim:rich-agent-communication`   | operation design   | interface rule   | protected communication    | requester and local owner   | report-only | one canonical JSON meaning may have digest-linked Markdown, table, diagram, code, diff, image, accessibility, and validation views without authority change   | high       | semantic-payload schema, example, and negative tests   |
| `claim:native-runtime-persistence` | framework review   | constraint       | protected runtime boundary | fixed local owner sources   | report-only | the study owns semantic payloads while native memory, context/tool, session-ledger, handoff, bundle, successor, and convergence owners retain lifecycle state | high       | fixed-HEAD owner map and native binding checkers       |

## Sources And Provenance

The local contracts listed under Internal Owner Chain are read from committed
revision `1bf67e8c...`. External source identity and limitations are delegated
to the source baseline. Runtime-provider documentation enters only through a
separate adapter qualification. Reusable tracked artifacts retain capability,
version, limitation, and receipt refs. Only an explicitly selected Orca
operator loads current version-matched Orca guides; provider instructions are
never copied into Loop Architecture artifacts.

## Reusable Knowledge Inputs

- progressive knowledge acquisition and research-control contracts;
- dynamic Agent composition and prompt-engineering contracts;
- six-mode execution routing and default control composition;
- work-pattern, Agentic Architecture, topology, coordination, and adaptive
  execution Components;
- source-analysis baseline for the external study.

The component-algorithm research Architecture and Swarm were considered and
excluded because their output type and native subject are not this study.

## Selection And Transformation

The requirement was decomposed into study purpose, domain knowledge, operating
responsibility, source assurance, validation, adaptation, and publication
boundaries. Existing internal contracts were selected by responsibility rather
than copied. Domain-role names are a task vocabulary layered onto those owners;
they do not claim reusable profile existence.

## Verification Record

- Decision: `prepared report-only candidate; lifecycle acceptance remains pending`
- Verified by: `domain specialists, framework-artifact architect, study-operations designer, report/PDF reviewer, rich-format reviewer, and deterministic checkers; final publication owner unassigned`
- Method: exact-revision local contract review, independent external-source
  lanes, direct inter-Agent design exchange, capability-gap inspection,
  fixed-HEAD runtime/persistence owner review, pattern-candidate comparison,
  native binding checks, report/PDF production research, capability-evolution
  contract review, renderer smoke testing, rich-payload negative tests, and
  contradiction preservation.
- Residual uncertainty: lifecycle acceptance, live study evidence, any
  unselected Orca spawn/UI/reconciliation claim, publication owner, source
  rights, and current-product drift.

## Evaluation And Feedback

Phase 30 must evaluate at least one typical vertical-slice case, one source
conflict, one stale-version claim, one missing-module claim, one security claim,
one complete Component-coverage matrix, one real selected-adapter Agent
exchange, one rich multi-format payload, and one requirement-addition case.
Orca terminal/UI evaluation is added only when its dedicated operator is
selected. Phase 40 must demonstrate that
only affected roles and outputs are recomposed, the live session applies the
accepted successor through read-back, and author-validator independence remains
valid. Phase 50 must demonstrate a detailed evidence-linked manuscript,
reproducible render, actual-PDF inspection, reader-task validation, independent
frozen-bundle verification, capability-gap handling, and complete settlement;
file existence or renderer success is insufficient.

## Execution-context Boundary

Consumers receive only the selected question, source subset, protected
constraints, output contract, budget, and handoff context. Unrelated domain
packets, prompt bodies, private reasoning, credentials, raw network traffic,
and mutable provider handles are omitted and recorded as such.

Each consumer also receives its own digest-bound context/tool/memory binding
and memory view. Only metadata needed for that consumer is projected from the
canonical session ledger. Peer partial memory, archive content, shared-memory
projections, and mutable session database content are never inserted into this
execution context; cross-Agent reuse occurs through immutable acknowledged
handoffs.

## Relationships

- [Source baseline](../sources/claude-code-internals-study-source-baseline.md)
- [Study roadmap](../../plan/agent-operation/claude-code-internals-study/00-roadmap.md)
- `artifacts/agent-loop/work/external-software-system-study/`
- `artifacts/agent-loop/work/progressive-knowledge-research/contract.md`
- `artifacts/agent-loop/work/external-software-system-study/references/deep-technical-study-report-and-pdf-operation.md`
- `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/`
- `artifacts/agent-loop/execution-preparation/tool-capability-resolution/`
- `artifacts/agents/spec/dynamic-agent-composition/contract.md`
- `artifacts/loop-architecture/components/adaptive-execution-control/README.md`

## Retrieval Cues

`Claude Code study operation`, `domain expert`, `role composition`, `added
requirement`, `adaptive execution`, `progressive research`, `claim ledger`,
`source validation`, `external software study`, `session agent`, `Orca runtime
adapter`, `terminal UI`, `Loop Architecture coverage`, `RSI capability gap`,
`Skill evolution`, `tool binding`, `study PDF report`.

## Unknowns And Conflicts

- The external-software system study Architecture/Swarm, framework controller,
  runtime adapter, observation, frontier coordination, adaptive control, and
  settlement bindings exist as report-only candidates but are not lifecycle-
  accepted or runtime-activated.
- The prepared example validates the `codex_subagent` binding structurally;
  live runtime convergence still requires an activated phase and fresh receipts.
- The prepared report toolchain proves a local HTML-to-PDF candidate render,
  not PDF/UA, PDF/A, assistive-technology acceptance, or final report quality;
  the report-production profile preserves those qualification gaps.
- The capability-evolution Architecture and Swarm are prepared but dormant;
  there is no observed runtime gap, candidate adoption, installation, or live
  self-modification receipt in this preparation work.
- Orca capability, guide compatibility, target, terminal/UI operations, and
  lifecycle joins remain intentionally unverified while the Orca adapter is
  `not_selected`.
- The requester-supplied `Windy3f3f3f3f/how-claude-code-works` URL is valid;
  every material use still binds its exact commit.
- Rights for using or publishing reconstructed code or prompt text are
  unresolved.
- The complete current-product behavior cannot be inferred from the fixed
  snapshot or explainer.
- Repository-wide removal of provider-specific references is a separate
  reusable-artifact workstream and is not performed by this study plan.

## Invalidation And Refresh

Refresh on requirement revision, domain/question change, source or official
version change, role/profile/catalog change, pattern/topology qualification,
validator-correlation change, repeated failure, publication decision, or any
new rights/privacy constraint. Reassess from the earliest affected owner and
emit at most one successor for an unchanged fingerprint.

## Non-Authority Boundary

This tracked procedure cannot itself dispatch workers, grant tools, authorize
source use, accept claims, advance a plan phase, publish knowledge, perform
external effects, or prove study completion. An explicitly selected session
controller and qualified runtime operator may execute only the separately
admitted session operations described above; their receipts do not alter this
document's `authorityEffect: none`.

## Change History

- 2026-09-22: Created the two-axis role model, domain capability catalog,
  requirement-change recomposition procedure, pattern selection, pilot scope,
  and external-software topology gap.
- 2026-09-22: Added session-executed Agent operation, Orca orchestration and
  terminal/UI adapter boundaries, complete Component coverage accounting, and
  agentized observation, frontier, adaptation, and settlement roles.
- 2026-09-22: Added the provider-neutral study Loop, separate Framework and
  Study Subject topologies, cold-start admission, direct typed messaging, rich
  semantic representations, affected-only requirement successors,
  deterministic readiness checks, and the dedicated inactive-by-default Orca
  exception.
- 2026-09-22: Bound Runtime And Persistence to the native Working Memory, AI
  Execution Envelope, session ledger, handoff, runtime-bundle, successor, and
  convergence owners; added cursor/view message checks and memory-isolation
  negative cases.
- 2026-09-22: Added requirement revision 3 with the requested videos and
  companion articles, source-family and transcript ceilings, analysis-method
  extraction, prerequisite-aware domain composition, four execution rounds,
  deep causal explanation, direct peer evidence exchange, and independent
  adversarial validation.
- 2026-09-22: Added requirement revisions 4 and 5 with a separate deep-report
  and PDF pipeline, actual-PDF and reader validation, anti-premature-completion
  gates, and controlled reuse-first RSI for Skill/tool candidates adopted only
  at independently validated successor checkpoints.
