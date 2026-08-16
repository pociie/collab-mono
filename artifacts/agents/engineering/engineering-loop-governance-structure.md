# Engineering Loop Governance Structure

## Purpose

This document explains how engineering guidance is managed inside:

```text
artifacts/agents/engineering/
```

The package owns loop-aware engineering roles and skills for source-backed
implementation decisions, migration compatibility, and multi-axis quality
review across refactor, project-structure, and general engineering loops. Its
current rules are expressed only through local package files under
`artifacts/agents/engineering/`.

## Artifact Layout

```text
artifacts/agents/engineering/
  engineering-loop-governance-structure.md
  agents/
    bounded-integration-owner.yaml
    bounded-source-implementer.yaml
    source-evidence-reviewer.yaml
    migration-compatibility-reviewer.yaml
    quality-reviewer.yaml
  skill/
    source-driven-development/
    deprecation-and-migration/
    code-review-and-quality/
  references/
    legacy-code-skill-migration.md
    architecture-characteristics.md
    architecture-decision-guidelines.md
    component-design-guidelines.md
```

## Context Boundary

Use this package when a loop needs engineering support for:

- version-aware source evidence;
- official documentation checks;
- deprecation and migration safety;
- compatibility wrappers, public exports, and consumer migration;
- code review across correctness, readability, architecture, security, and
  performance;
- quality reporting before a change is accepted.

This package does not own domain modeling, project-structure target layout,
design-editor runtime evidence, CI/CD policy, security hardening policy, or
performance optimization policy. Those belong in their context packages until
their guidance proves common across unrelated loops.

## Composition Binding

Engineering profiles provide reusable evidence and output contracts. They gain
no execution or commit authority until a consuming loop binds them through
`agentComposition`, the common
[binding contract](../../loop-architecture/package/agent-composition-binding-contract.md),
and the project [authority map](../agent-authority-map.json). Runtime assignment
claims may narrow that envelope but may not widen it. Reviewer labels do not
grant implementation, self-approval or integration authority.

## Role Separation

### Governance

Governance describes how the engineering loop is used.

It covers:

- evidence loading order;
- role profile selection;
- official-source and version evidence expectations;
- migration compatibility reporting;
- quality review reporting;
- migration record rules.

### Guardrails

Guardrails describe what the loop must not cross while operating.

They cover:

- unverified framework-specific decisions;
- public contract removal without migration evidence;
- duplicate reviewer roles;
- broad quality claims without changed-file evidence;
- code skill guidance copied verbatim without conversion.

## Governance

When this package is used:

1. Start from the active request, current source files, package manifests, and
   validation evidence.
2. Load common loop architecture only for the current decision.
3. Select a role profile from `agents/` only when the work needs its output
   contract.
4. Load the local skill that matches the role's work.
5. Treat former root code skill bundles as historical migration inputs only;
   current operation must use this package's local skills and role profiles.
6. Report the role used, source evidence inspected, skill loaded, and validation
   limitations.
7. Bind `bounded-source-implementer` only to an exact accepted claim bundle and
   a separate validator; bind `bounded-integration-owner` only after accepted
   validation and atomic claim transfer, with no content-edit authority.
8. Treat implementation, focused checks, independent validation, acceptance,
   integration, and settlement as different responsibilities and evidence. An
   engineering profile does not own the Workflow graph or Loop lifecycle.

## Guardrails

- Do not use framework-specific APIs from memory when current version evidence
  matters.
- Do not remove or rename public contracts without migration and consumer
  evidence.
- Do not approve broad source movement based only on a cleaner tree shape.
- Do not add a reviewer role without a distinct output contract.
- Do not turn advisory review findings into hard gates unless lifecycle
  hardening accepts them.
- Do not mix security, performance, CI/CD, and browser testing into this package
  unless their scope is explicitly bounded by a future slice.

## Guaranteed Local References

Local skills guaranteed by this package:

- [source-driven-development](./skill/source-driven-development/SKILL.md)
- [deprecation-and-migration](./skill/deprecation-and-migration/SKILL.md)
- [code-review-and-quality](./skill/code-review-and-quality/SKILL.md)

Package-level engineering references:

- [Architecture Characteristics](./references/architecture-characteristics.md)
- [Architecture Decision Guidelines](./references/architecture-decision-guidelines.md)
- [Component Design Guidelines](./references/component-design-guidelines.md)

Curated cross-loop knowledge:

- [Architecture Characteristics And Tradeoffs](../../knowledge/architecture/architecture-characteristics-and-tradeoffs.md)
- [Architecture Decision Records](../../knowledge/architecture/architecture-decision-records.md)
- [DDD Strategic Design And Domain Vision](../../knowledge/domain/ddd-strategic-design.md)
- [Evidence Cross-Validation Agent Pattern](../../knowledge/operations/evidence-cross-validation-agent-pattern.md)
- [Orca CLI Capability Profile](../../knowledge/tools/orca-cli-capability-profile.md)
- [Git Capability Profile](../../knowledge/tools/git-capability-profile.md)

Common loop architecture references:

- [Agent Composition Governance](../../loop-architecture/core/agent-composition-governance.md)
- [Agent Role Profile Contract](../../loop-architecture/package/agent-role-profile-contract.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/core/workflow-loop-agent-responsibility-governance.md)
- [Pre-Route Workflow Resolution](../../loop-architecture/core/pre-route-workflow-resolution.md)

## Discovered Source Evidence

Engineering loops should discover relevant repository evidence at runtime,
including:

- package manifests and dependency versions;
- source files and tests changed by the slice;
- package exports and public consumers;
- validation logs;
- migration notes;
- official documentation or standards references when current API behavior
  matters.

Resolve reusable theory and tool knowledge from the artifact knowledge index,
then verify current repository sources and installed versions. The curated page
does not replace changed-file evidence, owner documents, or live tool help.

## Migration Record

Former root code skill bundles were reviewed during package creation. Their
current engineering loop behavior is represented by:

- `skill/source-driven-development/` and
  `agents/source-evidence-reviewer.yaml`;
- `skill/deprecation-and-migration/` and
  `agents/migration-compatibility-reviewer.yaml`;
- `skill/code-review-and-quality/` and `agents/quality-reviewer.yaml`.
- reusable source-writing and no-content-edit integration are represented by
  `agents/bounded-source-implementer.yaml` and
  `agents/bounded-integration-owner.yaml`; live paths and claims remain in the
  consuming loop assignment.

Other former code skill bundles were not promoted into this package because
they require more specific owners such as CI/CD, security, performance,
browser/runtime validation, diagnostics, or source-control governance.

## Update Rules

Update this package when:

- a legacy code skill is converted into a loop skill;
- a role profile gains or loses a stable output contract;
- a repeated engineering rule should be promoted into common loop architecture;
- a deferred code skill receives a clear context package owner.
