# Agent Operation Governance Structure

## Purpose

This document explains how agent-operation guidance is managed inside:

```text
artifacts/agents/agent-operation/
```

The package owns loop-aware agent roles and skills for context curation,
architecture-domain qualification, Knowledge Projection binding, dynamic-agent
composition and validation, safe shared-document publication, plan slicing,
skill routing, issue execution orchestration, incremental execution, and
report-only loop-model inspection across loop packages. It also owns
reusable-artifact discovery, metadata-only workspace-memory evidence selection,
and non-compensatory reusable-capability assessment roles. Its current
rules are expressed only through local package files under
`artifacts/agents/agent-operation/`.

## Artifact Layout

```text
artifacts/agents/agent-operation/
  agent-operation-governance-structure.md
  agents/
    architecture-domain-qualification-curator.yaml
    context-curator.yaml
    external-tool-surface-curator.yaml
    knowledge-projection-curator.yaml
    dynamic-agent-composition-designer.yaml
    dynamic-loop-composition-designer.yaml
    dynamic-loop-composition-validator.yaml
    knowledge-role-validator.yaml
    document-integration-owner.yaml
    execution-bottleneck-inspector.yaml
    loop-operation-model-inspector.yaml
    plan-slicer.yaml
    reusable-artifact-discovery-curator.yaml
    reusable-capability-assessor.yaml
    skill-router.yaml
    workspace-memory-evidence-curator.yaml
    work-orchestration-coordinator.yaml
    worktree-loop-delivery-owner.yaml
  skill/
    context-engineering/
    external-tool-surface-management/
    planning-and-task-breakdown/
    incremental-implementation/
    loop-operation-modeling-cli/
    reusable-artifact-lifecycle-management/
    task-assignment/
```

## Context Boundary

Use this package when a loop needs to decide how an agent should prepare context,
break down work, select supporting skills, or execute a multi-step change
incrementally.

This package does not own domain-specific refactor rules, design-editor runtime
evidence, or one-off task plans. Those belong in their context packages or in
the active request.

## Composition Binding

Profiles in this package are reusable project capabilities, not live workers.
A consuming `artifacts/agent-loop/**/loop.yaml` must bind them through its
`agentComposition` section using the common
[binding contract](../../loop-architecture/package/agent-composition-binding-contract.md)
and the project [authority map](../agent-authority-map.json). The binding owns
the concrete responsibility class, authority envelope, parent, validator,
delegation policy and escalation triggers. Runtime identity, write claims and
provider selection belong only in `.collab/memory`.

## Role Separation

### Governance

Governance describes how the agent-operation loop is used.

It covers:

- evidence loading order;
- role profile selection;
- migration record rules;
- skill routing;
- reporting expectations.

### Guardrails

Guardrails describe what the loop must not cross while operating.

They cover:

- role inflation;
- hidden conversation dependencies;
- legacy prompt content copied without conversion;
- report-only findings promoted too early;
- runtime evidence mixed into reusable packages.

## Governance

When this package is used:

1. Start from the active request and current repository state.
2. Load common loop architecture only for the decision being made.
3. Select a role profile from `agents/` only when a distinct output contract is
   needed.
4. Load the local skill that matches the role's work.
5. Treat former root agent skill bundles as historical migration inputs only;
   current operation must use this package's local skills and role profiles.
6. Report the role used, skill loaded, evidence inspected, and any role
   assignment left report-only.
7. Bind `document-integration-owner` only after a draft handoff is accepted and
   the loop can enforce the exact target claim, expected base digest,
   no-content-edit boundary, validation, and commit policy.
8. Bind `work-orchestration-coordinator` only for pre-route intake, reusable or
   dynamic composition, exact execution/delivery binding, and material-event
   routing. Its normal responsibility ends after the worktree owner accepts a
   valid `work-execution-binding/v1`; a deterministic event router, not a live
   AI coordinator, applies the callback policy.
9. Bind `execution-bottleneck-inspector` only after a stable repeated
   no-progress fingerprint or lifecycle-divergence checkpoint. It remains a
   read-only validator, one per Run, and returns one recommendation to the
   coordinator without controlling workers, Git, tasks, messages, or gates.
10. Bind `worktree-loop-delivery-owner` to one top-level Task Root when that
    agent owns implementation through Draft PR delivery. Delegated children
    emit contribution receipts only; they never push or operate external PRs.
    Post-completion routing is a deterministic policy projection and its named
    capability owners perform any effects.
11. Bind `knowledge-projection-curator` before instructions are assembled for a
    material knowledge-consuming agent. It produces a bounded binding report;
    it does not accept the Projection or grant authority.
12. Bind `dynamic-agent-composition-designer` only after registered-profile
    coverage is explicitly insufficient. Bind `knowledge-role-validator` to
    the exact immutable blueprint before dispatch. Author, validator, and
    acceptance owner remain distinct.
13. Bind `dynamic-loop-composition-designer` only after registered-loop and
    bounded-composition coverage is explicitly insufficient. Bind
    `dynamic-loop-composition-validator` to the exact immutable loop blueprint;
    neither role dispatches, accepts, completes, or promotes the workflow.
14. Load `task-assignment` only from an exact explicit `/task-assignment` or
    `$task-assignment` invocation. Use its deterministic admission contract;
    keep ordinary requests requester-owned and provider/runtime effects manual.
15. Keep the Workflow graph, Loop lifecycle, reusable Agent responsibility,
    concrete runtime assignment, validation, acceptance, integration and
    settlement as separate contracts. The agent-operation profile set must not
    become one permanent end-to-end super-role.
16. Audit every mapped profile against the core lifecycle and model/cost
    contract. Apply richer persona, knowledge, decision, dynamic-reuse or
    validation fields only as a complete responsibility-triggered bundle.
17. Bind `loop-operation-model-inspector` only after six-mode routing, exact
    target selection, and current tool-capability admission. It emits one
    portable report and cannot build in a read-only lane, mutate phase state,
    approve, accept, integrate, or settle its own result.
18. Bind `external-tool-surface-curator` only when agent engineering needs a
    distinct readiness report for an externally owned CLI, API, MCP,
    connected-app, or local tool surface. The role composes project policy,
    reusable profiles, current owner guides, installed observations and
    adapter refs; it does not execute an effect or infer authority from tool
    availability.
19. Bind `architecture-domain-qualification-curator` only to one exact,
    selected report-only qualification slice with frozen domain, rule, and edge
    populations. It may propose evidence-supported semantic bindings and
    per-target deferments, but it cannot approve, publish, integrate, activate
    runtime behavior, accept the candidate, or select a successor.

## Guardrails

- Do not add a role just because a legacy skill exists.
- Do not copy long prompt bodies into role profiles.
- Do not make current conversation history a guaranteed package dependency.
- Do not turn report-only role selection into a hard gate before lifecycle
  hardening.
- Do not mix runtime evidence or active run output into this package.
- Do not keep an inspector permanently active or dispatch one from elapsed
  duration, terminal output, heartbeat freshness, or a single wait timeout.
- Do not add a post-completion role when existing coordinator, validator and
  integration profiles already provide the distinct output contracts.
- Do not keep an AI Orchestrator live to poll progress, acknowledge ordinary
  lifecycle events, synthesize worker output, or perform Git/provider delivery.
- Do not publish provider session ids in a PR or tracked artifact; use opaque
  instruction/work/binding refs and keep callback resolution in `.collab/memory`.
- Do not synthesize a dynamic agent from a role label or persona alone, create a
  new authority mode, or promote an ephemeral blueprint automatically.
- Do not copy provider manuals, exact mutable locators or raw CLI/API/MCP
  output into common contracts, role profiles or portable readiness reports.
- Do not let an architecture-domain qualification profile infer a domain or
  owner from representation, directory, provider, tool, runtime, or generated
  projection identity, or collapse a population deferment into per-target
  qualification.

## Guaranteed Local References

Local skills guaranteed by this package:

- [context-engineering](./skill/context-engineering/SKILL.md)
- [external-tool-surface-management](./skill/external-tool-surface-management/SKILL.md)
- [planning-and-task-breakdown](./skill/planning-and-task-breakdown/SKILL.md)
- [incremental-implementation](./skill/incremental-implementation/SKILL.md)
- [task-assignment](./skill/task-assignment/SKILL.md)
- [loop-operation-modeling-cli](./skill/loop-operation-modeling-cli/SKILL.md)

Skill-local operational references:

- [Collaboration Communication Protocol](./skill/context-engineering/references/collaboration-communication-protocol.md)
- [External Tool Owner Surface Protocol](./skill/external-tool-surface-management/references/owner-surface-protocol.md)
- [Plan Writing Protocol](./skill/planning-and-task-breakdown/references/plan-writing-protocol.md)
- [Feature Implementation Workflow](./skill/incremental-implementation/references/feature-implementation-workflow.md)
- [Task Assignment Operation Protocol](./skill/task-assignment/references/operation-protocol.md)
- [Loop Operation Modeling CLI Capability Contract](./skill/loop-operation-modeling-cli/references/cli-capability-contract.md)
- [Loop Operation Modeling Report Interpretation](./skill/loop-operation-modeling-cli/references/report-interpretation.md)

Common loop architecture references:

- [Agent Composition Governance](../../loop-architecture/core/agent-composition-governance.md)
- [Agent Role Profile Contract](../../loop-architecture/package/agent-role-profile-contract.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/core/workflow-loop-agent-responsibility-governance.md)
- [Agent Knowledge-role Governance](../../loop-architecture/core/agent-knowledge-role-governance.md)
- [Dynamic Agent Composition Contract](../../loop-architecture/package/dynamic-agent-composition-contract/README.md)
- [Dynamic Loop Composition Contract](../../loop-architecture/package/dynamic-loop-composition-contract/README.md)
- [Knowledge-role Agent Instructions](./references/knowledge-role-agent-instructions.md)
- [Pre-Route Workflow Resolution](../../loop-architecture/core/pre-route-workflow-resolution.md)
- [Shared Document Publication Governance](../../loop-architecture/core/shared-document-publication-governance.md)
- [Post-Completion Reconciliation](../../agent-loop/operation/post-completion-reconciliation/post-completion-reconciliation-governance-structure.md)
- [Team Work Admission Contract](../../loop-architecture/package/team-work-admission-contract/README.md)
- [Tool Integration Governance](../../loop-architecture/core/tool-integration-governance.md)
- [Tool Adapter Contract](../../loop-architecture/package/tool-adapter-contract/README.md)
- [Prompt Engineering Contract](../../loop-architecture/package/prompt-engineering-contract/README.md)

## Discovered Source Evidence

Agent-operation loops should discover current task evidence at runtime,
including:

- the active user request and any selected plan document;
- current worktree status and changed files;
- package governance documents for the selected loop context;
- validation output and recent failure logs;
- runtime artifacts only when the active task explicitly names them.

## Migration Record

Former root agent skill bundles were reviewed during package creation. Their
current loop behavior is represented by:

- `skill/context-engineering/` and `agents/context-curator.yaml`;
- `skill/planning-and-task-breakdown/` and `agents/plan-slicer.yaml`;
- `skill/incremental-implementation/` and `agents/plan-slicer.yaml`.
- reusable-artifact lifecycle operation is represented by
  `skill/reusable-artifact-lifecycle-management/`,
  `agents/reusable-artifact-discovery-curator.yaml`,
  `agents/workspace-memory-evidence-curator.yaml`, and
  `agents/reusable-capability-assessor.yaml`; existing context, knowledge,
  Skill-routing, external-tool, dynamic-composition, and validation profiles
  remain referenced rather than copied.
- shared-document publication is represented by
  `agents/document-integration-owner.yaml` and the common publication
  governance; it introduces no private copy of the common skill.

Other former agent skill bundles were not promoted because they either overlap
with common agent-composition governance or lack a selected loop output
contract.

## Update Rules

Update this package when:

- a legacy agent skill is converted into a loop skill;
- a role profile gains a stable output contract;
- common role-selection guidance should be moved into loop architecture;
- validation shows a role is duplicated, too broad, or missing evidence.
