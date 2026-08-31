# Loop Package Standard

## Purpose

This document defines the standard shape for reusable loop packages.
A loop package is an artifact that helps workers operate a repeatable work context with consistent quality.

Loop packages are not current task plans.
They provide structure, local skills, guardrails, and governance that can be reused across same-purpose work.

## Standard Shape

Prefer this shape for context-specific loop packages:

```text
artifacts/<area>/<loop-name>/
  <loop-name>-governance-structure.md
  skill/
    <supporting-skill>/
```

Agent-oriented context packages should use the dedicated agent package root:

```text
artifacts/agents/<agent-context>/
  <loop>-governance-structure.md
  skill/
    <supporting-skill>/
```

Executable Loop packages and their Loop-local Workflows belong under
`artifacts/agent-loop/` and must
include `loop.yaml`. Each such manifest declares `agentComposition`, including
dynamic-only loops, and resolves profiles through the common
[binding contract](../../agents/spec/agent-composition-binding-contract.md).

High-level Workflow compositions that connect two or more reusable Loop
packages belong under `artifacts/workflows/<domain>/<workflow>/` and
use `workflow-composition/v1`. They reference `artifacts/agent-loop/**/loop.yaml`
rather than copying Loop-local stages, Agent profiles, Gate policy bodies, or
runtime state. The Workflow owns inter-Loop ordering, typed handoffs, exact
Gate bindings, requirement output mappings, capability support bindings, and
Workflow-level convergence.

Source-managed provider or external-domain facts referenced by a Loop or
Workflow belong under `artifacts/external/<domain>/<artifact>/` and use
`external-artifact/v1`. Provider-neutral policy and application ports remain
under Loop Architecture; live availability, authentication, sessions, raw
responses, and effect evidence remain under runtime boundaries.

Here, `dynamic-only` means a reusable package declares no fixed profile and
resolves conditional bindings at runtime. It is not the same as a
task-specific dynamic loop. When no reusable package or bounded composition
covers one task topology, create a validated
`dynamic-loop-blueprint/v1` under `.collab/artifacts/**`; do not register the
one-off blueprint as an `artifacts/agent-loop/**` package.

The entry document may use a context-specific name when it helps humans find the package, but its sections should remain task-neutral.

## Required Package Elements

Each loop package should provide:

- one structural entry document;
- a clear purpose statement;
- the artifact layout;
- governance and guardrail role separation;
- governance fitness layer, owner, and control strength when checks are used;
- guaranteed local references;
- relationship to common loop architecture;
- update rules;
- reporting expectations.

Each `artifacts/agent-loop/` package must additionally provide:

- `loop.yaml` with an authority-bounded `agentComposition`;
- a `scopeBindingRef` when its framework, team, or personal owner and parent
  have been accepted through the report-only
  [Loop Scope Hierarchy Contract](./loop-scope-hierarchy/contract.md), or
  an explicit unresolved entry in that contract's registry;
- references to the framework responsibility catalog and project authority
  map;
- explicit coordinator mode, output, delegation, validator, commit boundary,
  escalation and human gates for every binding.

Each high-level Workflow package must additionally provide:

- at least two reusable Loop-node refs and an acyclic, reachable graph;
- one primary Loop owner and one output mapping for every functional
  requirement;
- typed inter-Loop handoffs and explicit failure policies;
- separate reusable Gate definitions and exact edge bindings;
- application-port, qualification, effect, fallback, and failure fields for
  each Skill, Tool, MCP, or external-capability binding;
- completion, convergence, settlement, and unresolved-policy refs.

An executable loop may also declare a report-only `executionPolicy` candidate
that names allowed AI execution modes and purposes, requested capability ids,
evidence-policy refs, and its unresolved policy. This declaration narrows what
the loop can support; it does not grant tools, writes, delegation, commits,
session control, external effects, or human-gate bypasses. Do not make this
field mandatory or runtime-effective until the AI execution contract has
completed lifecycle hardening and the runtime has accepted versioned parity.

Each loop package may provide:

- local skills;
- local scripts;
- local templates;
- local fitness checks;
- local examples.

Reusable project agent capability assets use the dedicated
[source-managed capability package](../../agents/spec/capability-package/contract.md) shape.
Do not place personal user state, provider authentication observations, or
generated agent bundles inside a loop package.

A personal loop package contains only an identity-free reusable template. Its
actual user selection, narrowed preferences, and current state belong under
`.collab/memory/configuration/**` and `.collab/memory/**`. A runtime instance is
never registered as a reusable personal loop.

## Guaranteed And Discovered References

Loop packages must distinguish:

- guaranteed local references: files inside the package or common artifact set;
- discovered source evidence: current repository files, user-provided plan paths, tests, code, or active request context.

Do not list external plan documents as required package files unless they are generated by the package or copied into the package.

## Naming Rules

- Name packages after the work context they support, not one temporary task.
- Name governance sections by loop function, such as `Refactor Guardrails`, `Execution Governance`, or `Validation Gate`.
- Avoid using one file, one slice, or one status as a package category.

## Package Boundaries

Common loop rules belong in `artifacts/loop-architecture/`.
Reusable high-level Workflow compositions belong in
`artifacts/workflows/**`.
Context-specific loop rules belong in the context package.
Provider and external-domain facts belong in `artifacts/external/**`.
Current task status belongs in plan documents or the active request context.
Reusable execution behavior belongs in skills.

## Governance Fitness Section

A package entry document should include a governance fitness section when the
package owns checks, scorecards, role approvals, external tools, or validation
promotion.

That section should explain:

- framework governance references;
- team or context governance decisions;
- individual run responsibilities;
- report-only checks;
- strict checks or hard gates;
- promotion criteria;
- waiver or exception policy;
- scorecard or report evidence.

Do not place current violations, active branch status, or one-off task decisions
in a reusable package entry document.

## Completion Criteria

A loop package is ready when:

- the entry document explains how to use the package;
- guaranteed references exist;
- local skills have valid `SKILL.md` files;
- the package does not require missing external plan files;
- governance and guardrails are separated;
- validation or fitness expectations are visible.
