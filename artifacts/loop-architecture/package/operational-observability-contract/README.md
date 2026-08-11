# Operational Observability Contract

## Purpose

This package defines a provider-neutral, report-only snapshot for engineering
flow, delivery, quality, cost efficiency, coordination, and recovery
observations. It lets loop packages compare equivalent populations and retain
data-quality limitations without granting authority to a metric or dashboard.

The canonical record kind is `operational-observation-snapshot/v1`.

## Layout

```text
operational-observability-contract/
  README.md
  schemas/operational-observation-snapshot.schema.json
  vocabularies/operational-metric-catalog.json
  examples/orca-history-baseline.example.json
  scripts/check_operational_observation.py
  scripts/test_check_operational_observation.py
```

## Contract Boundaries

The snapshot:

- declares the repository/objective window and measured populations;
- names every source adapter and immutable source reference;
- records metric value, unit, family, aggregation, dimensions, quality, and
  limitations;
- distinguishes exact, derived, inferred, and unavailable observations;
- requires numerator and denominator for ratios and sample metadata for
  distributions;
- records source completeness, join coverage, freshness, and clock quality;
- emits bounded signals whose `authorityEffect` is always `none`;
- excludes sensitive content and high-cardinality identities from dimensions.

It does not persist runtime events, decide completion, mutate a Task or
worktree, stop a worker, transfer ownership, change a plan, publish a branch,
or activate an alert. Those actions require their owning lifecycle and
authority contracts.

## Source And Projection Model

Adapters normalize source facts from runtime, orchestration, source control,
work items, CI, validation, and cost systems. The snapshot is a replaceable
projection over those facts. It must retain enough source refs to reproduce or
invalidate each value.

High-cardinality identifiers belong in event or trace storage. The metric
snapshot uses bounded dimensions from the catalog. A dashboard may display a
drill-down link, but it must not copy raw prompts, transcripts, credentials,
source contents, or private reasoning into the metric record.

## Metric Catalog

The catalog owns common metric identifiers, family, units, allowed
aggregations, required dimensions, source kinds, and intended direction. A
context loop may define a local metric only when it maps to a common id before
cross-loop comparison.

Counts provide inventory or denominator context. They are not performance
scores. Ratios state their numerator and denominator. Durations state whether
they represent wall, queue, worker, or terminal-state time through a bounded
dimension or limitation.

## Signal And Decision Separation

A signal combines one or more observations and records a baseline,
improvement, degradation, threshold, or unknown interpretation. A threshold
signal still has `authorityEffect: none`; it names a decision owner and
guardrail refs when follow-up is needed.

Automatic mutation must never be hidden in a snapshot checker, exporter,
dashboard, or alert. Promotion from report-only follows Governance Fitness
Management and requires known data quality, false-positive review, a response
runbook, a rollback path, and owner acceptance.

## Check

```sh
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_operational_observation.py \
  --input <snapshot.json> --format markdown --strict

python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_operational_observation.py
```

The checker validates catalog alignment, ratios, distributions, source refs,
signal references, privacy, bounded dimensions, and authority separation. It
does not query a provider or validate whether the source system emitted every
fact it should have emitted.

Runtime event, correlation, settlement, exporter, and shadow-observation work
is tracked in [GitHub issue 60](https://github.com/pociie/collab-mono/issues/60).

## References

- [Operational Observability And Improvement Governance](../../core/operational-observability-governance.md)
- [Runtime Work Session Governance](../../core/runtime-work-session-governance.md)
- [Slice Delivery And Observability Governance](../../core/slice-delivery-observability-governance.md)
- [Tool Adapter Contract](../tool-adapter-contract/README.md)
