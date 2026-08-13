# Phase 1: Operation Contract And Knowledge Composition

## Purpose

Convert accepted Phase 0 findings into reusable, report-only operating
profiles and one maintained project-purpose view. Keep runtime activation and
enforcement outside the slice.

## Scope

This phase may:

- add common operation governance and a machine-readable six-mode operation
  catalog under `artifacts/loop-architecture/**`;
- extend the existing AI execution checker and structural registry;
- add reusable mode-operation and Codex CLI knowledge under
  `artifacts/knowledge/**`;
- publish one project-specific composed operating guide under
  `docs/reference/**`;
- update only the indexes and routing documents required to discover those
  additions.

It must not change Agent Runtime source behavior, Gateway behavior, persisted
session schema, public APIs, model selection, capability authority, root
workspace configuration, or external delivery state.

## Contract Requirements

Every mode profile must define:

- objective selection predicates and missing-context outcomes;
- minimum context and conditional plan requirements;
- compatible architecture patterns and the evidence needed before claiming
  activation;
- required lifecycle hooks, capability requests, and tool-family bindings;
- completion evidence, reassessment triggers, stop conditions, and fallback;
- `authorityEffect: none` and `status: report_only`.

Exact provider commands belong in version-aware tool knowledge or the
project-purpose operating guide. The common catalog references capability and
knowledge IDs and must not become a shell-command registry.

## Change-Impact Procedure

If a new instruction changes the active objective or dependency graph:

1. freeze new mutation and capture the current HEAD/dirty digest;
2. classify affected paths, semantic domains, dependencies, contracts, and
   validation;
3. preserve one digest-bound impact packet and obtain the required decision;
4. checkpoint the current contribution and publish one next plan revision;
5. propagate the revision to affected assignments with delivery and
   acknowledgement recorded separately;
6. rerun readiness, worktree settlement, and shared-worktree preflight;
7. restart only the invalidated generator/validator scope.

## Validation

Run the smallest relevant checks first:

1. AI execution contract checker tests and the checker itself;
2. artifact-knowledge and project-reference fitness;
3. loop architecture, link, and registry checks;
4. repository governance fitness because the change crosses common
   architecture and maintained documentation boundaries;
5. `git diff --check` and a final scope review.

Any checker failure, broken source reference, copied mutable identifier,
catalog/runtime enforcement claim, or unresolved worktree ownership blocks
delivery. A report-only finding may remain documented but must not be presented
as effective runtime enforcement.
