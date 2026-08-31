# Context Documentation Governance

## Purpose

This document defines reusable loop guidance for maintaining agent context,
architecture documentation, and module responsibility documents.

The goal is to help a loop keep project structure understandable without
turning generated inventories, temporary slice status, or redundant directory
tours into permanent prompt context.

Use this document when a loop updates:

- root or nested agent context files such as `AGENTS.md`;
- architecture documents that explain source layout or module operating rules;
- module README files that describe responsibility, collaboration, public
  surfaces, and validation;
- documentation fitness checks that keep those surfaces current.

## Principles

- Keep always-loaded agent context short and high-signal.
- Put structure explanation in durable architecture docs, not in root agent
  instructions.
- Put module responsibility and collaboration contracts close to the owning
  module.
- Treat nested agent context files as an exception for non-obvious operational
  traps.
- Keep temporary plan status and validation evidence in plan documents or
  generated reports.
- Use deterministic fitness for repeatable drift checks instead of expanding
  prose instructions.
- Do not make common loop architecture depend on one repository's package
  names, paths, module roles, or current branch state.

## Documentation Surface Roles

| Surface              | Owns                                                               | Should Avoid                                                           |
| -------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Root agent context   | Always-on routing, safety rules, validation posture                | Full directory tours, module maps, temporary status                    |
| Nested agent context | Subtree-specific agent traps and non-obvious local edit protocols  | Repeating README content or package scripts                            |
| Architecture docs    | Durable source layout, operating model, dependency rules           | Slice evidence, speculative plans, generated run output                |
| Module README        | Module boundary, responsibilities, collaborations, public surfaces | Long migration logs, private file inventories, future ownership claims |
| Plan documents       | Bounded work plan, current evidence, decisions, residual risk      | Permanent governance that applies across unrelated loops               |
| Fitness scripts      | Repeatable drift checks and reportable violations                  | Architecture direction or semantic prose quality judgment              |

## Source Of Truth Ladder

Every loop should define a local source-of-truth ladder before rewriting
documentation. A typical ladder is:

1. code-level boundary registry or package manifest;
2. actual public exports and package scripts;
3. filesystem and dependency fitness;
4. durable architecture docs;
5. module README responsibility contract;
6. root or nested agent context;
7. active plan documents and generated evidence.

When two surfaces disagree, update the lower-priority surface unless the loop
has explicitly selected a model-change or architecture-decision slice.

## Coverage Map

A documentation loop should map each explanation need to exactly one primary
surface.

Recommended coverage axes:

- source roots and directory bands;
- module shape and layer rules;
- package boundary, role, and path;
- module responsibilities and non-responsibilities;
- provided and consumed collaborations;
- public package surfaces;
- validation commands and escalation rules;
- non-obvious agent traps;
- one-off plans and generated evidence.

The coverage map prevents root agent context from becoming a catch-all and
helps reviewers see whether missing context belongs in code, docs, README, or
fitness.

## Module Responsibility Contract

When a loop maintains module READMEs, prefer a consistent contract:

- boundary identity;
- responsibilities;
- explicit non-ownership;
- provided collaborations;
- consumed collaborations;
- public surfaces;
- structure notes;
- validation.

Optional sections may be added when they answer a real refactor question:

- primary consumers;
- data ownership;
- import rules;
- refactor checklist.

Do not force every module into the same domain vocabulary. Use the vocabulary
that matches the module role, such as core domain capability, service runtime,
supporting app, web app, tool, infrastructure, config, or shared engine.

## Common Owner-Document Template

Apply only the sections that answer a material responsibility question:

- responsibility and explicit non-responsibility;
- normative versus informative statements;
- accepted inputs and provided outputs/contracts;
- guaranteed, optional, parallel-safe, failure, recovery, and reassessment
  order;
- conflict, unknown, limitation, and stop dispositions;
- enforcement/adoption state and the separately owned authority boundary; and
- related semantic owners, consumers, translation boundaries, and invalidation
  triggers.

Do not add empty headings merely for uniformity. A generated view may project
these fields but cannot become their owner or upgrade informative text to
normative force.

## Report Topic Surface Contract

Each `docs/report/<topic>/` has one indexed `problem.md` / `solution.md` pair or
an explicit exclusion. `problem.md` owns stable problem IDs and evidence-backed
current/expected-state framing. `solution.md` is the canonical topic narrative
and status explanation, never canonical runtime, phase, review, acceptance, or
settlement state. Bounded evidence links from the narrative and keeps its own
source digest and lifecycle; raw logs and runtime-private identifiers remain in
their owning runtime boundary.

New root standalone reports are wrong-root findings, not implicit topics.
Existing standalone files may remain compatibility exceptions only with an
owner-pending migration disposition.

## Collaboration Vocabulary

Use stable terms when documenting collaboration boundaries:

- `Inbound Port`: callable use-case contract.
- `Read Model`: immutable projection or read DTO.
- `Composition Bundle`: factory/provider bundle for a composition root.
- `Outbound Port`: required capability supplied by an adapter or another
  service.
- `Event Publisher`: contract for emitting events.
- `Event Subscriber`: contract or adapter for consuming events.
- `Client Adapter`: client-facing remote/service integration.
- `Runtime Adapter`: SDK, CLI, transport, browser, storage, or framework
  implementation.
- `Policy`: domain or application decision contract.
- `Registry`: lookup or binding surface.

## Inventory Schema

Documentation inventory should be structured enough to become fitness input.

Recommended fields:

- boundary or package key;
- package name;
- current path;
- role and shape;
- README presence;
- nested agent context presence;
- source path and package name agreement;
- required heading coverage;
- stale vocabulary;
- public surface agreement;
- validation command coverage;
- recommended action.

The inventory should expose drift. It should not invent ownership decisions.

## Fitness Guidance

Start documentation checks as report-only.

Good report-only checks:

- missing README for active packages;
- stale path vocabulary in active docs;
- package/path mismatch between README and source registry;
- missing required README headings;
- nested agent context files that are too long or mostly duplicate README
  content.

Good hard-gate candidates after cleanup:

- active package README presence;
- package name and source path agreement;
- stale path vocabulary in root agent context and architecture docs;
- broken links in loop packages.

Avoid hard-gating:

- semantic judgment about prose quality;
- identical optional headings for every module;
- domain-specific vocabulary across unrelated module roles;
- historical plan references;
- current slice status.

## Loop Operation

Use this order for documentation governance work:

1. Identify the selected documentation surface.
2. Load the relevant local source-of-truth ladder.
3. Inventory current drift.
4. Select one bounded documentation slice.
5. Update the narrowest owning surface.
6. Run formatting, link, loop, and affected repository validation.
7. Report changed surfaces, preserved source-of-truth decisions, validation
   evidence, residual risk, and the next cleanup slice.

## Shared Document Authoring And Publication

When multiple agents may contribute to one tracked documentation surface, use
[Shared Document Publication Governance](../../document/documentation-surface/shared-document-publication-governance.md).
Authors write assignment-private drafts and publish immutable refs and digests;
they do not write the shared target. A read-only validator checks the draft and
document role. One no-content-edit publication owner accepts the handoff,
acquires the exact target claim, revalidates the expected base digest, copies to
a temporary sibling, atomically renames it over the target, runs the declared
checks, and hands the accepted paths to the commit owner.

Distinct targets may be prepared concurrently when their claims do not
overlap. One target always has a single writer; competing agents contribute
findings or private candidates and a single author produces the accepted
revision. Runtime projections remain ledger-generated and never use this
source-controlled publication path as a mutation API.

## Stop Conditions

Stop and write a decision note when:

- documentation would assign module ownership not proven by current source
  evidence;
- a package name or public surface must change to make the docs true;
- a nested agent context file would duplicate README content;
- a fitness check would need to judge prose meaning rather than structural
  drift;
- historical evidence would fail an active-doc hard gate.
