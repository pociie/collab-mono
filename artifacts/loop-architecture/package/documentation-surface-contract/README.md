# Documentation Surface Contract

## Purpose

`documentation-surface-catalog/v1` is the report-only structural projection for
the loop documentation surface. It applies
[Context Documentation Governance](../context-documentation-governance.md)
without replacing its normative ownership.

The contract makes document role, authority class, lifecycle, disclosure tier,
audience, primary architecture domain, default-context eligibility, canonical
responsibility, intent routing, and workflow-pattern representation visible.

It does not judge prose meaning, declare a candidate accepted, change a package
lifecycle, grant authority, publish a document, select a workflow pattern, or
execute a generated route.

## Source And Projection Boundaries

Version 1 preserves these owners:

- the Markdown loop artifact registry owns the compatibility identity set;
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
documentation-surface-contract/
  README.md
  schemas/documentation-surface-catalog.schema.json
  vocabularies/documentation-surface-overrides.json
  vocabularies/documentation-surface-catalog.json
  scripts/build_documentation_surface_catalog.cjs
  scripts/check_documentation_surface_catalog.cjs
  scripts/test_documentation_surface_catalog.cjs
```

Generated views:

- `artifacts/loop-architecture/registry/start-here.md`;
- `artifacts/loop-architecture/registry/by-intent.md`;
- `artifacts/loop-architecture/registry/by-lifecycle.md`;
- `artifacts/loop-architecture/registry/by-pattern.md`; and
- `artifacts/loop-architecture/registry/by-execution-strategy.md`.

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

```sh
node artifacts/loop-architecture/package/documentation-surface-contract/scripts/build_documentation_surface_catalog.cjs --write

node artifacts/loop-architecture/package/documentation-surface-contract/scripts/check_documentation_surface_catalog.cjs --pretty

node --test artifacts/loop-architecture/package/documentation-surface-contract/scripts/test_documentation_surface_catalog.cjs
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
