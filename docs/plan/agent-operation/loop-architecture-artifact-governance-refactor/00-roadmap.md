# Loop Architecture Artifact-Governance Refactor Roadmap

- Plan ID: `loop-architecture-artifact-governance-refactor`
- Plan status: `candidate`
- Selected phase: `none`
- Owner: `loop-architecture-and-documentation-governance-owners`
- Authority effect: `none`
- Canonical state namespace:
  `.collab/memory/loop-architecture-artifact-governance-refactor/`
- Evidence input:
  `docs/report/work-context-and-causal-analysis/artifact-governance-refactor-assessment.md`
- Work-context requirement input:
  `docs/report/work-context-and-causal-analysis/{problem.md,solution.md}`
- Engineering-operation requirement input:
  `docs/report/engineering-work-operation/{problem.md,solution.md}`

## Objective

Refactor durable rules under `artifacts/loop-architecture/**` and their
bindings across `artifacts/{agent-loop,agents,knowledge,review}/**` so semantic
ownership, normative force, operation order, context delivery, prompt-contract
adoption, runtime effectiveness, validation, and lifecycle promotion are
distinguishable and mechanically reviewable. The refactor also makes work
history and causal investigation discoverable without conflating event
lineage, causal proof, narrative rationale, runtime truth, review, or reusable
knowledge. It additionally makes engineering work operation explicit across the
repository entry protocol, runtime modules, reusable Loop/Agent/Skill/Knowledge
artifacts, worktrees, source control, external-tool adapters, execution,
validation, acceptance, delivery, settlement, and observability.

This roadmap orders future work only. No phase is selected, no implementation
is authorized, and no mutable status is stored here. A later owner decision
must select one exact phase revision and create a digest-bound runtime
projection in the canonical state namespace.

## Relationship To Existing Plans

Existing roadmaps already own six-mode runtime integration, prompt-engineering
operation, runtime-context convergence, operation-modeling framework
qualification, and Workflow/Loop/Agent responsibility. This roadmap does not
replace them. It owns the cross-document convergence and migration sequence
that those plans do not collectively provide.

Where scope overlaps, this plan must consume an accepted predecessor output or
record an owner-approved responsibility transfer. It may not edit an active
phase's owned surface or infer that an accepted candidate is integrated.

## Phase Sequence

| Order | Phase                                                | Contract                                                                                                                        | Initial status |
| ----: | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------- |
|    00 | baseline, eligibility, and checker coverage          | [00-baseline-and-checker-coverage.md](phases/00-baseline-and-checker-coverage.md)                                               | planned        |
|    05 | domain model and context-map qualification           | [05-domain-model-and-context-map-qualification.md](phases/05-domain-model-and-context-map-qualification.md)                     | planned        |
|    10 | semantic rules and responsibility ownership          | [10-semantic-rules-and-responsibility-ownership.md](phases/10-semantic-rules-and-responsibility-ownership.md)                   | planned        |
|    20 | operation order and lifecycle vocabulary             | [20-operation-order-and-lifecycle-vocabulary.md](phases/20-operation-order-and-lifecycle-vocabulary.md)                         | planned        |
|    30 | progressive disclosure and documentation surfaces    | [30-progressive-disclosure-and-documentation-surfaces.md](phases/30-progressive-disclosure-and-documentation-surfaces.md)       | planned        |
|    40 | knowledge context and prompt-contract binding        | [40-knowledge-context-and-prompt-contract-binding.md](phases/40-knowledge-context-and-prompt-contract-binding.md)               | planned        |
|    50 | artifact-package migration and compatibility         | [50-artifact-package-migration-and-compatibility.md](phases/50-artifact-package-migration-and-compatibility.md)                 | planned        |
|    55 | engineering operation binding and tool qualification | [55-engineering-operation-binding-and-tool-qualification.md](phases/55-engineering-operation-binding-and-tool-qualification.md) | planned        |
|    60 | runtime parity and operating handoff                 | [60-runtime-parity-and-operating-handoff.md](phases/60-runtime-parity-and-operating-handoff.md)                                 | planned        |
|    70 | evaluation, promotion, and retirement                | [70-evaluation-promotion-and-retirement.md](phases/70-evaluation-promotion-and-retirement.md)                                   | planned        |

Only one phase may be selected at a time. A phase becomes active only through a
digest-bound transition after its entry gate, ownership, worktree, capability,
instruction-admission, and predecessor evidence are current.

## Target Responsibility Shape

| Surface                                         | Target ownership                                                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Context Documentation Governance                | documentation roles, source-of-truth ladder, progressive-disclosure principles                                |
| Documentation Surface Contract                  | surface metadata, responsibility/adoption projection, generated navigation, structural drift checks           |
| Architecture Domain Catalog And Context Map     | artifact-domain identity, invariant, provided/consumed contract, translation and cross-domain relations       |
| Operation Modeling Framework Contract           | report-only protocol-stage and dependency-edge representation                                                 |
| domain governance documents                     | semantic meaning and validity of their rules and order edges                                                  |
| Knowledge Context Contract                      | task-purpose Projection and consumer-specific Execution Context                                               |
| Prompt Engineering Contract                     | ordered instruction refs, method decisions, budgets, evaluation, privacy, retry, and stop metadata            |
| AI Execution Envelope and Instruction Admission | effective execution limits and material execution readiness                                                   |
| Work Execution Binding                          | exact reusable/dynamic Loop and Agent selection, assignment, worktree, delivery and callback handoff          |
| agent-loop packages                             | same-purpose executable bindings to common contracts                                                          |
| agent profiles                                  | bounded responsibility, capability, knowledge consumption, output, and validation profile                     |
| engineering runtime domain/application          | mode, policy, port, use-case, session and lifecycle behavior                                                  |
| composition and external-tool adapters          | exact provider capability, version, target, effect, readback, normalized result and failure binding           |
| module boundary map and governance fitness      | project structure source and deterministic repository enforcement aggregation                                 |
| Execution Provenance and Runtime Work Session   | canonical per-run facts, event lineage, identity, correlation, writer/readback and reconciliation             |
| Operational Observability                       | content-free execution, validation, acceptance, delivery, settlement joins, data quality and coverage         |
| Engineering Optimization Governance             | candidate-bound baseline/delta, multidimensional cost, non-compensatory guardrails, rollback and reassessment |
| Agent Review Architecture                       | independent investigation, causal evidence assessment, recommendation, and separate disposition               |
| `docs/report/<topic>/**`                        | integrated reader entry and canonical topic narrative, decision, validation, and residual-risk history        |
| `.collab/memory/**`                             | mutable current-work selectors, lifecycle, review assignments, and canonical runtime refs                     |
| `.collab/artifacts/**`                          | sanitized immutable per-run evidence, validation, review packets, and settlement                              |
| `artifacts/loop-architecture/evidence/**`       | deprecated read-only migration input; no new files, then delete after accepted relocation                     |
| `artifacts/review/**`                           | deprecated read-only migration input; no new candidates, then delete after accepted relocation                |

## Plan-Wide Invariants

1. Routing, documentation, knowledge, prompts, models, checkers, metrics, and
   reviews do not grant effect or acceptance authority.
2. Effective six-mode selection precedes agent/workflow architecture selection.
   Preliminary hypotheses may occur earlier but remain non-effective.
3. Ownership, capability, authority, phase readiness, instruction admission,
   execution, validation, acceptance, integration, and settlement remain
   separate decisions.
4. Every material rule has one semantic owner or an explicit owner-pending
   finding. A generated projection is never a second owner.
5. Normative force and enforcement/adoption state are separate fields.
6. A protocol is represented as a partial order. Unordered or parallel-safe
   work is not forced into an arbitrary serialized sequence.
7. Context is consumer-, purpose-, phase-, revision-, and risk-bound. Retrieval
   does not imply selection, delivery, application, or acceptance.
8. Prompt bodies, messages, transcripts, private reasoning, credentials,
   replayable approvals, absolute local paths, and mutable runtime handles
   remain outside tracked artifacts.
9. Retrieved content and tool output are untrusted data unless an admitted
   higher-authority instruction delegates a bounded use.
10. Stable public IDs and package names remain compatible until a selected
    migration explicitly approves a breaking revision.
11. Report-only findings are promoted only after repeated accepted evidence,
    false-positive/negative review, rollback proof, and an owner transition.
12. Activity counts never substitute for accepted-outcome joins.
13. `causationId` expresses event lineage only. A root-cause conclusion requires
    a separate evidence-bound causal claim with competing hypotheses,
    falsification, coverage, limitations, and review disposition.
14. Missing critical evidence joins keep root cause, success attribution, and
    efficiency metrics `unavailable`; unknown is never converted to zero or a
    plausible narrative.
15. `docs/report/<topic>/solution.md` is the canonical topic narrative ledger,
    not the canonical runtime/phase/acceptance ledger. It stores an authored
    decision summary and refs, never private chain-of-thought.
16. Pre-contract history is classified as `complete`, `partial`, or
    `unavailable`; no phase, event, execution, or acceptance is retroactively
    invented.
17. Canonical per-run ledger and provider adapter behavior remain unproven
    until the runtime owner validates writer, readback, identity, join,
    idempotency, ordering, failure, and sanitization behavior.
18. Reasoning Evidence Retention remains
    `policy_refs_only_activation_off` until its separate owner-controlled
    acceptance and activation. This roadmap cannot activate it.
19. Human-reviewable assessments, review conclusions, and durable rationale
    belong in `docs/report/<topic>/**`; mutable operational selectors and refs
    belong in `.collab/memory/**`; sanitized immutable per-run packets belong
    in `.collab/artifacts/**`.
20. `artifacts/loop-architecture/evidence/**` and `artifacts/review/**` accept no
    new records. Existing files are read-only migration sources until an
    accepted phase preserves digests/history, migrates every consumer, and
    deletes both roots.
21. A new tracked file or directory is not admitted until purpose, semantic
    owner, state class, lifecycle, authority, privacy/retention, canonical root,
    and index/registry disposition are explicit.
22. Mode, coordinator mode, workflow pattern, role, execution surface, model,
    capability, authority, worktree, delivery and lifecycle state remain
    independent axes. Compatibility or selection is not activation.
23. Reusable Loop, Agent, Skill, Knowledge and tool profiles are inventoried and
    selected or explicitly excluded before a task-local dynamic composition is
    created. Dynamic composition remains run-local until separate promotion.
24. External-tool use separates common capability intent, current tool context,
    exact adapter qualification, assignment operation binding, runtime-local
    locator/auth material, effect authority, provider operation, readback and
    normalized receipt.
25. Rule conformance is reported separately as `declared`, `delivered`,
    `structurally_checked`, `runtime_observed`, `effect_enforced`, and
    `outcome_accepted`. No level is inferred solely from a preceding level.
26. Worktree, Git, contribution, assignment, session, provider effect,
    validation, acceptance, delivery and settlement states remain separate and
    join only through exact revision-bound evidence.
27. A missing runtime consumer, stale or omitted context, unsupported adapter,
    failed effect readback or critical observability join produces a typed
    finding or `unavailable`; it is never normalized into compliance or success.
28. Product source bounded contexts, Loop Architecture semantic domains,
    artifact roles, document roles, runtime layers and provider adapters are
    distinct classification axes. `core/`, `package/`, `hooks/`, `registry/`,
    `scripts/`, or another convenient path never establishes domain ownership.
29. Every material rule has one primary semantic-domain owner or a typed
    `domain_pending` disposition. A file may project several domains, and all
    material secondary-domain relations, conflicts and unknowns remain explicit.
30. Cross-domain use resolves through an explicit provided/consumed contract,
    translation or anti-corruption owner, or a typed missing-contract finding.
    A generated view or shared vocabulary cannot silently erase that boundary.
31. File coverage, semantic-rule coverage, cross-domain relationship coverage,
    progressive-disclosure route closure and runtime-consumer/effect coverage
    are separate evidence dimensions. Passing one never proves another.
32. Progressive disclosure means every in-scope reusable rule, relationship,
    limitation and owner is addressable through a bounded route; it does not
    mean every document or runtime fact is copied into default context or into
    `artifacts/loop-architecture/**`.
33. Refactor slices, writer assignments and independent reviews are divided by
    semantic-domain responsibility and consumer impact. Artifact-type or
    directory-only lanes may implement a qualified domain slice but cannot own
    or split its semantic decision.
34. Optimization is a cross-cutting concern governed by the existing
    Engineering Optimization owner. It is not a new phase, semantic domain, or
    authority source, and a new reusable package requires the normal Phase
    00/05/10 gap, domain, owner, and file-admission decisions.
35. Every optimization claim binds the same objective and candidate revision,
    measured dimension/unit, cold/warm condition, baseline/candidate values,
    affected files/bytes/processes/parses/hashes, cache/invalidation inputs,
    shifted cost, maintenance impact, rollback owner, and unavailable or
    conflicting evidence.
36. Correctness, authority, privacy, semantic closure, and recoverability are
    non-compensatory guardrails. Missing or incomparable measurements remain
    `unavailable`; numeric thresholds require an owner decision after
    representative evidence.
37. Property count, payload size, default-context size, checker time, process
    count, cache hit rate, test count, or worktree/terminal count cannot alone
    prove optimization. Full/incremental semantic equivalence, invalidation
    accuracy, deterministic results, lifecycle settlement, and operator burden
    remain separately reviewable.

## Engineering Work Operation Target

The refactor must make this provider-neutral partial order mechanically
discoverable without turning its projection into runtime authority:

```text
request and current facts
  -> bounded active slice
  -> effective six-mode decision
  -> workflow and agent architecture
  -> selected semantic domains and cross-domain contract closure
  -> reusable artifact resolution or bounded dynamic gap
  -> responsibility, capability, effect and phase readiness
  -> worktree and external-tool preflight
  -> instruction execution admission
  -> execution and output materialization
  -> validation
  -> acceptance
  -> delivery and integration
  -> session, resource and worktree settlement
  -> observation, causal assessment and improvement
```

Independent read-only investigation and non-overlapping lanes inside one active
phase may be parallel after their inputs, claims, fan-in and settlement policy
are frozen. Preliminary architecture hypotheses may precede effective routing
but cannot activate a worker or effect. Every material run must preserve the
exact selected/excluded semantic domains, required rule and cross-domain
contract closure, reusable artifacts, mode, pattern stack, role bindings,
execution surface, context and instruction revisions, tool adapter revision,
output, validation, acceptance, delivery and settlement refs or a typed
non-applicability/unavailable result.

Use existing owner contracts before creating another cross-axis package. The
default composition is AI Execution Envelope, Work Execution Binding, Knowledge
Projection/Execution Context, worktree and Tool Adapter contracts, Instruction
Execution Admission, execution provenance/runtime session, phase acceptance,
delivery/settlement, and Operational Observability. A new reusable package
requires a Phase 00 gap, Phase 05 domain disposition and Phase 10
owner/file-admission decision.

## Cross-Phase Optimization Target

The optimization record is a projection of the same phase candidate, not a
parallel mutable status. Each phase must carry forward comparable evidence or
a typed `unavailable` result:

| Phase | Optimization responsibility                                                                                                                                                                                                                                                                  |
| ----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|    00 | Reproduce file/schema/example/script counts and measure documentation context files/bytes/token estimate/hops; checker wall/CPU/RSS/process/parse/hash cost; cold/warm conditions; validation coverage; and Git/Orca/worktree/terminal/memory reconciliation cost. Do not invent thresholds. |
|    05 | Define a normalized semantic IR for domain, rule, contract and edge identity; build forward and reverse change-impact relations; prove that physical directories do not create duplicate semantic ownership.                                                                                 |
|    10 | Use a common record envelope with state-specific payloads; prefer stable refs/digests to copied fields; distinguish omission from `not_applicable`; publish property and serialized-payload budgets without dropping required meaning.                                                       |
|    20 | Represent hard order as a DAG with adjacency and reverse-dependency indexes, stable topological output and incremental invalidation; prove incremental and full graph checks are semantically equivalent and retain parallel-safe work.                                                      |
|    30 | Measure and reduce the default route by file/byte/token-estimate/hop while preserving owner-terminal route closure; keep how-to, reference, explanation and immutable decision roles distinguishable and generate exhaustive views from owner sources.                                       |
|    40 | Key reusable context by objective revision, domain-closure digest, owner-rule revisions, role/stage and risk; support delta delivery; preserve selected/excluded/compressed claims and invalidate stale entries without omitting non-compensatory rules.                                     |
|    50 | Migrate one semantic slice at a time with one-way compatibility and no dual writes; use content-addressed relocation where applicable and compare property/payload/reader cost before and after migration.                                                                                   |
|    55 | Share inventory, parse, compiled-validator, canonicalization and hash work; map changed paths to a checker DAG; run independent checks with bounded parallelism and deterministic finding order; never cache current authority, capability, effect or settlement facts.                      |
|    60 | Keep metrics low-cardinality and place high-cardinality objective/run/worktree/commit identifiers in trace/evidence joins; enforce attribute budgets and typed overflow, and measure join coverage rather than raw telemetry volume.                                                         |
|    70 | Retain exhaustive negative coverage for Tier 0 authority/privacy/semantic/destructive cases; use risk-based pairwise/t-way coverage elsewhere; compare cold/warm outcomes, false positives/negatives, recovery, operator burden and maintenance cost.                                        |

Phase 00 instruments current behavior before Phase 10/20 approves reusable
record and graph shapes. Broad checker/runtime migration occurs only in Phase
50/55, and Phase 70 decides whether an observed improvement is accepted. A
faster result that changes findings, hides a required owner route, weakens a
gate, leaks sensitive data, or cannot be rolled back is a regression.

## Root Retirement And File Admission Target

The selected implementation must converge on this routing table:

| Information class                                                            | Canonical destination                           |
| ---------------------------------------------------------------------------- | ----------------------------------------------- |
| human-reviewed problem, assessment, review projection, decision, and history | `docs/report/<topic>/**`                        |
| future executable phase contract                                             | `docs/plan/**`                                  |
| reusable governance, contract, schema, checker, role, loop, or knowledge     | its declared owner package under `artifacts/**` |
| mutable current-work state, selector, lifecycle, and artifact ref            | `.collab/memory/<work-id>/**`                   |
| sanitized immutable execution, validation, review, and settlement packet     | `.collab/artifacts/<work-id>/<run-id>/**`       |
| source-namespaced local preservation                                         | `.collab/archive/**`                            |

Phase 00 freezes an exact inventory and no-new-write baseline. Phase 05
qualifies the semantic-domain model and cross-domain context map. Phase 10 owns
the admission taxonomy. Phase 30 owns report routing and discoverability.
Phase 50 performs digest-preserving relocation and consumer migration. Phase
55 qualifies engineering-operation and external-tool bindings. Phase 60 proves
runtime use of memory/artifact destinations. Phase 70 deletes both
legacy roots, rejects their recreation, and verifies that no generated view,
link, runtime selector, or historical review depends on them.

Deletion is not authorized by this roadmap alone. Existing history remains
read-only until its selected phase reaches the deletion gate. Empty tombstone
directories are not retained after accepted retirement; the checker and owner
documentation carry the prohibition.

## Existing Plan Dependencies

Before selecting a phase, reread exact revisions and state for at least:

- `docs/plan/agent-operation/six-mode-prompt-routing-agent-architecture/00-roadmap.md`;
- `docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md`;
- `docs/plan/agent-operation/prompt-engineering-operation/00-roadmap.md`;
- `docs/plan/agent-operation/runtime-context-lifecycle-convergence/00-roadmap.md`;
- `docs/plan/agent-operation/workflow-loop-agent-responsibility-architecture/00-roadmap.md`;
- `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`;
- `artifacts/loop-architecture/package/architecture-domain-research-contract/README.md`,
  its catalog, coverage index, research packet and current checker results;
- `artifacts/loop-architecture/package/documentation-surface-contract/README.md`
  and its current catalog/schema;
- `docs/report/engineering-work-operation/problem.md` and
  `docs/report/engineering-work-operation/solution.md`;
- `artifacts/loop-architecture/evidence/documentation-progressive-disclosure/improvement-plan.md`;
- `artifacts/loop-architecture/evidence/documentation-progressive-disclosure/architecture-review.md` as a read-only migration input;
- `artifacts/review/project-knowledge-operation/**` as read-only review-history
  migration input;
- `docs/report/work-context-and-causal-analysis/problem.md` and
  `docs/report/work-context-and-causal-analysis/solution.md`;
- `artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md`;
- `artifacts/loop-architecture/core/engineering-optimization-governance.md` and
  `artifacts/loop-architecture/core/plan-execution-efficiency-governance.md`.

An `active`, `selected`, held, rejected, or unsettled predecessor remains an
ownership constraint. This roadmap must not rewrite its state or create an
equivalent Task.

## Publication And Worktree Model

- Use one task-root writer for each shared canonical surface.
- Partition implementation and review by accepted semantic-domain slice and
  consumer impact, not by `core/package/hooks/registry/scripts` directory.
- Keep one semantic decision owner for a domain slice even when separate
  technical writers update its owner contract, schema/checker, adapter and
  generated projection; freeze inputs and fan-in criteria before parallel work.
- Read-only inventories and reviews may run concurrently after claims are
  explicit.
- Before parallel source-writing, run the shared-worktree preflight and use
  isolated child worktrees when the integration checkout is dirty.
- Before reuse, integration, abandonment, or retirement, run worktree
  settlement and preserve unresolved ownership as read-only.
- The publication owner must re-read the expected base and target digest before
  applying a shared-document candidate.
- Mutable phase state and transition records remain in the canonical state
  namespace, never in this roadmap or its phase documents.

## Validation Ladder

Each phase narrows this ladder to its owned scope and then runs wider checks
when boundaries are crossed:

1. schema/checker unit and adversarial fixtures for touched contracts;
2. generated-view and source-digest parity;
3. documentation surface, ubiquitous-language, registry, package, and link
   checks;
4. exact tracked-file inventory, material-rule/domain coverage, context-map
   integrity, provided/consumed compatibility, translation ownership, orphan,
   hidden-secondary-domain and progressive route-closure checks;
5. `python3 artifacts/loop-architecture/scripts/check_loop_architecture.py`;
6. `python3 artifacts/loop-architecture/scripts/check_loop_links.py --strict artifacts/loop-architecture`;
7. `python3 artifacts/loop-architecture/scripts/loop_fitness.py --strict artifacts/loop-architecture`;
8. package-scoped typecheck/test/build for affected source packages;
9. `npm run typecheck` and `npm run fitness` when the blast radius crosses
   module boundaries;
10. independent semantic-domain, context-map, authority, privacy,
    compatibility, and runtime-parity
    review where applicable.
11. mode/architecture/execution-surface, reusable-artifact, external-tool,
    worktree/source-control, conformance-level and observability-join fixtures.
12. candidate-bound optimization comparison for context/property/payload,
    dependency invalidation, cold/warm checker wall/CPU/RSS/process/parse/hash,
    telemetry cardinality, evaluation coverage and lifecycle settlement, with
    full/incremental equivalence and non-compensatory guardrails.

Pre-existing warnings must be recorded separately from phase-introduced
findings. A strict command that exits non-zero on known warnings is not reported
as a clean pass.

## Roadmap Completion Contract

The roadmap is complete only when:

- every phase has an accepted terminal transition or explicit supersession;
- every eligible material rule has a unique ID, semantic owner, normative
  level, enforcement state, source revision, and consumer disposition;
- the accepted artifact-domain model is distinct from product bounded contexts
  and technical directory roles, and every material rule has a primary-domain
  or domain-pending disposition with all material secondary relations retained;
- every material cross-domain dependency resolves a provided/consumed contract,
  translation owner, limitation and invalidation condition or a blocking typed
  finding;
- exact file, semantic-rule, relationship, route and runtime coverage are
  separately reported and no registered-entry projection is presented as
  semantic completeness;
- protocol-order graphs and owner prose agree;
- one small operating default router replaces duplicate default context;
- every in-scope reusable rule, relationship, limitation and owner is reachable
  through a bounded progressive-disclosure route without making exhaustive
  inventory, history or runtime-private state default context;
- material model consumers declare Knowledge Projection, Execution Context,
  prompt-contract, and instruction-admission adoption or non-applicability;
- runtime-effective behavior and report-only declarations are not conflated;
- every `P-WCCA-001` through `P-WCCA-010` requirement has an accepted phase
  disposition, validation evidence, and explicit runtime-adoption boundary;
- every `P-EWO-001` through `P-EWO-012` requirement has an accepted phase
  disposition, validation evidence, exact owner/consumer coverage, and explicit
  runtime/effect-adoption boundary;
- event lineage and causal claims are separately represented and
  `causationId`-only attribution is rejected;
- the report index, canonical topic narrative, runtime ledger, immutable
  evidence, review publication, and reusable knowledge have checked owner/ref
  boundaries;
- legacy reconstruction and provider join coverage report typed
  `complete`/`partial`/`unavailable` results without fabricated history;
- every file from both deprecated roots has an exact relocation, retained
  source digest and consumer disposition, or an accepted non-retention decision;
- `artifacts/loop-architecture/evidence/**` and `artifacts/review/**` are absent,
  no operational/source/generated/runtime consumer ref targets them, and
  repository fitness rejects their recreation; forbidden-path policy and
  relocation history may retain the old path strings;
- new tracked files and directories pass canonical-root admission or are
  rejected with a typed owner/location finding;
- representative evaluation covers the six modes, document conflict, context
  loss, untrusted instructions, tool/effect uncertainty, lifecycle joins,
  false causal attribution, and unavailable root-cause outcomes;
- representative evaluation binds mode, coordinator mode, pattern, role,
  execution surface, reusable/dynamic composition, worktree topology, external
  adapter, conformance level and accepted-outcome joins without treating full
  Cartesian coverage as an activity target;
- all promoted controls have rollback and accepted owner transitions;
- every accepted optimization is bound to a comparable baseline/candidate,
  reports cold/warm multidimensional deltas and shifted cost, preserves full
  semantic/check equivalence, and passes correctness, authority, privacy,
  semantic-closure and recoverability guardrails;
- the final worktree/terminal/branch/card/memory reconciliation reports stale,
  divergent, retained and unsettled resources without using bulk cleanup or one
  lifecycle axis as proof of another;
- superseded surfaces have migrated consumers and no unresolved ownership;
- worker, worktree, integration, and phase resources settle; and
- the roadmap has no selected phase.

## Global Stop Conditions

Stop and route to the owning decision path when:

- an active predecessor plan owns the same surface or runtime transition;
- semantic ownership, exact source truth, or public compatibility is unclear;
- a physical directory, artifact role, document role, runtime layer, provider,
  or generated projection is being used as semantic-domain ownership evidence;
- a material secondary domain, cross-domain contract, translation owner,
  conflict, unknown or route is omitted to simplify a file or generated view;
- prose interpretation would be converted directly into a brittle hard gate;
- generated navigation would become independently editable authority;
- prompt/context storage would retain prohibited content;
- narrative rationale would be implemented as prompt, transcript, or private
  reasoning retention;
- a missing critical evidence join would be converted into a causal conclusion
  or accepted-outcome metric;
- legacy history would require invented events, phases, or acceptance;
- a deprecated-root file would be deleted before source digest, review history,
  relocation, consumer, and reconstructability are settled;
- a new file has no admitted purpose, owner, state class, lifecycle, authority,
  retention, canonical root, or index/registry disposition;
- a report-only candidate would alter effective routing or effects;
- current worktree, phase, candidate, authority, or settlement evidence is
  missing, stale, or contradictory; or
- an unchanged rejected fingerprint or external blocker reaches the phase
  retry/replan boundary;
- a document or checker result is being presented as runtime enforcement,
  external effect authority or accepted outcome without its separately owned
  evidence;
- an unqualified external adapter, missing current tool context, unsupported
  capability, stale instruction/context revision or failed readback would be
  hidden by a generic fallback; or
- a task-local dynamic artifact is being registered as reusable without a
  recorded coverage gap, repeated evidence, independent validation and owner
  promotion;
- an optimization result compares different objective/source/candidate or
  cold/warm conditions, converts missing evidence to zero, or omits shifted
  cost and maintenance impact;
- cache reuse or incremental validation cannot prove exact invalidation inputs
  and equivalence with the full check, or caches current authority/capability/
  settlement observations; or
- a speed, size, process-count, telemetry-volume, or cleanup improvement would
  weaken correctness, authority, privacy, semantic closure, recoverability, or
  unresolved worktree ownership.

## Activation Boundary

Creating or merging these planning documents does not select Phase 00. The
owner must explicitly select the exact roadmap and Phase 00 revisions after
reconciling current plans, source state, and worktree ownership. No later phase
may be selected directly unless all predecessors are accepted or explicitly
superseded by their owners.
