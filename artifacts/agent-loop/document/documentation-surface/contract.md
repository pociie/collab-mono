# Documentation Surface Contract

## Purpose

`documentation-surface-catalog/v1` is the report-only documentation policy projection for
the loop documentation surface. It applies
[Context Documentation Governance](../../execution-preparation/context-resolution/context-documentation-governance.md)
without replacing its normative ownership.

The contract makes document role, authority class, lifecycle, disclosure tier,
audience, primary architecture domain, default-context eligibility, canonical
responsibility, intent routing, and workflow-pattern representation visible.

It does not judge prose meaning, declare a candidate accepted, change a package
lifecycle, grant authority, publish a document, select a workflow pattern, or
execute a generated route.

The additive Phase 30 revision-2 projection consumes the native inventory
without owning membership and adds exact source bindings, per-surface semantic facets, bounded
owner-terminal routes, report-topic/admission diagnostics, reader tasks, and
non-compensatory optimization evidence. This candidate has authority effect
`none` and cannot accept itself.

## Source And Projection Boundaries

Version 1 consumes these owners without creating another membership catalog:

- the reusable-artifact inventory supplies a report-only native artifact projection;
- the architecture-domain coverage index owns primary domain classification;
- the harness pattern vocabulary owns the six canonical pattern IDs;
- the overrides file owns explicit candidate evidence, responsibility
  bindings, intent routes, and pattern example declarations;
- the generated catalog composes those sources;
- generated Markdown views are replaceable projections and must not be edited
  directly.

Inverting the Markdown registry into a generated view requires a separate
migration, owner acceptance, rollback, and compatibility decision.

## Role Separation

Source owners maintain their authoritative metadata and responsibilities; the
catalog builder composes those sources; the checker validates projection shape
and drift; and documentation consumers choose a route without changing source
authority. Editorial overrides may narrow presentation but do not become a
second owner for registry, lifecycle, pattern, or strategy facts.

## Guaranteed Local References And Discovered Evidence

The schemas, overrides, generated catalog, builders, checkers, tests, and
generated views listed by this package are guaranteed local references.
Current plan state, review findings, research, runtime availability, assignment
receipts, and candidate acceptance are discovered evidence; they remain
explicitly routed surfaces rather than guaranteed default context.

## Governance And Guardrail Separation

Context Documentation Governance and each source registry retain normative
governance. This package's build and check scripts are report-only guardrails
for projection parity, linkable surfaces, metadata constraints, and generated
drift; they do not publish, accept, select, or execute documentation content.

## Progressive Disclosure

| Tier                         | Purpose                                                                      | Typical roles                         |
| ---------------------------- | ---------------------------------------------------------------------------- | ------------------------------------- |
| `routing`                    | choose one intent or deeper view                                             | navigation entry, generated router    |
| `overview`                   | compare intent, lifecycle, or pattern                                        | generated navigation                  |
| `owner_contract`             | read the canonical responsibility and boundary                               | governance or contract entry          |
| `implementation_detail`      | inspect schemas, vocabularies, checkers, or adapters                         | machine vocabulary and package detail |
| `history_or_explicit_review` | inspect candidate plans, reviews, research evidence, or superseded decisions | evidence-only surfaces                |

Candidate plans, review evidence, and research references are addressable but
never default context. Registration, a valid digest, or a generated route does
not make a surface normative or current.

## Layout

```text
documentation-surface/
  README.md
  schemas/documentation-surface-policy.schema.json
  vocabularies/documentation-surface-overrides.json
  vocabularies/documentation-surface-policy.json
  scripts/build_documentation_surface_policy.cjs
  scripts/check_documentation_surface_policy.cjs
  scripts/test_documentation_surface_policy.cjs
```

The documentation builder emits only the Loop-local policy and its generation
evidence. Reusable discovery remains owned by the independently generated
`artifacts/loop-architecture/registry/reusable-artifact-inventory.json` and
`by-reusable-artifact-kind.md` report-only projections. It does not generate an
intent, lifecycle, role, risk, tool, or compatibility catalog, and neither
projection is a routing or semantic owner.

## Bounded Route Closure

Every route terminates as `canonical_owner` with an authored owner contract,
`owner_pending` with exact limitations, or `unavailable` when accepted inputs
do not support the requested fact. File, rule, domain, relationship, route, and
runtime-consumer coverage remain separate dimensions.

The accepted Phase 05/10 inputs preserve unavailable secondary-domain and
runtime-consumer evidence and pending cross-domain translation ownership;
Phase 30 exposes those facts rather than filling them editorially.

## Default, Report, And Admission Surfaces

`artifacts/loop-architecture/README.md` is the only default context surface.
The exhaustive registry and generated comparisons are opt-in. Both deprecated
roots are read-only migration inputs and are rejected as default, current,
canonical-owner, and new-output destinations.

The report-topic route checks every `docs/report/<topic>/` for one
`problem.md` / `solution.md` pair, index coverage, stable problem IDs, and a
canonical-narrative/status boundary. `solution.md` owns the topic narrative;
it is not canonical runtime, phase, review, acceptance, or settlement truth.
Root standalone reports remain typed compatibility exceptions until admitted.

Tracked routes contain only portable refs, digests, lifecycle, typed findings,
and authority `none`. Prompt bodies, transcripts, private reasoning,
credentials, absolute paths, and mutable runtime handles are excluded.

## Optimization Evidence

The package compares default file, source/generated byte, deterministic token,
hop, owner-terminal, stale-ref, and reader-task measurements. Cold/warm wall
time is a local observation from `measure_documentation_routes.cjs`. Size or
speed cannot compensate for losing a rule owner, secondary domain, conflict,
limitation, stop, translation boundary, or typed terminal. The checker also
asserts full/incremental finding equivalence and records shifted navigation and
maintenance cost.

## Pattern Representation Boundary

The catalog derives every canonical pattern descriptor and checked v2 example
from the kernel registry. It derives strategy rows and the context-extension
boundary from the strategy and delivery registries. Editorial overrides may
add selection prose keyed by kernel ID; they cannot duplicate ownership,
example, protocol, lifecycle, accounting, or adapter truth. Representation
parity is not a recommendation to activate every pattern or strategy.

Common workflow documentation uses aggregation, synthesis, result, and output
reconciliation. `fan-in` remains the topology-specific term for
`fan_out_fan_in`.

## Validation

The Loop-local portability Checker is
`scripts/check_portable_artifact_docs.py`. It rejects personal absolute paths
from a selected documentation surface and emits report-only evidence; it does
not publish, accept, or settle a document.

```sh
node artifacts/agent-loop/document/documentation-surface/scripts/build_documentation_surface_policy.cjs --write

node artifacts/agent-loop/document/documentation-surface/scripts/check_documentation_surface_policy.cjs --pretty

node --test artifacts/agent-loop/document/documentation-surface/scripts/test_documentation_surface_policy.cjs

node artifacts/agent-loop/document/documentation-surface/scripts/measure_documentation_routes.cjs
```

The checker validates the exact registered identity set, source bindings,
surface existence, metadata constraints, one canonical owner per declared
responsibility, intent routes, six-pattern representation, default-context
exclusions, generated output drift, and integrity. It remains report-only.

## Update Rules

- Change source metadata or overrides, then regenerate catalog and views.
- Never hand-edit generated catalog or view content.
- Keep current state and review evidence outside guaranteed package context.
- Add a failing fixture before strengthening a deterministic invariant.
- Version breaking role, lifecycle, or disclosure semantics.
- Promote checks only after representative migration and independent owner
  acceptance.
