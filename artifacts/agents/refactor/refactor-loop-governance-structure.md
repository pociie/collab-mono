# Refactor Loop Governance Structure

## Purpose

This document explains how governance and guardrails are managed inside:

```text
artifacts/agents/refactor/
```

The goal is to support consistent refactor-loop quality without binding the artifacts to one narrow implementation task.

This document is the structural entry point for the refactor loop artifact.
It describes how this artifact package should be used, which local resources are guaranteed to exist, and how governance and guardrails support work quality.

## Artifact Layout

```text
artifacts/agents/refactor/
  refactor-loop-governance-structure.md
  skill/
    behavior-preserving-test-design/
    domain-collaboration-refactor/
    hexagonal-project-structure/
```

This artifact does not guarantee the presence of external planning documents.
If a loop run needs source plans, the worker should discover them from the active user request or current repository state instead of treating them as required artifact files.

## Composition Binding

This package currently supplies skills rather than local agent profiles. A
refactor loop may bind suitable reusable profiles from another registered
`artifacts/agents/` package or use framework-default responsibilities. Such
selection must be declared in the loop's `agentComposition` section under the
common [binding contract](../spec/agent-composition-binding-contract.md).
Do not copy a profile into this package merely to rename a generic worker.

## Role Separation

### Governance

Governance describes how the loop is operated.

It covers:

- evidence loading order;
- slice selection;
- document update rules;
- validation ladder;
- reporting format;
- skill feedback rules.

Governance should answer:

> How should the worker run this refactor loop?

### Guardrails

Guardrails describe what the loop must not cross while executing.

They cover:

- stop conditions;
- ownership boundaries;
- public contract preservation;
- layer dependency limits;
- model-change triggers;
- validation requirements.

Guardrails should answer:

> When should the worker stop, re-scope, or ask for a model change?

## Context-Specific But Task-Neutral

Artifacts in this directory may support a specific class of refactor loops.
However, their sections should remain task-neutral and describe how a refactor loop is operated.

Prefer:

- `Refactor Guardrails`
- `Refactor Governance`
- `Context Boundary`
- `Validation Guardrail`
- `Skill Feedback`
- `Reporting Format`

Avoid:

- task names as permanent section names;
- one file or one slice as a governance category;
- historical status as a rule;
- implementation steps promoted to general guardrails;
- mandatory links to planning documents that are not part of this artifact package.

## Refactor Loop Governance

Refactor governance describes how workers run this loop with consistent quality.

Use these governance rules when a refactor loop starts:

1. Start from current source evidence and the user's active request.
2. Load common loop standards from `artifacts/loop-architecture/` when loop operation or document-role questions appear.
3. Load the local skill that matches the work:
   - `skill/domain-collaboration-refactor/` for domain collaboration and aggregate modeling;
   - `skill/hexagonal-project-structure/` for structure and dependency direction;
   - `skill/behavior-preserving-test-design/` for tests and validation ladders.
4. Select one behavior-preserving slice.
5. Record which governance rule and guardrail were used in the report.

Governance should not encode a specific workstream's current slice.
The active slice belongs in the loop's current plan or in the user's current request context.

## Refactor Guardrails

Refactor guardrails describe when workers should stop, re-scope, or request a model change.

Common refactor guardrails in this artifact are:

- preserve externally visible behavior unless the user approves a model change;
- do not treat broad file movement as progress unless it protects a named boundary;
- do not expand application orchestration with reusable domain judgment;
- do not move concrete technology concerns into domain modeling;
- do not introduce new ownership boundaries without explaining the model change;
- do not mark a code slice complete without validation evidence or an explicit validation limitation.

These guardrails should be interpreted through the active workstream's source evidence.
This artifact does not hard-code one workstream's public contracts, package manager commands, or domain object names.

## Guaranteed Local References

When this refactor artifact is used, the following local references are guaranteed by this package:

- [domain-collaboration-refactor](./skill/domain-collaboration-refactor/SKILL.md)
- [hexagonal-project-structure](./skill/hexagonal-project-structure/SKILL.md)
- [behavior-preserving-test-design](./skill/behavior-preserving-test-design/SKILL.md)

Common governance and composition references are outside this directory but
part of the artifact set:

- [Loop Governance Management](../../agent-loop/management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)
- [Agent Composition Governance](../spec/agent-composition-governance.md)

Agent-operation support is available when a refactor loop needs context curation, slice planning, or skill routing:

- [Agent Operation Governance Structure](../agent-operation/agent-operation-governance-structure.md)

Engineering support is available when a refactor loop needs source-backed decisions, migration compatibility review, or multi-axis quality review:

- [Engineering Loop Governance Structure](../engineering/engineering-loop-governance-structure.md)

Do not list plan documents here unless they are moved into this artifact package or generated as guaranteed outputs of this loop.

## Discovered Source Evidence

Discovered source evidence is not guaranteed by this package.
Workers should discover it from the active request and current repository state when the loop runs.

Examples include:

- user-provided plan paths;
- current source files;
- current tests;
- current worktree state;
- validation output;
- active task context.

Discovered evidence may guide a slice, but it should not become a required package reference unless it is moved into this artifact package or generated by the loop.

## Relationship To Common Governance And Workflow

Cross-Loop governance and its assurance order live in:

- [Loop Governance Management](../../agent-loop/management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)

The management Loop stays free of workstream-specific architecture rules. The
Workflow owns only the inter-Loop order and does not become a rule owner.

This directory may specialize the common rules for refactor-loop workstreams.
If a rule applies to multiple unrelated Loops, bind its source owner through
the governance management Loop instead of copying it here.

## Relationship To Skills

Skills in `skill/` provide reusable execution behavior.

- `domain-collaboration-refactor` guides domain modeling and collaboration refactors.
- `hexagonal-project-structure` guides project structure and dependency direction checks.
- `behavior-preserving-test-design` guides tests that protect behavior during refactors.

Refactor loops may use `artifacts/agents/agent-operation/` to select context-curation, planning, or skill-routing roles. Those roles support loop operation; they do not replace refactor-specific skills or own refactor domain boundaries.

Refactor loops may use `artifacts/agents/engineering/` for source evidence, migration compatibility, and quality review. Engineering support does not replace refactor-specific domain, structure, or behavior-preserving test skills.

Governance documents should point workers to the right skill.
Skills should not store current slice status or one-off refactor history.

## Update Rules

Update this structure document when:

- artifact roles change;
- the directory layout changes;
- governance and guardrail responsibilities become unclear;
- a refactor-loop guardrail becomes stable across this artifact package;
- a validation or reporting rule should protect future refactor slices.

Update a local skill when:

- repeated refactor-loop evidence shows a missing procedure;
- a validation step is repeatedly skipped;
- a deterministic check is repeatedly rewritten;
- guidance belongs to reusable execution behavior rather than artifact structure.

Do not add another governance document unless it has a distinct role that this structure does not cover.
