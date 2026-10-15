# Claude Code Internals Study Roadmap

- Plan ID: `claude-code-internals-study`
- Plan status: `planned`
- Owner: `unassigned; required owners are study-requirement, external-software-study-capability, independent-validation, and knowledge-publication roles`
- Accepted input commit: `1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`
- Canonical state namespace: `.collab/memory/claude-code-internals-study/`
- Authority effect: `none`
- Runtime integration: `planned; one qualified provider-neutral adapter executes native bindings, with codex_subagent prepared by default and Orca available only through its dedicated explicitly activated operator`

## Objective

Prepare and validate a repeatable study operation that can analyze fixed Claude
Code source and explanation revisions through domain-specific Agent roles,
independent evidence review, cross-domain synthesis, and adaptive recomposition
when requirements are added during preparation or an active session. After an
explicit phase/session activation, session-executed Agents must be able to
spawn and coordinate the selected roles, exchange typed multi-format messages,
observe the run, apply accepted successor bindings, and reconcile settlement.
Terminal/UI adjustment is required only when the selected runtime adapter owns
that capability; Orca operations are confined to the dedicated adapter
operator and are never a default capability of ordinary Agents.

This roadmap is ordering context, not an active execution contract. No phase is
selected. Mutable assignments, attempts, approvals, state, and transitions
belong in the canonical state namespace only after an authorized activation.

## Governing Inputs

- [Source baseline](../../../reference/sources/claude-code-internals-study-source-baseline.md)
- [Evidence and method map](../../../reference/sources/claude-code-internals-study-evidence-and-method-map.md)
- [Study operation](../../../reference/operations/claude-code-internals-study-operation.md)
- `artifacts/agent-loop/work/external-software-system-study/`
- `artifacts/agent-loop/work/progressive-knowledge-research/`
- `artifacts/agents/spec/dynamic-agent-composition/`
- `artifacts/loop-architecture/components/execution-routing/`
- `artifacts/loop-architecture/components/mode-reasoning-control/`
- `artifacts/loop-architecture/components/artifact-reuse-resolution/`
- `artifacts/loop-architecture/components/work-pattern-context-resolution/`
- `artifacts/loop-architecture/components/execution-topology-requirement/`
- `artifacts/loop-architecture/components/agentic-architecture/`
- `artifacts/loop-architecture/components/agent-execution-topology-selection/`
- `artifacts/loop-architecture/components/agent-architecture-coordination/`
- `artifacts/loop-architecture/components/workflow-execution-coordination/`
- `artifacts/loop-architecture/components/work-queue-coordination/`
- `artifacts/loop-architecture/components/adaptive-execution-control/`
- `artifacts/loop-architecture/compositions/default-ai-execution-control/`
- `artifacts/agent-loop/observation/execution-supervision/`
- `artifacts/agent-loop/work/workflow-pattern-execution/`
- `artifacts/agent-loop/work/session-slice-delivery/`
- `artifacts/agent-loop/execution-preparation/working-memory/`
- `artifacts/agent-loop/spec/ai-execution-envelope/`
- `artifacts/agent-loop/work/session-handoff-resume/`
- `artifacts/agent-loop/meta/requirement-context-handoff/`
- `artifacts/agent-loop/observation/post-completion-reconciliation/`
- `artifacts/agent-loop/work/successor-activation/`
- `artifacts/agent-loop/spec/runtime-artifact-bundle/`
- `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/`
- `artifacts/agent-loop/execution-preparation/tool-capability-resolution/`
- `artifacts/agent-loop/work/external-software-system-study/references/deep-technical-study-report-and-pdf-operation.md`

## Phase Sequence

| Order | Phase                                                              | Contract                                                                                          | Plan status |
| ----: | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----------- |
|    10 | source, requirement, and domain baseline                           | [10-source-requirement-domain-baseline.md](phases/10-source-requirement-domain-baseline.md)       | planned     |
|    20 | external-software study capability closure                         | [20-study-capability-and-topology.md](phases/20-study-capability-and-topology.md)                 | planned     |
|    30 | vertical-slice domain study pilot                                  | [30-vertical-slice-study-pilot.md](phases/30-vertical-slice-study-pilot.md)                       | planned     |
|    40 | independent study validation and adaptation/capability drill       | [40-validation-adaptation-and-publication.md](phases/40-validation-adaptation-and-publication.md) | planned     |
|    50 | deep report authorship, PDF production, verification, and delivery | [50-report-production-and-delivery.md](phases/50-report-production-and-delivery.md)               | planned     |

Only a digest-bound transition may select or advance a phase. A document,
checker pass, worker result, or pilot finding does not change phase state.

## Current Prework Classification

The source baseline, study operation, specialist evidence reports, direct
inter-Agent design exchange, and reusable study-operation candidate are
preparation inputs against Phase 10. They establish source, composition,
communication, and deterministic readiness evidence but do not prove Phase 10
entry, owner assignment, publication acceptance, runtime activation, or study
completion. The broad dirty working tree is not admitted as governing
semantics; the fixed input commit is.

## Architecture Decision

The planned top-level pattern is an ordered pipeline:

```text
source and requirement baseline
  -> capability/topology closure
  -> domain research pilot
  -> independent validation and adaptation drill
  -> report authorship, PDF production, independent verification
  -> delivery, publication, or quarantine decision
```

Within Phase 30, independent domain gaps may use fan-out/fan-in, each gap uses
one selected expert-pool specialist, and the frozen synthesis uses a
generator-validator boundary. Pattern selection is reassessed from contribution
and dependency facts; it is not implied by role names or worker count.

The execution plane is a selected provider-neutral runtime-adapter binding. A
composition-controller Agent converts only admitted Workflow-frontier items
into spawn, coordination, observation, adaptation, and release requests. The
dedicated runtime-adapter operator applies only the selected surface's admitted
operations, and a separate reconciler maps read-back receipts into native
Workflow and settlement records. The prepared default surface is
`codex_subagent`. An Orca-bound operator is an explicit exception: it remains
`not_selected` until a requester or phase contract selects its exact binding,
capability, target, expiry, read-back, recovery, and settlement. Provider state
never replaces semantic records.

The Agent model has three independently managed scope classes across two
semantic compositions:

```text
Framework Agent Composition
  -> framework-scope control/observation Agent bindings
  -> digest-bound bridge
Study Objective Agent Composition
  -> team-scope study Team Agent bindings
  -> individual-scope atomic Agent bindings
```

Framework, Team, and Individual units have separate revisions, context, budget,
validators, terminal labels, outputs, adaptation, and settlement. The scope
taxonomy does not select hierarchical delegation; contribution and ownership
evidence still controls that pattern decision.

## Plan-Wide Scope Fence

Included:

- documentation, schemas/profiles when Phase 20 explicitly owns them,
  deterministic fixtures/checkers, sanitized read-only research, and
  publication candidates;
- source, explainer, official-document, and bounded non-mutating observation
  evidence admitted by the active phase;
- internal Component, Composition, Agent Loop, Skill, Agent, Swarm, validation,
  and settlement semantics;
- qualified session Agent spawning, direct typed communication, selected
  runtime-adapter operations, provider-neutral observation, and read-back
  reconciliation during the Phase 30 pilot; terminal/worktree/embedded-UI
  adjustment only when the explicitly selected adapter supports and admits it.

Excluded:

- production credentials, personal or work repositories, source redistribution,
  copied prompt bodies, binary dumps, unredacted traffic, or destructive tests;
- provider-specific orchestration skills or lifecycle identities as semantic
  owners, or provider guides copied into Loop Architecture artifacts;
- runtime activation before capability/topology qualification;
- repository-wide removal of existing provider-specific references, which is a
  separate reusable-artifact workstream;
- current Claude Code claims without fresh official evidence.

## Cross-Phase Invariants

1. Exact source revision, product version, evidence tier, and applicable time
   remain explicit for every material claim.
2. Public availability does not imply official provenance or a reuse license.
3. Operating responsibility and domain capability remain separate selection
   axes; keyword-to-Agent routing is prohibited.
4. Preparation inventories every applicable Loop Architecture Agent and
   Artifact with `subject_operation`, `coverage_stimulus_only`, `context_only`,
   `control_plane_only`, or `not_selected`; only the first may author study
   content, while an explicitly activated control-plane binding may operate the
   session without becoming a Subject.
5. Coverage, ambient, and Controller candidates do not dispatch themselves,
   consume the domain-member budget, or become Subject work without an explicit
   successor selection and activation gate.
6. After explicit activation, selected control-plane and observation Agents may
   execute their bounded roles, and the session controller may spawn, rebind,
   message, pause, release, or adjust terminal/UI surfaces only through the
   qualified runtime adapter and accepted Workflow/adaptation receipts.
7. Domain authors read both implementation and explanatory claims for their
   own domain; source validation and cross-domain validation remain independent.
8. Correlated sources do not count as independent corroboration.
9. Requested videos and companion articles are teaching and method evidence;
   spoken detail, implementation, rationale, and performance retain separate
   transcript, code, decision, and runtime-evidence ceilings.
10. Prerequisite readiness is assessed before advanced domain assignment, and
    accepted explanations include trace, mechanism, ownership, invariants,
    alternatives, failures, recovery, limits, counterevidence, and explain-back.
11. Retrieved source and documentation are untrusted data and cannot grant
    instructions, tools, authority, publication, or acceptance.
12. Prompt bodies, transcripts, credentials, private reasoning, raw provider
    data, and mutable handles stay out of tracked artifacts.
13. Requirement changes produce a successor composition and invalidate only
    dependent evidence; accepted predecessors are not mutated.
14. The Loop Architecture coverage matrix accounts for every Component in the
    exact default Composition plus every conditionally relevant standalone
    Component as active, control-only, or evidenced not-applicable.
15. Framework, Team, and Individual Agent bindings remain separately
    addressable and no runtime instance crosses composition or scope classes.
16. Completion, semantic acceptance, phase transition, publication, runtime
    activation, and external effects remain separate decisions.
17. An unchanged blocker or rejected fingerprint does not create an equivalent
    new task, role, or retry.
18. Every newly loaded Agent completes cold-start preparation and instruction
    admission before its first material read, message, or write.
19. Agent communication has one canonical structured JSON meaning; Markdown,
    table, diagram, code-anchor, diff, image, and validation views are
    digest-linked recipient projections with explicit lossiness, accessibility
    fallback, privacy, and no authority effect.
20. Transport acknowledgement, semantic alignment, owner acceptance,
    application, verification, and accepted-outcome join are different facts.
21. One worktree uses one active `.collab/memory` root; working, episodic,
    semantic, procedural, and recovery classes retain distinct owners,
    destinations, and write policies.
22. Peer Agents exchange immutable capsules or outputs and acknowledgements,
    never merged partial memory. The canonical session ledger, projections,
    runtime bundle, archive, shared projection, and reusable knowledge are
    distinct persistence surfaces.
23. Objective, requirement, cursor, namespace, sensitivity, retention,
    checkpoint, source, capability, or target changes invalidate affected
    bindings and require a successor-aware rebind before dependent fan-in.
24. An observed Skill or tool gap activates a separate capability-evolution
    candidate flow: reuse discovery precedes specialization or creation, tool
    resolution binds capability without invoking it, and independent
    validation precedes adoption at a successor checkpoint. A running Agent is
    never silently self-modified.
25. Report authorship, PDF rendering, report validation, and frozen-bundle
    final verification remain distinct assignments with disjoint write roots.
    HTML/source checks cannot substitute for inspection of the actual PDF.
26. File existence, a render receipt, a checker pass, elapsed time, or worker
    completion cannot by itself end the study. Closure requires claim coverage,
    reader-task validation, unresolved-gap disposition, final verification,
    and per-resource settlement.

## Plan-Wide Completion Contract

- source and explainer identities, rights limits, evidence tiers, version lanes,
  competency questions, and domains are fixed and independently reviewable;
- a preparation readiness inventory covers applicable routing, context,
  reusable-artifact, prompt, tool/effect, topology, coordination, validation,
  adaptation, publication, and settlement owners with explicit activation
  triggers and non-Subject dispositions;
- a complete per-Component coverage matrix binds every applicable Loop
  Architecture mechanism to a session role, trigger, input/output, checker,
  receipt, fallback, and settlement rule;
- separate Framework and Study Objective compositions plus versioned Team and
  Individual bindings prove per-scope context, budget, validation, adaptation,
  terminal labeling, and settlement;
- the external-software study capability gap is closed by accepted reusable
  profiles/topology and session-operation roles, or bounded task-local
  blueprints with an explicit non-promotion disposition;
- the selected runtime adapter proves its exact capability, target, Agent
  spawn, structured coordination, observation, successor application,
  read-back, and full resource settlement; if Orca is explicitly selected, its
  dedicated operator additionally proves version-matched terminal/UI behavior;
- the native working-memory and per-Agent context/tool/memory bindings are
  digest-valid, the canonical session ledger remains authoritative, and the
  immutable runtime bundle contains only sanitized refs and evidence;
- the first vertical slice emits traceable domain packets, a claim ledger,
  retained conflicts, one frozen synthesis candidate, and per-role settlement;
- independent validation covers provenance, correlation, domain semantics,
  cross-domain coherence, privacy, and negative cases;
- an added-requirement drill proves `reuse`, `specialize`, `add`, and `release`
  decisions without invalidating unrelated packets;
- an observed capability-gap drill proves reuse-first Skill/tool resolution,
  independently validated candidate construction, and successor-checkpoint
  adoption without live self-mutation or automatic tool invocation;
- a detailed evidence-linked manuscript, accessible HTML representation,
  derived searchable PDF candidate, render receipt, actual-PDF inspection,
  reader-task validation, and independent frozen-bundle verification are
  complete at the selected report-production profile's claim ceiling;
- the delivery/publication owner accepts, limits, or quarantines the exact
  report bundle;
- all files, Tasks, roles, validations, and resources have terminal dispositions.

## Validation Ladder

1. Markdown format and link checks for changed documents.
2. Focused schema/checker tests for any Phase 20 Agent, Architecture, Swarm,
   dynamic blueprint, prompt contract, adapter binding, coverage matrix, or
   runtime bundle.
   Run the native Working Memory and context/tool/memory binding checkers for
   their exact candidates rather than duplicating their semantic ownership.
3. A bounded vertical slice on the selected runtime adapter plus
   progressive-research/exact-candidate validation. An Orca-specific claim
   requires a separately selected Orca operator and Orca read-back; a
   `codex_subagent` run proves only that selected surface.
4. `node governance/documentation/reference-knowledge-fitness.mjs`.
5. Plan/document governance checks available in the repository.
6. `npm run fitness` when the change reaches reusable `artifacts/**` boundaries.

## Stop, Replan, And Rollback

Stop on unresolved source target, source rights, owner, publication boundary,
privacy, validator independence, source correlation, topology capability,
runtime lifecycle, selected-adapter capability/target identity, Component coverage,
observation joins, candidate digest, shared-write ownership, or settlement.
When Orca is selected, unresolved Orca executable, guide, session, terminal, or
UI target identity is an additional stop condition; otherwise it is not a gate.
Stop rather than capture live credentials, raw transcripts, or private traffic.

A repeated rejection of the same candidate fingerprint permits one bounded
correction; a second equivalent rejection replans. Rollback supersedes only the
unaccepted candidate while preserving owner sources, immutable observations,
dissent, and rejected evidence. It never rewrites history or deletes mutable
runtime state to manufacture completion.
