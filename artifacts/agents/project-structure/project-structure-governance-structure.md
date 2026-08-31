# Project Structure Governance Structure

## Purpose

This document explains how governance and guardrails are managed inside:

```text
artifacts/agents/project-structure/
```

The goal is to support repeatable project-structure reorganization work across
the monorepo without binding the artifact package to one temporary file move or
one current branch.

This document is the structural entry point for the project-structure loop
artifact. It describes the package boundary, guaranteed local references,
source evidence that must be discovered at runtime, and the guardrails that keep
structure work reviewable.

## Artifact Layout

```text
artifacts/agents/project-structure/
  project-structure-governance-structure.md
  agents/
    <role-name>.yaml
  skill/
    project-structure-reorg/
      SKILL.md
```

This package does not guarantee the presence of external planning documents.
When a loop run needs current plans, inventory notes, source files, or
validation output, the worker should discover them from the active request and
current repository state.

## Composition Binding

Project-structure profiles are project-level role candidates. A selected loop
must resolve them through its `agentComposition` declaration, the common
[binding contract](../spec/agent-composition-binding-contract.md),
and the project [authority map](../agent-authority-map.json). The loop binding,
not a profile name, determines bounded ownership, validator independence,
delegation and integration. `.collab/memory` then records the concrete worker
and non-overlapping claims.

All project-structure profiles declare the common lifecycle and model/cost
contract. Their profile metadata does not activate a reviewer, accept its
finding, or turn the project-structure package into the owning Workflow or
Loop.

## Context Boundary

This loop supports monorepo project-structure work involving:

- package and workspace boundaries;
- import and public export boundaries;
- app, domain, shared, tool, artifact, and config placement;
- TypeScript project references and path aliases;
- Turborepo task boundaries;
- behavior-preserving compatibility during moves;
- validation evidence for file moves, package boundary changes, and runtime
  entrypoint changes.

When a project-structure loop selects a fan-out/fan-in architecture, the loop
must produce run artifacts for the selected roles. A role table in a plan is not
execution evidence by itself.

The loop does not own product behavior design, domain model redesign, CI/CD
policy changes, or visual design work except when those concerns are directly
needed as source evidence for a project-structure slice.

## Role Separation

### Governance

Governance describes how the loop is operated.

It covers:

- evidence loading order;
- branch operation contract selection;
- inventory and target-layout document roles;
- slice selection;
- validation ladder;
- reporting format;
- skill feedback rules.

Governance should answer:

> How should the worker run this project-structure loop?

### Guardrails

Guardrails describe what the loop must not cross while executing.

They cover:

- stop conditions;
- package and public contract preservation;
- file-move scope limits;
- import and runtime entrypoint compatibility;
- model-change triggers;
- validation requirements.

Guardrails should answer:

> When should the worker stop, re-scope, or ask for a model change?

## Project Structure Governance

Use these governance rules when a project-structure loop starts:

1. Start from the latest user request and current Git state.
2. Load common loop standards from `artifacts/loop-architecture/`.
3. Load the local project-structure skill at
   `skill/project-structure-reorg/SKILL.md`.
4. Discover current source evidence before proposing file movement:
   - root `package.json` workspaces;
   - root and package `tsconfig.json` project references;
   - Turborepo task boundaries;
   - package names and public exports;
   - import graph signals;
   - current top-level source directories;
   - tests, fitness scripts, and runtime entrypoints affected by the slice.
5. Record inventory and target-layout decisions in `resources/plan/` or the
   active request context, not in this artifact package.
6. Select one bounded structural slice.
7. Preserve public package names and runtime entrypoints unless the user
   approves a model change.
8. Record changed boundaries, compatibility status, validation evidence,
   residual risk, and next slice.

For role-based execution, also record:

- the shared inventory or evidence packet every reviewer used;
- one finding packet per selected reviewer role;
- a fan-in report that classifies accepted, rejected, deferred, and unresolved
  findings;
- validation evidence that maps back to the fan-in report.

Governance should not encode the current reorganization status. Active status
belongs in a plan document or the current request context.

## Project Structure Guardrails

Common guardrails in this artifact are:

- do not move the whole repository tree in one branch;
- do not change public package names as part of an incidental file move;
- do not treat a cleaner directory tree as sufficient evidence of better
  architecture;
- do not remove compatibility exports until consumers are identified and
  migrated;
- do not change import aliases, build outputs, or runtime entrypoints without
  running focused validation or recording a validation limitation;
- do not mix product behavior changes with structural relocation unless the
  behavior change is explicitly approved as the selected slice;
- do not move generated folders such as `dist/`, coverage, `.turbo/`, or
  `node_modules/` as source architecture;
- stop for a model-change note when a move requires a new ownership boundary,
  package contract, or runtime deployment shape.
- do not claim an agent architecture was used unless the selected role output
  contracts were produced and synthesized.

## Guaranteed Local References

When this project-structure artifact is used, the following local references
are guaranteed by this package:

- [project-structure-reorg](./skill/project-structure-reorg/SKILL.md)

Reusable role profiles:

- [workspace-inventory-reviewer](./agents/workspace-inventory-reviewer.yaml)
- [root-manifest-architect](./agents/root-manifest-architect.yaml)
- [runtime-app-surface-reviewer](./agents/runtime-app-surface-reviewer.yaml)
- [feature-service-surface-reviewer](./agents/feature-service-surface-reviewer.yaml)
- [config-infra-reviewer](./agents/config-infra-reviewer.yaml)
- [web-tool-e2e-reviewer](./agents/web-tool-e2e-reviewer.yaml)
- [dependency-ownership-reviewer](./agents/dependency-ownership-reviewer.yaml)
- [governance-fitness-reviewer](./agents/governance-fitness-reviewer.yaml)
- [validation-coordinator](./agents/validation-coordinator.yaml)

Common governance and composition references are outside this directory but
part of the artifact set:

- [Loop Governance Management](../../agent-loop/management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)
- [Loop Composition Guide](../../agent-loop/work/workflow-pattern-execution/skill/loop-operation/references/loop-composition-guide.md)
- [Source Control Governance](../../agent-loop/work/shared-worktree-coordination/source-control-governance.md)
- [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)
- [Loop Package Standard](../../agent-loop/spec/legacy-loop-package-standard.md)
- [Loop Context Contract](../../agent-loop/spec/loop-context-contract.md)
- [Loop Fitness Checks](../../agent-loop/spec/loop-fitness-checks.md)
- [Context Documentation Governance](../../agent-loop/execution-preparation/context-resolution/context-documentation-governance.md)
- [Agent Composition Governance](../spec/agent-composition-governance.md)
- [Reusable Agent Artifact Specification](../spec/README.md)

Agent-operation support is available when a project-structure loop needs context
curation, slice planning, skill routing, or incremental execution:

- [Agent Operation Governance Structure](../agent-operation/agent-operation-governance-structure.md)

Engineering support is available when a project-structure loop needs
source-backed dependency decisions, migration compatibility review, public
contract safety, or multi-axis quality review:

- [Engineering Loop Governance Structure](../engineering/engineering-loop-governance-structure.md)

Do not list plan documents here unless they are moved into this artifact
package or generated as guaranteed outputs of this loop.

## Discovered Source Evidence

Discovered source evidence is not guaranteed by this package. Workers should
discover it from the active request and current repository state when the loop
runs.

Examples include:

- user-provided plan paths;
- root workspace configuration;
- package manifests and package names;
- TypeScript project references and path aliases;
- Turborepo tasks and filters;
- import graph output;
- public exports and deep import consumers;
- current tests and fitness scripts;
- current worktree state;
- validation output.

Discovered evidence may guide a slice, but it should not become a required
package reference unless it is moved into this artifact package or generated by
the loop.

## Validation Ladder

Choose the smallest validation ladder that matches the selected slice:

- documentation-only package changes:
  - loop package fitness scripts;
  - markdown link checks;
- inventory or target-layout changes:
  - search checks that prove the inventory reflects current source evidence;
  - loop package fitness scripts;
- file moves or public export changes:
  - targeted import search;
  - `npm run typecheck`;
  - affected `npx turbo run build --filter=<package>...`;
  - focused tests for affected packages;
- package boundary or runtime entrypoint changes:
  - `npm run typecheck`;
  - `npm run build`;
  - `npm run fitness`;
  - affected smoke or runtime checks.

If validation cannot run, record the reason and residual risk.

## Relationship To Common Loop Architecture

Common loop mechanics live in `artifacts/loop-architecture/`.

Those documents own shared rules for loop governance, source-control safety,
branch operation, package standards, and fitness checks. This package
specializes those rules for project-structure reorganization.

If a rule applies to multiple unrelated loop packages, consider extracting it
back into common loop architecture. If a rule applies only to one temporary
project-structure slice, keep it in the relevant plan document.

## Relationship To Skills

Skills in `skill/` provide reusable execution behavior.

- `project-structure-reorg` guides inventory, boundary classification, safe
  file-move planning, compatibility handling, and validation selection.

Project-structure loops may use `artifacts/agents/agent-operation/`
to select context-curation, planning, or skill-routing roles. Those roles
support loop operation; they do not replace project-structure-specific boundary
rules.

Project-structure loops may use `artifacts/agents/engineering/` for
source evidence, migration compatibility, and quality review. Engineering
support does not replace project-structure-specific workspace, import, export,
or runtime entrypoint rules.

Governance documents should point workers to the right skill. Skills should not
store current slice status or one-off reorganization history.

## Reporting Format

When this loop is used, report:

- context boundary used;
- branch operation contract;
- source evidence discovered;
- selected slice;
- package boundaries changed or preserved;
- public contract compatibility;
- validation commands and results;
- residual risk;
- next slice or blocker.

## Update Rules

Update this structure document when:

- artifact roles change;
- the directory layout changes;
- governance and guardrail responsibilities become unclear;
- a project-structure guardrail becomes stable across this artifact package;
- a validation or reporting rule should protect future structural slices.

Update the local skill when:

- repeated project-structure evidence shows a missing procedure;
- a validation step is repeatedly skipped;
- a deterministic check is repeatedly rewritten;
- guidance belongs to reusable execution behavior rather than artifact
  structure.

Do not add another governance document unless it has a distinct role that this
structure document does not cover.
