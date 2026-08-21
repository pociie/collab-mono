# Loop Architecture

## Purpose

This directory defines the reusable architecture for operating work loops.
It helps workers create, manage, compose, validate, and improve loop packages without binding common guidance to one task or module.

Use this root document as the entry point.

## Start Here

Choose the intent before loading owner contracts:

| Intent                                 | First owner                                                                            | Continue only when                                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| operate a loop                         | [Loop Governance](./core/loop-governance.md)                                           | the objective and active slice are known                                                                                               |
| plan or select an execution shape      | [Plan Execution Efficiency Governance](./core/plan-execution-efficiency-governance.md) | the slice is bounded; then use [Pre-Route Workflow Resolution](./core/pre-route-workflow-resolution.md)                                |
| create or improve a reusable package   | [Loop Package Standard](./package/loop-package-standard.md)                            | the need is reusable rather than current task state                                                                                    |
| understand document roles or lifecycle | [Context Documentation Governance](./package/context-documentation-governance.md)      | deeper machine projection is needed; then use the [Documentation Surface Contract](./package/documentation-surface-contract/README.md) |
| find a known registered artifact       | [Loop Artifact Index](./registry/loop-artifact-index.md)                               | exhaustive compatibility lookup is actually needed                                                                                     |

The report-only [generated intent router](./registry/start-here.md) provides
additional intent, lifecycle, and workflow-pattern views. Generated navigation
does not own meaning, lifecycle, authority, acceptance, or execution.

## Progressive Disclosure

1. Start with one intent above.
2. Read the named owner contract and stop when it answers the question.
3. Follow only the next contract named by that owner.
4. Use generated overview views to compare lifecycle or pattern options.
5. Use the exhaustive inventory and history/evidence surfaces only for explicit
   audit, migration, or review.

Candidate plans, research references, review evidence, and generated views are
addressable but are not guaranteed or default context. Their presence or a
passing checker never makes them current or accepted.

## Knowledge Store Composition

This directory owns provider-neutral knowledge governance, context/change
contracts, and discovery/publication hooks. The sibling
[Artifact Knowledge Repository](../knowledge/README.md) is the concrete curated
store for reusable architecture, DDD, evidence-validation, Orca, and Git
knowledge. Project- and work-item-specific research remains available through
[`docs/reference/**`](../../docs/reference/README.md). Loops compose stable IDs
from either store into bounded packets; they do not copy the entire stores into
every prompt or infer authority from retrieval.

## Engineering Decision-Support Boundary

A selected product Domain Vision Statement owns the Core Domain's purpose,
differentiating value, and beneficiary interests. The
[Engineering Operating Model](../../docs/architecture/engineering-operating-model.md)
owns the project-specific quality priorities, characteristic combinations,
tradeoffs, evidence expectations, and decision rules that protect that value.
This directory owns the provider-neutral mechanisms by which already-authorized
work executes, converges, recovers, integrates, and settles.

Loop contracts may carry an accepted vision or engineering-decision reference,
observe its execution, and stop on missing or stale authority. They do not
select stakeholder value priorities, redefine the Domain Vision, score an
architecture, or turn runtime evidence into acceptance authority.

## Exhaustive Compatibility Inventory

This inventory preserves discoverability and path compatibility. It is not a
reading order and should not be loaded as default context.

```text
artifacts/loop-architecture/
  README.md
  core/
    loop-governance.md
    loop-execution-guardrails.md
    completion-and-successor-governance.md
    plan-execution-efficiency-governance.md
    loop-composition-guide.md
    pre-route-workflow-resolution.md
    agent-composition-governance.md
    agent-configuration-governance.md
    agent-knowledge-role-governance.md
    workflow-loop-agent-responsibility-governance.md
    human-in-the-loop-governance.md
    engineering-optimization-governance.md
    engineering-gate-governance.md
    engineering-calibration-and-review-governance.md
    ai-execution-governance.md
    ai-execution-mode-operation-governance.md
    model-cost-routing-governance.md
    execution-provenance-governance.md
    runtime-work-session-governance.md
    runtime-artifact-governance.md
    worktree-lifecycle-governance.md
    slice-delivery-observability-governance.md
    shared-document-publication-governance.md
    source-control-governance.md
    branch-operation-governance.md
    github-work-item-governance.md
    knowledge-governance.md
    distributed-work-coordination-governance.md
    ubiquitous-language-governance.md
    tool-integration-governance.md
    agent-loop-extraction-governance.md
  package/
    loop-package-standard.md
    loop-context-contract.md
    loop-fitness-checks.md
    runtime-operation-convergence-contract.md
    work-history-checkpoint-recovery-contract.md
    work-history-checkpoint-recovery-catalog.json
    session-handoff-resume-contract.md
    lifecycle-ledger-reconciliation-contract.md
    worktree-lifecycle-recovery-contract.md
    loop-phase-workflow-candidate.md
    agent-role-profile-contract.md
    agent-review-architecture-contract/
      schemas/review-investigation-resolution.schema.json
      scripts/check_review_investigation_resolution.cjs
      scripts/compute_review_candidate_fingerprint.cjs
    six-mode-offline-evaluation-contract/
    agent-capability-package/
    agent-composition-binding-contract.md
    assurance-agent-authority-contract/
    dynamic-agent-composition-contract/
    dynamic-loop-composition-contract/
    runtime-artifact-bundle-contract/
    agent-responsibility-catalog.json
    ai-execution-envelope-contract.md
    ai-execution-mode-catalog.json
    ai-execution-mode-operation-catalog.json
    runtime-capability-catalog.json
    runtime-evidence-policy-catalog.json
    model-execution-cost-policy-contract.md
    model-execution-policy-catalog.json
    openai-gpt-5-6-provider-catalog.json
    context-documentation-governance.md
    github-work-item-contract/
    knowledge-context-contract/
    knowledge-store-projection-contract/
    knowledge-context-assessment-contract/
    knowledge-offline-gate-evaluation-contract/
    agent-knowledge-consumption-contract/
    instruction-execution-admission-contract/
    ai-execution-mode-transition-contract/
    work-objective-change-contract/
    tool-adapter-contract/
      schemas/external-tool-operation-binding.schema.json
      examples/external-tool-operation-binding.ambient-notice.example.json
      examples/external-tool-operation-binding.targeted-lifecycle.example.json
      scripts/check_external_tool_operation_binding.py
    operational-observability-contract/
    human-decision-loop-contract/
    engineering-optimization-contract/
    engineering-gate-contract/
    engineering-calibration-readiness-contract/
    successor-activation-contract/
    engineering-ubiquitous-language-vocabulary.json
  lifecycle/
    loop-lifecycle.md
  registry/
    loop-artifact-index.md
  hooks/
    README.md
    loop-start.md
    context-selection.md
    knowledge-discovery.md
    knowledge-context-assessment.md
    knowledge-change-publication.md
    package-review.md
    plan-readiness-review.md
    model-cost-selection.md
    active-work-change-impact-review.md
    work-objective-change-propagation.md
    operational-observability-review.md
    github-work-item-reconciliation.md
    worktree-settlement.md
    session-checkpoint.md
    session-execution-supervision.md
    session-handoff.md
    session-resume-acceptance.md
    checkpoint-recovery.md
    lifecycle-ledger-reconciliation.md
    slice-delivery-checkpoint.md
    pre-route-workflow-resolution.md
    slice-execution.md
    validation.md
    lifecycle-transition.md
    skill-improvement.md
    composition-improvement-review.md
  scripts/
    README.md
    check_loop_architecture.py
    check_loop_package.py
    check_loop_links.py
    check_loop_registry.py
    check_loop_skills.py
    check_git_operation.py
    check_runtime_operation_convergence.py
    test_check_runtime_operation_convergence.py
    review_plan_readiness.py
    loop_fitness.py
    check_ai_execution_contract.cjs
    test_check_ai_execution_contract.cjs
  skill/
    loop-operation/
    loop-plan-generation/
    loop-skill-improvement/
    skill-extraction/
```

## Exhaustive Owner Lookup

Use this section only after the intent router identifies a deeper owner.

For ordinary loop operation:

After pre-route resolution and before a material decision or controlled
successor, select only the decision-support mechanisms that apply:

- [Human-In-The-Loop Decision Governance](./core/human-in-the-loop-governance.md)
  for a purpose-specific human review, approval, acceptance, acknowledgement,
  consent, selection, or exception at the last responsible point;
- [Engineering Optimization Governance](./core/engineering-optimization-governance.md)
  for non-compensatory multi-objective comparison, contextual pilot preference,
  robust sensitivity, experiments, and accepted-outcome observation; and
- [Engineering Gate Governance](./core/engineering-gate-governance.md) for
  definitions and exact workflow/effect bindings, acyclic gate sets, ordering,
  priority, HITL holds, authority, activation, and postconditions; and
- [Engineering Calibration And Independent Review Governance](./core/engineering-calibration-and-review-governance.md)
- [Completion And Successor Governance](./core/completion-and-successor-governance.md)
  when deterministic mechanism evidence must be separated from representative
  evidence, representative collection needs exact-plan authorization and data
  settlement, an exact source candidate must be frozen for a non-writer review,
  or source, runtime, hard-promotion, delivery, and successor dispositions could
  be conflated.
- [Successor Activation Contract](./package/successor-activation-contract/README.md)
  after requested-scope completion, so generic continuation remains an audit,
  explicit outcomes select only one bounded lane, persona remains a projection,
  and collection, review, freeze, Git, runtime, provider, and hard-gate effects
  retain distinct owners and authorizations.

These are report-only common mechanisms. They preserve the authority of
specialized phase, instruction/effect, source-control, assurance, acceptance,
and provider contracts.

1. [Loop Governance](./core/loop-governance.md)
2. [Loop Execution Guardrails](./core/loop-execution-guardrails.md)
3. [Loop Composition Guide](./core/loop-composition-guide.md)
4. [Plan Execution Efficiency Governance](./core/plan-execution-efficiency-governance.md)
   before a roadmap or plan becomes an executable slice, especially when
   context, validation, evidence, orchestration, or tool cost is material.
5. [Pre-Route Workflow Resolution](./core/pre-route-workflow-resolution.md)
   when a loop plan needs agent architecture, parallel review, root-cause
   discovery, or improvement metrics before execution.
6. [Agent Composition Governance](./core/agent-composition-governance.md) when
   a loop needs reusable role profiles, skill binding, or role promotion rules.
   Use
   [Workflow, Loop, And Agent Responsibility Governance](./core/workflow-loop-agent-responsibility-governance.md)
   when control flow, lifecycle, reusable responsibility, runtime assignment,
   validation, acceptance, integration, or settlement could be conflated.
7. [Agent Configuration Governance](./core/agent-configuration-governance.md)
   when framework defaults, project profiles, loop-local agents and user
   runtime selection must resolve into one authority-bounded composition.
   Apply [Agent Knowledge-role Governance](./core/agent-knowledge-role-governance.md)
   when a bound agent consumes a Knowledge Projection, receives persona or
   task-aware instructions, or is synthesized for an uncovered responsibility.
8. [AI Execution Governance](./core/ai-execution-governance.md) when a request
   needs a high-level participation mode, capability decisions, and an evidence
   tier without confusing them with coordinator authority or execution surface.
   Continue with
   [AI Execution Mode Operation Governance](./core/ai-execution-mode-operation-governance.md)
   when the selected mode needs an operational context, plan policy, command
   capability families, architecture bindings, reassessment, or recovery.
   Use the
   [AI Execution Routing Policy Catalog](./package/ai-execution-routing-policy-catalog.json)
   to normalize broad-work dimensions, compare mode and architecture
   candidates, preserve blockers, and select non-authoritative indicators.
9. [Execution Provenance Governance](./core/execution-provenance-governance.md)
   when a selected architecture pattern must be proven through execution surface,
   worker or subagent provenance, pattern-specific execution matrices, and
   materialized artifacts.
10. [Model Cost Routing Governance](./core/model-cost-routing-governance.md)
    when model-backed work needs independent quality, reasoning, service-class,
    pricing, cost-envelope, usage, escalation, and HITL decisions.
11. [Runtime Work Session Governance](./core/runtime-work-session-governance.md)
    when execution needs multiple resumable sessions, parallel agent assignment,
    ownership isolation, durable observations, recovery, or pause and stop
    decisions under `.collab/memory`.
12. [Runtime Artifact Governance](./core/runtime-artifact-governance.md) when
    validated task-specific loop/agent blueprints and sanitized outputs must be
    materialized under `.collab/artifacts` without becoming mutable state or
    reusable source.
13. [Worktree Lifecycle Governance](./core/worktree-lifecycle-governance.md)
    when the loop must decide whether work may continue in the current checkout,
    move to a child, recover an interrupted chat, or retire a worktree.
14. [Worktree Lifecycle And Recovery Contract](./package/worktree-lifecycle-recovery-contract.md)
    when worktree snapshots, writer eligibility, interruption dispositions,
    improvement fingerprints, or retirement evidence must be machine-readable.
15. [Slice Delivery And Observability Governance](./core/slice-delivery-observability-governance.md)
    when any selected or inferred agent architecture must turn accepted outputs
    into commits, slice summaries, checkpoints, and final metrics without losing
    pattern-local evidence or authority.
16. [Operational Observability And Improvement Governance](./core/operational-observability-governance.md)
    when Run, Task, worker, worktree, validation, delivery, cost, and recovery
    facts must become comparable metrics and bounded improvement signals.
17. [Source Control Governance](./core/source-control-governance.md) when the
    loop will edit files, create commits, push a branch, or open a pull request.
18. [Semantic Contribution Integration Governance](./core/semantic-contribution-integration-governance.md)
    when commits, worktrees, or patches must be compared by accepted intent and
    invariants rather than clean application or patch identity alone.
19. [GitHub Work Item Governance](./core/github-work-item-governance.md) when
    durable issues must coordinate multi-phase scope, dependencies, Orca
    execution, immutable contributions, HITL decisions, and final delivery.
20. [Knowledge Governance](./core/knowledge-governance.md) when a loop must
    discover, retrieve, compose, add, update, supersede, or archive durable
    knowledge across sessions, worktrees, and provider-specific stores.
21. [Distributed Work Coordination Governance](./core/distributed-work-coordination-governance.md)
    when prioritized work items become parallel isolated assignments or a
    material objective revision must reach affected lanes through A2A.
22. [Engineering Ubiquitous Language Governance](./core/ubiquitous-language-governance.md)
    when common loop, runtime, provider, worktree, agent, task, and evidence
    terms must be defined or mapped consistently.
23. [Tool Integration Governance](./core/tool-integration-governance.md) when an
    external tool adapter or necessary procedural extension must be selected,
    or tool use, provider-owned instructions, operation effects and event
    recipients must be separated without coupling common policy to a provider.
24. [Agent And Loop Extraction Governance](./core/agent-loop-extraction-governance.md)
    when repeated Run and worktree evidence may justify a reusable profile,
    loop, or skill.
25. [Shared Document Publication Governance](./core/shared-document-publication-governance.md)
    when agents draft privately and a single integration owner must publish an
    accepted revision into a shared source-controlled document.
26. [Branch Operation Governance](./core/branch-operation-governance.md) when
    the loop needs a branch naming strategy, pull request readiness rules,
    published-branch update policy, or post-merge delivery evidence.
27. [Work History, Checkpoint, And Recovery Contract](./package/work-history-checkpoint-recovery-contract.md)
    when execution needs a detailed causal timeline, recovery anchors,
    rollback planning, checkpoint forks, or resumable recovery.
28. [Session Handoff And Resume Contract](./package/session-handoff-resume-contract.md)
    when the current session must seal and offer a Resume Capsule that a
    distinct new session explicitly accepts before ownership transfer and
    retry-safe resume.
29. [Lifecycle Ledger Reconciliation Contract](./package/lifecycle-ledger-reconciliation-contract.md)
    when an external task or worker reports completion but the canonical
    lifecycle ledger lacks delivery, ownership, release, or projection facts.
30. [Session Execution Supervision Hook](./hooks/session-execution-supervision.md)
    when long-running or multi-agent execution must distinguish meaningful
    progress, declared waits, settlement, stalls, and orphaned state.

For creating or reviewing a context-specific loop package:

1. [Loop Package Standard](./package/loop-package-standard.md)
2. [Loop Context Contract](./package/loop-context-contract.md)
3. [Loop Fitness Checks](./package/loop-fitness-checks.md)
4. [Loop Phase Workflow Candidate](./package/loop-phase-workflow-candidate.md)
   when package phases need report-only workflow architecture evidence.
5. [Agent Role Profile Contract](./package/agent-role-profile-contract.md)
   when a context package stores reusable role profiles in `agents/`.
6. [Agent Composition Binding Contract](./package/agent-composition-binding-contract.md)
   when a loop resolves framework, project, local and user configuration into
   provider-neutral responsibility and authority bindings.
   Use the
   [Agent Review Architecture Contract](./package/agent-review-architecture-contract/README.md)
   when a loop must select the smallest viable deterministic, single-reviewer,
   multi-lens, evaluator-optimizer, quorum, or qualified-assurance structure
   while keeping recommendation, acceptance, integration and settlement
   separate. Use its `review-investigation-resolution/v1` companion when a
   reviewer must turn an actionable finding into reproducible evidence, causal
   analysis, solution alternatives, an owner-bound recommendation, acceptance
   tests, and a distinct revalidation handoff without becoming the writer or
   approval authority.
   Use the
   [Six-Mode Offline Evaluation Contract](./package/six-mode-offline-evaluation-contract/README.md)
   when accepted routing and review contracts need sanitized deterministic
   corpus coverage, a runtime-path fence, and explicitly non-runtime metrics.
   Use the
   [Dynamic Agent Composition Contract](./package/dynamic-agent-composition-contract/README.md)
   when registered profiles do not cover one bounded responsibility and the
   loop must produce a validated ephemeral blueprint.
   Use the
   [Dynamic Loop Composition Contract](./package/dynamic-loop-composition-contract/README.md)
   when registered loops or their bounded composition do not cover one finite
   workflow topology. Materialize sanitized dynamic blueprints and execution
   evidence through the
   [Runtime Artifact Bundle Contract](./package/runtime-artifact-bundle-contract/README.md),
   while keeping mutable assignments and claims under `.collab/memory`.
   Use the
   [Work Execution Binding Contract](./package/work-execution-binding-contract/README.md)
   to trace a sanitized origin instruction/session through minimal
   orchestration to a worktree-local loop, delivery owner, PR topology, and
   terminal-only callback policy.
7. [Source-Managed Agent Capability Package Contract](./package/agent-capability-package/README.md)
   when reusable project profiles need runtime-loadable instructions, skills,
   MCP adapter refs, or initialization assets without storing personal state.
8. [AI Execution Envelope Contract](./package/ai-execution-envelope-contract.md)
   and its mode, operation, capability, and evidence catalogs when a loop
   declares which execution-policy candidates and report-only operation
   profiles it can support.
9. [Context Documentation Governance](./package/context-documentation-governance.md)
   when a loop updates agent context files, architecture docs, module READMEs,
   or documentation fitness.
10. [Knowledge Context Contract](./package/knowledge-context-contract/README.md)
    when a context needs a provider-neutral query, catalog snapshot, bounded
    selected knowledge packet, or optimistic knowledge change set.
11. [Knowledge Store Projection Contract](./package/knowledge-store-projection-contract/README.md)
    when canonical source catalogs must be separated from disposable corpus
    projections and synchronization observations.
12. [Knowledge Context Assessment Contract](./package/knowledge-context-assessment-contract/README.md)
    when an exact Projection and Execution Context must be assessed against a
    declared need without leaking provider mechanism into domain language.
13. [Knowledge Offline Gate Evaluation Contract](./package/knowledge-offline-gate-evaluation-contract/README.md)
    when retrieval and semantic-gate rules need deterministic, synthetic,
    non-runtime regression evidence.
14. [Agent Knowledge Consumption Contract](./package/agent-knowledge-consumption-contract/README.md)
    when availability, discovery, retrieval, selection, delivery, application,
    and separate acceptance must be evidenced as distinct consumer states.
15. [Model Execution Cost Policy Contract](./package/model-execution-cost-policy-contract.md)
    and its provider-neutral and OpenAI GPT-5.6 catalogs when a model-backed
    phase needs versioned selection, pricing, usage, and outcome fields.
16. [Runtime Operation Convergence Contract](./package/runtime-operation-convergence-contract.md)
    when worktree, Run, session, worker, gate, projection, and activation views
    must agree before completion. Use v2 when transport acceptance, worker-side
    Task acknowledgement, `worker_done`, Dispatch closure, terminal state, and
    release/disposition must be proven independently.
17. [Work History, Checkpoint, And Recovery Contract](./package/work-history-checkpoint-recovery-contract.md)
    and its report-only catalog when a package declares resumable execution or
    source recovery behavior.
18. [Session Handoff And Resume Contract](./package/session-handoff-resume-contract.md)
    when a package transfers unfinished work and ownership to a distinct new
    session rather than restoring the same session in place.
19. [Reasoning Evidence Retention Contract](./package/reasoning-evidence-retention-contract.md)
    when a package needs provider-honest availability metadata, content-free
    projections, typed no-echo failures, or a separately authorized encrypted
    sensitive-content boundary. Its policy refs do not activate capture,
    persistence, decryption, or production use.
20. [Worktree Lifecycle And Recovery Contract](./package/worktree-lifecycle-recovery-contract.md)
    when a package can reuse a current checkout, create children, recover
    interrupted work, or retire managed worktrees.
21. [GitHub Issue Work Item Contract](./package/github-work-item-contract/README.md)
    when a context needs a provider-neutral issue graph snapshot, dependency
    validation, state reconciliation, or bounded issue template.
22. [Harness Phase Contract](./package/harness-phase-contract/README.md) when a
    multi-agent run needs independent phase plans, exact phase/revision
    observation, retry-fingerprint suppression, HITL routing, worker
    settlement, and digest-bound report-only transition evidence.
23. [Harness PreHook/PostHook Contract](./package/harness-engineering/references/harness-pre-post-hook-contract.md)
    when a repeatable protocol must be bound before or after a named lifecycle
    boundary with explicit timing, ordering, failure, side-effect, authority,
    idempotency, and receipt semantics.
24. [Semantic Contribution Reconciliation Contract](./package/semantic-contribution-reconciliation/README.md)
    when an integration must retain source intent, invariant-to-target mappings,
    conflict decisions, and validation evidence in a machine-checkable packet.
25. [Work Objective Change Contract](./package/work-objective-change-contract/README.md)
    when an accepted revision must be delivered, acknowledged, and converged
    across affected assignments before dependent fan-in or result reconciliation.
26. [Tool Adapter And Procedural Extension Contract](./package/tool-adapter-contract/README.md)
    when composition needs a provider adapter manifest, typed fallback, or a
    narrowly justified procedural escape from a declarative model, and when an
    ambient notice or exact-recipient instruction/lifecycle effect needs a
    portable `external-tool-operation-binding/v1`.
27. [Operational Observability Contract](./package/operational-observability-contract/README.md)
    when engineering and runtime facts must become catalog-aligned metric
    observations with explicit populations, data quality, privacy, and no
    authority effect.
28. [Instruction Execution Admission Contract](./package/instruction-execution-admission-contract/README.md)
    when an instruction must be cross-checked against its exact mode catalog,
    intake decision, Task Root/worktree/Git observation, phase state, authority,
    completion, retained-resource scope, and settlement evidence without
    creating runtime authority. Version 2 composes the exact orchestration
    capability probe and runtime-convergence report; it does not duplicate or
    mutate their lifecycle facts.
29. [AI Execution Mode Transition Contract](./package/ai-execution-mode-transition-contract/README.md)
    when a selected operating shape changes and the current revision,
    canonical primary-ladder path or session branch, guards, effect boundary,
    and observed state must remain distinct without deployment semantics.

For managing loop packages over time:

1. [Loop Lifecycle](./lifecycle/loop-lifecycle.md)
2. [Loop Artifact Index](./registry/loop-artifact-index.md)

For reusable execution behavior, use the skills in [skill/](./skill/).
These are repository-local skills. Agent bootstrap or project context must route
to their `SKILL.md` paths when they are not installed in the runtime's global
skill catalog. `check_loop_skills.py` proves local shape and references only; it
does not prove runtime installation or discovery.

For repeatable loop checkpoints and report-only validation:

1. [Hooks](./hooks/README.md)
2. [Scripts](./scripts/README.md)

## Role Separation

- `core/` defines common loop mechanics and guardrails.
- `package/` defines the standard for context-specific loop packages.
- `lifecycle/` defines how loop packages are created, improved, hardened, merged, or retired.
- `registry/` lists registered loop packages and common architecture documents.
- `hooks/` defines when loop checks are applied during operation.
- `scripts/` provides deterministic report-only checks for loop artifacts.
- `skill/` contains reusable execution skills used by loops.
- `evidence/` contains candidate plans and review evidence that are never
  default context or normative owners.

## Context Package Rule

Context-specific loop packages should depend on this architecture for common mechanics.
They should keep their own domain, refactor, test, or execution-specific guardrails inside their package.

Common loop architecture should not hard-code one package's file names, package manager commands, module names, or current task status.

## Guaranteed Local References

Guaranteed local references are the owner contracts explicitly reached through
the selected intent and their declared local dependencies. The exhaustive
inventory proves path discoverability only; it does not place every listed file
into default context. Context packages may cite owner documents when they need
shared mechanics for governance, guardrails, composition, lifecycle, package
shape, hooks, scripts, skills, or registry entries.

Guaranteed references describe reusable rules. They do not prove that a specific
plan, phase, role, or validation command ran.

## Discovered Evidence

Each loop run must discover task-specific evidence from the active request and
current repository state.

Examples include:

- plan documents and run records;
- source files, tests, package manifests, and configuration files;
- role finding packets and pattern-specific result reports;
- command outputs and validation limitations;
- branch or pull request status.

Discovered evidence should stay in the active plan, context package, generated
evidence directory, or run record. Do not promote one run's status into common
loop architecture unless lifecycle hardening turns it into reusable guidance.

## Hooks And Scripts

Hooks are loop checkpoints, not Git hooks or runtime plugins.
They define when a worker should select context, review a package, resolve
pre-route workflow architecture, execute a slice, validate evidence, transition
lifecycle state, or improve a skill.

Scripts are deterministic checks used by those hooks.
They should start as report-only and become hard gates only through lifecycle hardening.

Scripts should not decide architecture direction.
They make repeated structural checks visible so the worker can choose the next safe slice.

Use the report-only plan readiness analyzer before expensive execution when a
plan may contain an unbounded roadmap, repeated full-context reads, late
baseline discovery, broad validation reruns, or unproven tool capabilities.
The analyzer supplies signals; the coordinator owns the readiness decision.

## Agent Workflow Architecture

When a plan asks for agent architecture, parallel execution, token or speed
improvement, or root-cause analysis, resolve workflow architecture before the
execution plan is treated as stable.

Use [Pre-Route Workflow Resolution](./core/pre-route-workflow-resolution.md) to
extract phase candidates from evidence, select architecture patterns, bind
roles, communication policies, hooks, skills, tools, validation, and improvement
metrics, then keep the result report-only until lifecycle hardening promotes it.

Use [AI Execution Governance](./core/ai-execution-governance.md) before binding
tools or agents. Keep work purpose, AI execution mode, coordinator mode,
architecture pattern, execution surface, capability decision, and evidence
policy as independent axes. A mode may request capabilities and evidence; it
never grants authority. The catalogs remain report-only until a follow-up
runtime slice proves versioned document/runtime parity.

Use [Model Cost Routing Governance](./core/model-cost-routing-governance.md)
after execution-policy and role resolution but before model-backed dispatch.
Select quality, reasoning, and service class from workload facts and role
bounds; record the provider price snapshot and cost envelope separately. Apply
the [Model Cost Selection Hook](./hooks/model-cost-selection.md) inside the
accepted slice rather than creating another readiness document.

Use [Agent Composition Governance](./core/agent-composition-governance.md) and
[Agent Role Profile Contract](./package/agent-role-profile-contract.md) when a
context package needs stable `agents/*.yaml` role profiles. Role profiles should
describe responsibilities and output contracts; they should not bind concrete
runtime workers or duplicate skills under role names.

Use the [Source-Managed Agent Capability Package Contract](./package/agent-capability-package/README.md)
when those profiles also need loadable instructions, skill manifests, MCP
adapter refs, or initialization scripts. Keep mutable user and team selections
under `.collab/memory/configuration/`; never regenerate reusable profiles into
`.collab.artifact/agents`.

Use [Execution Provenance Governance](./core/execution-provenance-governance.md)
when a selected pattern must be operated through `orca_orchestration`,
`codex_subagent`, or `local_coordinator_only` execution surfaces. The execution
surface does not replace role artifacts; worker output must be materialized into
the required evidence and reconciled through the selected pattern's result
boundary before completion is claimed. Only `fan_out_fan_in` uses fan-in as
that boundary.

Use [Runtime Work Session Governance](./core/runtime-work-session-governance.md)
when a workspace must operate several work sessions or several agents safely.
It binds accepted slices to opaque session ids, assignment-scoped outputs,
workspace-wide ownership claims, durable facts and projections, explicit
handoff transfer, review backpressure, and recovery decisions. Apply the
[Session Checkpoint Hook](./hooks/session-checkpoint.md) before dispatch and at
handoff, pattern-specific aggregation, validation, pause, recovery, and close
boundaries.

Use [Runtime Artifact Governance](./core/runtime-artifact-governance.md) after
reuse/gap resolution and throughout closure. It keeps reusable source, dynamic
blueprints, mutable assignments, and generated evidence distinct, and requires
the [Composition Improvement Review Hook](./hooks/composition-improvement-review.md)
after validation and settlement.

Use [Worktree Lifecycle Governance](./core/worktree-lifecycle-governance.md)
and [Worktree Settlement](./hooks/worktree-settlement.md) before selecting the
current checkout for a writer, starting a child, recovering an interrupted
chat, or retiring a worktree. Keep Orca lineage, Git ancestry, contribution
state, and canonical session state separate. Feed recurring operational gaps
back as closed fingerprints and report-only fixtures.

After dispatch, apply the
[Session Execution Supervision Hook](./hooks/session-execution-supervision.md)
at rolling waits and worker completion boundaries. Track meaningful progress
separately from liveness, prefer event-driven waits over polling loops, and
reuse, retain, or release every completed worker before waiting again. Turn
duration, terminal presence, and spinner output do not determine task state.

When work moves to a new chat or runtime session, apply the
[Session Handoff Hook](./hooks/session-handoff.md) in the source and the
[Session Resume Acceptance Hook](./hooks/session-resume-acceptance.md) in the
target. Sending a capsule does not release ownership, and accepting it does not
resume dispatch until freshness, lifecycle, claims, and retry lineage settle.

When external execution and the canonical lifecycle ledger disagree, apply the
[Lifecycle Ledger Reconciliation Hook](./hooks/lifecycle-ledger-reconciliation.md).
Fence successors, require one closed human recovery action, append only
truthful current facts, rebuild projections from the ledger, and obtain fresh
readiness before resuming.

Use [Slice Delivery And Observability Governance](./core/slice-delivery-observability-governance.md)
after architecture selection. It normalizes common, nested, context-specific,
and newly inferred architectures through delivery adapters so pipeline,
fan-out/fan-in, expert-pool, generator-validator, supervisor, hierarchy, quorum,
review-only, and monitoring contributions reach Git and session reporting with
the correct aggregation and authority.

Use [Shared Document Publication Governance](./core/shared-document-publication-governance.md)
when an agent-owned draft must update a shared tracked document. Authors remain
inside assignment-private workspaces; a named publication owner accepts the
handoff, acquires the exact target claim, copies into a target-directory
temporary sibling, verifies digests, and performs the same-filesystem rename.
This protocol never applies direct file edits to `.collab/memory` projections.

## Context Documentation

When a loop updates root or nested agent context, project-structure
explanations, module responsibility docs, or README coverage, use
[Context Documentation Governance](./package/context-documentation-governance.md).
Keep always-loaded context short, route durable structure explanation to
architecture docs, keep module responsibility near the owning module, and move
temporary status into plan documents or generated evidence.

## Source Control And Delivery

Loop work that changes files should use the source-control governance before
editing and during delivery. Start from the latest remote base when possible,
prefer a dedicated worktree for parallel branches, keep unrelated dirty changes
out of the slice, validate before delivery, and finish reviewable work with
meaningful commits, a push, and a pull request.

Before file edits, use Worktree Settlement to decide `allow_current_writer`,
`require_isolated_child`, or `require_owner_resolution`. A child is the normal
route for a known second writer or unrelated dirty checkout; it is not a way to
bypass an unknown owner, stale checkpoint, or lifecycle divergence.

Use [Branch Operation Governance](./core/branch-operation-governance.md) to bind
that source-control safety to repository branch names, pull request rules,
Woodpecker status expectations, and post-merge smoke or deployment evidence.

When several commits or worktrees converge, apply
[Semantic Contribution Integration Governance](./core/semantic-contribution-integration-governance.md)
and its [reconciliation hook](./hooks/semantic-contribution-reconciliation.md).
Patch equivalence and conflict-free application are discovery evidence, not
proof of completion. Record how every accepted invariant reached current code,
tests, a replacement, an authorized rejection, or an owned follow-up before
promoting the pull request from draft.
