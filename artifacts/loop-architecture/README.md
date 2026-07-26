# Loop Architecture

## Purpose

This directory defines the reusable architecture for operating work loops.
It helps workers create, manage, compose, validate, and improve loop packages without binding common guidance to one task or module.

Use this root document as the entry point.

## Directory Structure

```text
artifacts/loop-architecture/
  README.md
  core/
    loop-governance.md
    loop-execution-guardrails.md
    loop-composition-guide.md
    pre-route-workflow-resolution.md
    agent-composition-governance.md
    execution-provenance-governance.md
    source-control-governance.md
    branch-operation-governance.md
  package/
    loop-package-standard.md
    loop-context-contract.md
    loop-fitness-checks.md
    loop-phase-workflow-candidate.md
    agent-role-profile-contract.md
    context-documentation-governance.md
  lifecycle/
    loop-lifecycle.md
  registry/
    loop-artifact-index.md
  hooks/
    README.md
    loop-start.md
    context-selection.md
    package-review.md
    pre-route-workflow-resolution.md
    slice-execution.md
    validation.md
    lifecycle-transition.md
    skill-improvement.md
  scripts/
    README.md
    check_loop_architecture.py
    check_loop_package.py
    check_loop_links.py
    check_loop_registry.py
    check_loop_skills.py
    check_git_operation.py
    loop_fitness.py
  skill/
    loop-operation/
    loop-plan-generation/
    loop-skill-improvement/
    skill-extraction/
```

## Reading Order

For ordinary loop operation:

1. [Loop Governance](./core/loop-governance.md)
2. [Loop Execution Guardrails](./core/loop-execution-guardrails.md)
3. [Loop Composition Guide](./core/loop-composition-guide.md)
4. [Pre-Route Workflow Resolution](./core/pre-route-workflow-resolution.md)
   when a loop plan needs agent architecture, parallel review, root-cause
   discovery, or improvement metrics before execution.
5. [Agent Composition Governance](./core/agent-composition-governance.md) when
   a loop needs reusable role profiles, skill binding, or role promotion rules.
6. [Execution Provenance Governance](./core/execution-provenance-governance.md)
   when a selected architecture pattern must be proven through execution mode,
   worker or subagent provenance, dispatch waves, fan-in matrices, and
   materialized artifacts.
7. [Source Control Governance](./core/source-control-governance.md) when the
   loop will edit files, create commits, push a branch, or open a pull request.
8. [Branch Operation Governance](./core/branch-operation-governance.md) when
   the loop needs a branch naming strategy, pull request readiness rules,
   published-branch update policy, or post-merge delivery evidence.

For creating or reviewing a context-specific loop package:

1. [Loop Package Standard](./package/loop-package-standard.md)
2. [Loop Context Contract](./package/loop-context-contract.md)
3. [Loop Fitness Checks](./package/loop-fitness-checks.md)
4. [Loop Phase Workflow Candidate](./package/loop-phase-workflow-candidate.md)
   when package phases need report-only workflow architecture evidence.
5. [Agent Role Profile Contract](./package/agent-role-profile-contract.md)
   when a context package stores reusable role profiles in `agents/`.
6. [Context Documentation Governance](./package/context-documentation-governance.md)
   when a loop updates agent context files, architecture docs, module READMEs,
   or documentation fitness.

For managing loop packages over time:

1. [Loop Lifecycle](./lifecycle/loop-lifecycle.md)
2. [Loop Artifact Index](./registry/loop-artifact-index.md)

For reusable execution behavior, use the skills in [skill/](./skill/).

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

## Context Package Rule

Context-specific loop packages should depend on this architecture for common mechanics.
They should keep their own domain, refactor, test, or execution-specific guardrails inside their package.

Common loop architecture should not hard-code one package's file names, package manager commands, module names, or current task status.

## Guaranteed Local References

The files listed in this README's directory structure are the guaranteed local
references for the common loop architecture package. Context packages may cite
these documents when they need shared mechanics for governance, guardrails,
composition, lifecycle, package shape, hooks, scripts, skills, or registry
entries.

Guaranteed references describe reusable rules. They do not prove that a specific
plan, phase, role, or validation command ran.

## Discovered Evidence

Each loop run must discover task-specific evidence from the active request and
current repository state.

Examples include:

- plan documents and run records;
- source files, tests, package manifests, and configuration files;
- role finding packets and fan-in reports;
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

## Agent Workflow Architecture

When a plan asks for agent architecture, parallel execution, token or speed
improvement, or root-cause analysis, resolve workflow architecture before the
execution plan is treated as stable.

Use [Pre-Route Workflow Resolution](./core/pre-route-workflow-resolution.md) to
extract phase candidates from evidence, select architecture patterns, bind
roles, communication policies, hooks, skills, tools, validation, and improvement
metrics, then keep the result report-only until lifecycle hardening promotes it.

Use [Agent Composition Governance](./core/agent-composition-governance.md) and
[Agent Role Profile Contract](./package/agent-role-profile-contract.md) when a
context package needs stable `agents/*.yaml` role profiles. Role profiles should
describe responsibilities and output contracts; they should not bind concrete
runtime workers or duplicate skills under role names.

Use [Execution Provenance Governance](./core/execution-provenance-governance.md)
when a selected pattern must be operated through `orca_orchestration`,
`codex_subagent`, or `local_coordinator_only` execution modes. The execution
mode does not replace role artifacts; worker output must be materialized into
the required evidence and synthesized through fan-in before completion is
claimed.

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

Use [Branch Operation Governance](./core/branch-operation-governance.md) to bind
that source-control safety to repository branch names, pull request rules,
Woodpecker status expectations, and post-merge smoke or deployment evidence.
