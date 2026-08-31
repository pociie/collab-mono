# Loop Context Contract

## Purpose

This document defines what a context-specific loop package must explain so workers can use it without depending on hidden conversation history.

## Context Contract

Each loop package should answer:

- what kind of work the loop supports;
- what local artifact files are guaranteed;
- what source evidence must be discovered at runtime;
- what skills support the work;
- what governance rules operate the loop;
- which governance layer and control strength the context uses;
- which checks are report-only, warning, strict, or hard gates;
- who owns promotion, waiver, and exception decisions;
- what guardrails stop or re-scope work;
- how validation should be selected;
- how scorecard or fitness evidence should be interpreted;
- how skill improvement is triggered.

## Context Boundary

The context boundary explains what the loop package supports.

It should be broad enough to survive multiple tasks in the same work context.
It should not describe one temporary slice as a permanent loop boundary.

## Source Evidence

Source evidence may include:

- user-provided plan paths;
- current repository code;
- tests;
- current worktree state;
- active request context;
- existing loop plans;
- runtime output or validation logs.

Source evidence is discovered when the loop is used.
It is not automatically part of the artifact package.

## Local Artifact Contract

Local artifact files are guaranteed by the package.
Workers may reference them directly.

Examples:

- the package entry document;
- local `skill/` directories;
- local scripts;
- local templates;
- common loop architecture documents.

## Prohibited Contract Shapes

Do not make a loop package depend on:

- plan documents that are not inside the package;
- a single active task;
- a single file under refactor;
- historical conversation state;
- one package manager command;
- one module name unless the package explicitly supports that workstream.

## Reporting Contract

When a loop package is used, the worker should report:

- the context boundary used;
- governance layer and fit strength selected;
- source evidence discovered;
- local skills loaded;
- governance rule applied;
- report-only, warning, strict, or hard-gate status for relevant checks;
- waiver or exception status when applicable;
- guardrail checked;
- validation evidence or limitation;
- next slice or blocker.

## Governance Fitness Contract

Context packages should specialize common governance fitness without copying
repository-specific implementation details into common architecture.

A context package may define:

- governance owner;
- control strength, such as S, M, L, or XL;
- local report-only checks;
- strict or hard-gate checks;
- promotion criteria;
- waiver policy;
- scorecard or report output expectations.

If a governance rule applies to only one current task, keep it in the plan
record instead of the package contract.
