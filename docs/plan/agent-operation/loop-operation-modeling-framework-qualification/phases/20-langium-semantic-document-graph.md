# Phase 20: Langium Semantic Document Graph

- Phase ID: `phase-20-langium-semantic-document-graph`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `1`
- Owner: `operation-document-graph-owner`
- Predecessor phase: `phase-10-responsibility-and-adoption-fence`
- Successor phase: `phase-30-phase-topology-and-policy-separation`
- Canonical state ref: `.collab/memory/loop-operation-modeling-framework-qualification/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`
- Selected module: `apps/tools/loop-operation-modeling`
- Selected package: `@collab/tool-loop-operation-modeling`
- Package exposure: private CLI and package-local tests only; no public runtime
  export

## Purpose

Build a bounded Langium CLI adapter that parses, indexes, scopes, links, and
diagnoses a synthetic loop-operation document graph without owning operational
state or enabling LSP/runtime behavior.

## Entry Gate

- Phase 10 exact candidate and transition are accepted;
- the responsibility contract digest is frozen;
- module placement and root-structure slice have an owner decision;
- one clean writer worktree and independent validator are available.

## Inputs And Evidence

- Phase 10 contract/reference/candidate digests;
- module boundary map and module operating model;
- Langium document lifecycle, scoping, CLI, generation, and testing sources;
- current WorkOrder/Policy/Evidence/Review/Decision examples as read-only
  modeling evidence.

## Owned Scope

- one explicitly registered local tool package;
- its `domain/application/adapters/composition` shape and README;
- provider-neutral immutable graph identifiers, typed references, diagnostics,
  and affected-document candidates in domain/application language;
- Langium grammar, generated adapter outputs, CLI, synthetic fixtures, and
  focused tests;
- minimum selected root workspace, TypeScript, lockfile, and boundary-map
  registration needed for that tool only;
- Phase 20 reference corrections that do not change Phase 10 decisions.

## Non-Scope

- migration of existing Markdown/JSON contracts to DSL;
- LSP/editor extension, watchers, runtime document registry, SQLite, Git writes,
  phase transitions, authority/approval decisions, or product runtime;
- XState and Unicode privacy-checker changes.

## Allowed Task Kinds

- one `tool_module_writer` from the accepted Phase 10 base;
- read-only `architecture_validation` and `compatibility_validation` after an
  immutable candidate;
- one bounded correction per new fingerprint;
- transition-only work after settlement.

## Execution Contract

Create a synthetic-only semantic graph for Plan, Phase, WorkOrder, Policy,
Profile, Candidate, Evidence, Review, Decision, and TransitionRecord. Framework
types stay in the Langium adapter. Model values and invariants first, the graph
application port and use case second, and the Langium adapter last. The
application consumes immutable provider-neutral values; a Langium diagnostic
cannot become a domain acceptance result.

## Observation

Record dependency versions, generated-file digest, graph symbol/reference
counts, unresolved/duplicate/type-error diagnostics, affected-document query,
framework leakage checks, runtime/LSP flags, validation, and settlement.

## Completion Contract

- syntax, missing reference, wrong reference type, duplicate ID, import scope,
  dependency cycle, and affected-document fixtures are deterministic;
- domain tests use real graph values with no Langium/Vitest types or mocks;
- application tests use an in-memory graph-port fake and adapter contract tests
  exercise Langium with an empty/in-memory filesystem and synthetic fixtures;
- no Langium type imports domain or application;
- CLI execution works without a language server or watcher;
- generated files are reproducible and adapter-owned;
- existing Markdown/JSON remains canonical and no runtime state is imported;
- exact candidate passes package checks and independent review.

## Stop Conditions

Stop on unclear canonical source, framework leakage, unbounded workspace scan,
non-reproducible generation, LSP activation, source migration pressure, root
structure drift, failed compatibility, or exhausted retries.

## HITL Conditions

Require HITL for canonical DSL adoption, existing document migration, new
public package surface, root-structure widening, framework major-version
change, or residual generated-code ownership ambiguity.

## Worker Settlement

Settle writer, generated outputs, dependency/lockfile effects, validators, and
all source claims before transition. Unknown generated effects block.

## Validation

Run package generation drift, typecheck, tests, CLI fixtures, module/hexagonal
fitness, root typecheck, `git diff --check`, and `npm run fitness`. Independent
review binds the exact candidate commit/tree and Phase 10 contract digest.

## Retry And Replan

One correction per distinct parsing/linking/placement fingerprint is allowed;
the second rejection or repeated fingerprint requires replan/HITL.

## Blocked External Policy

Record unavailable package/version, generator incompatibility, or structure
owner as a digest-bound blocker. Reassess once only after the observed digest
changes.

## Transition And Successor

Complete only through an accepted transition that freezes the graph-port and
adapter boundaries and selects Phase 30 revision 1.

## Rollback

Remove only the new tool/registration/dependency slice using the accepted base
and lockfile evidence. Preserve Phase 10 contract and candidate history.

## Evidence

Evidence includes dependency/source observations, module decision, generated
digests, fixtures, test/fitness receipts, candidate commit/tree, independent
review, transition, and settlement.

## Outputs

- report-only Langium document graph adapter and CLI;
- immutable graph port/model and synthetic fixtures;
- Phase 20 candidate and transition or typed blocker/replan.
