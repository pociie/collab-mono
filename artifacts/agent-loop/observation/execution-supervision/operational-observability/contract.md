# Operational Observability Contract

## Purpose

This package defines a provider-neutral, report-only snapshot for engineering
flow, delivery, quality, cost efficiency, coordination, and recovery
observations. It lets loop packages compare equivalent populations and retain
data-quality limitations without granting authority to a metric or dashboard.

The aggregate record kind is `operational-observation-snapshot/v1`. The
execution-level, high-cardinality trace record is
`workflow-pattern-observation/v1`; it is projected into bounded metrics rather
than used as a metric dimension.

The offline runtime-parity record kind is `runtime-parity-observation/v1`. It
checks whether existing observations and architecture contracts can be joined
without semantic loss; it does not observe, activate, or modify a runtime.

The bounded artifact-governance record kind is
`artifact-governance-observation/v1`. Its separate metric profile covers plan
realization, bundle/currentness, sanitation, execution/cache cost, context
weight, recovery, checker quality, and property overhead without adding dynamic
identities to metric dimensions.

## Role Separation

Source adapters observe facts; projection builders aggregate them; catalog
owners define bounded metric semantics; deterministic checkers report data-
quality findings; decision and response owners interpret signals. No metric,
snapshot, checker, exporter, or dashboard accepts work or performs an effect.

## Guaranteed And Discovered Evidence

Schemas, metric profiles, examples, fixtures, checkers, and governance links
in this package are guaranteed local references. Live populations, source
completeness, current joins, metric values, thresholds, provider facts, costs,
acceptance, delivery, and settlement are discovered evidence and must retain
their source refs and limitations.

## Layout

```text
operational-observability-contract/
  README.md
  schemas/operational-observation-snapshot.schema.json
  schemas/workflow-pattern-observation.schema.json
  schemas/runtime-parity-observation.schema.json
  schemas/artifact-governance-observation.schema.json
  vocabularies/operational-metric-policy.json
  vocabularies/artifact-governance-metric-profile.json
  examples/orca-history-baseline.example.json
  examples/loop-scope-reuse-observation.example.json
  examples/workflow-pattern-observation.example.json
  examples/artifact-governance-observation.example.json
  examples/runtime-parity-observation.phase-60.example.json
  examples/operational-observation-snapshot.phase-60.example.json
  examples/workflow-pattern-observation.phase-60.example.json
  fixtures/runtime-parity-observation.phase-60-fixtures.json
  scripts/check_operational_observation.py
  scripts/test_check_operational_observation.py
  scripts/check_workflow_pattern_observation.py
  scripts/test_check_workflow_pattern_observation.py
  scripts/check_runtime_parity_observation.py
  scripts/test_check_runtime_parity_observation.py
  scripts/check_artifact_governance_observation.py
  scripts/test_check_artifact_governance_observation.py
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

## Workflow Pattern Observation

The workflow-pattern record binds one objective and phase revision to one or
more executions. Each execution declares:

- primary and nested patterns plus one cost-allocation policy;
- the simplest viable baseline, selection evidence, expected benefits, and
  rejected candidates;
- separate selected, activated, completed, accepted, and converged states;
- pattern-specific bindings and input, output, aggregation, and validation
  contracts;
- idempotent handoff intent, capability, send, acknowledgement,
  reconciliation, and fallback evidence;
- phase, Run, Task, worktree, contribution, PR, Delivery, and settlement
  projections;
- wall, queue, worker, validation, and fan-in time without conflating them;
- usage attribution and every join edge from phase through acceptance and
  delivery.
- optional research-packet, work-application, workflow-projection, and
  workflow-candidate provenance with an explicit research-to-execution join.

The record does not score pattern diversity. A selected pattern that never
activated is different from an activated failure. A pattern is not completed
from worker completion alone, is not accepted without exact validation
evidence, and is not converged while an applicable projection or settlement is
unknown.

When an accepted outcome claims a research-derived workflow candidate, the
research join must be exact and the packet, application, and projection refs
must also appear in selection evidence. Partial joins remain observable but
cannot support an accepted research-derived outcome.

Usage may be observed while attribution remains partial. Attributable tokens
or cost are emitted only when usage joins exactly through session, Dispatch,
Task, phase revision, pattern execution, and acceptance. Primary and nested
patterns use either `root_total` or `exclusive_assignment`; aggregators must not
sum both views as total cost.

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

Loop scope and reusable-component observations use the bounded dimensions
`loop_scope`, `component_kind`, and `reuse_disposition`. Their closed values
come from the Loop Scope Hierarchy Contract. Measure scope-binding and
reference coverage, reuse consideration and composition, representative
contexts, accepted task outcomes, first-pass validation, rework, recovery,
handoff acceptance, tool selection/read-back, and MCP capability drift as
separate signals. None is a person, agent, provider, or productivity score.

Counts provide inventory or denominator context. They are not performance
scores. Ratios state their numerator and denominator. Durations state whether
they represent wall, queue, worker, or terminal-state time through a bounded
dimension or limitation.

For distributed collaboration pilots, use the following definitions:

- `coordinator_active_seconds` counts only coordinator routing,
  reconciliation, gate, and recovery spans, not worker or waiting time;
- `peer_local_resolution_ratio` divides locally accepted subtree decisions that
  required no root semantic re-review by all accepted subtree decisions;
- `subtree_compression_ratio` divides admitted local-synthesis input bytes by
  the emitted parent packet bytes and is observational only;
- required-evidence and dissent-retention ratios independently guard against a
  misleading high compression result;
- `synthesis_owner_transfer_seconds` starts at the accepted failure/transfer
  trigger and ends at the fenced successor activation receipt.

Do not compare these values without the same workload and acceptance-criteria
digests, execution profile, budget, source population, and sampling policy.
High-cardinality owner, subtree, handoff, checkpoint, and epoch identities stay
in traces or evidence records rather than metric dimensions.

For adaptive architecture transition, pair arrival and completion rates with
queue growth and oldest-pending age before diagnosing persistence. Observe
coordinator utilization, reallocation churn, consensus rounds, duplicate
execution, transition/rollback duration, and unsettled tasks alongside the
existing fan-in, compression, evidence-retention, dissent-retention, quality,
cost, and settlement measures. Entry and exit thresholds, persistence windows,
and non-inferiority margins are owner-selected and revision-bound; the catalog
does not provide universal trigger values.

Interpret dynamic-gap, reuse, latency, or cost improvements only while
accepted-outcome, quality, safety, and recovery guard metrics hold. A metric
never changes scope, promotes a component, widens authority, or mutates a
runtime.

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
python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/check_operational_observation.py \
  --input <snapshot.json> --format markdown --strict

python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/test_check_operational_observation.py

python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/check_operational_observation.py \
  --input artifacts/agent-loop/observation/execution-supervision/operational-observability/examples/loop-scope-reuse-observation.example.json \
  --format markdown --strict

python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/check_workflow_pattern_observation.py \
  --input <workflow-pattern-observation.json> --format markdown --strict

python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/test_check_workflow_pattern_observation.py
```

The checker validates catalog alignment, ratios, distributions, source refs,
signal references, privacy, bounded dimensions, and authority separation. It
does not query a provider or validate whether the source system emitted every
fact it should have emitted.

The workflow-pattern checker additionally validates pattern-specific evidence,
state ordering, completion-signal delivery, projection convergence, join
quality, and cost attribution. It does not query Orca, Codex, Git, a provider,
or billing system and performs no reconciliation.

Artifact-governance observations preserve `observed`, `unavailable`,
`not_applicable`, and `omitted` as distinct states. Ratios require numerator and
denominator, unavailable values remain null with a limitation, and all source
and subject joins are content-addressed. User, worker, session, terminal, Run,
Task, Dispatch, worktree, branch, commit, candidate, path, prompt, and transcript
identities are forbidden dimensions.

```sh
python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/check_artifact_governance_observation.py \
  --input artifacts/agent-loop/observation/execution-supervision/operational-observability/examples/artifact-governance-observation.example.json \
  --strict

python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/test_check_artifact_governance_observation.py
```

## Runtime Parity Composition

The runtime-parity envelope is a thin projection. It binds the exact schema,
metric catalog, architecture-domain catalog, source plan, candidate, Phase 55
tool-qualification evidence, workflow-pattern observation, and operational
snapshot by immutable ref and digest. It must not copy their source contracts,
runtime events, provider records, acceptance decisions, or settlement state.

Every packet contains exactly six mode rows, fourteen catalog domain rows, and
thirteen catalog edge rows. Domain and edge results are independently
`exact`, `mismatch`, or `unavailable`; one aggregate result cannot hide a
missing row. Required, observed, and missing join projections are kept
separate. A partial, missing, unavailable, sampled-away, or dropped critical
join makes causal, accepted-outcome, and efficiency attribution unavailable.

Provider evidence is either an exact write plus readback chain with matching
stable event identity or a typed `provider_write_unavailable` /
`provider_readback_unavailable` result. Offline fixtures demonstrate only
schema and checker behavior. They are not live ingress, Agent Runtime, Chat
Gateway, provider, ledger, effective-route, adjacent-plan, or runtime-hold
evidence.

Metric observations permit at most six cataloged attributes, sixteen closed
values per attribute, and 256 distinct series per workload cell. Dynamic
objective, Run, Task, Dispatch, worktree, commit, candidate, output, receipt,
user, worker, branch, transcript, and source-content identities are forbidden
as metric names or values. High-cardinality trace/evidence identity is
externalized only as a content-free `sha256:<64-lowercase-hex>` ref.

Comparable-load rows bind equal workload fingerprint, request count, window,
sampling policy, and source population before comparing payload bytes, CPU,
peak RSS, provider latency, operator-query burden, joins, and cardinality. A
smaller telemetry footprint cannot support parity or improvement when any
semantic, authority, effect, validation, acceptance, delivery, or settlement
join is lost.

```sh
python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/check_runtime_parity_observation.py \
  --input artifacts/agent-loop/observation/execution-supervision/operational-observability/examples/runtime-parity-observation.phase-60.example.json \
  --format markdown --strict

python3 artifacts/agent-loop/observation/execution-supervision/operational-observability/scripts/test_check_runtime_parity_observation.py
```

The runtime-parity checker is deterministic, offline, report-only, and has
`authorityEffect: none`. Passing it does not prove runtime parity, accept an
outcome, alter an effective route, exercise a provider, release the runtime
hold, advance a phase, authorize promotion, or settle a worker or worktree.

Runtime event, correlation, settlement, exporter, and shadow-observation
follow-ups belong to a separately bound work-item record. A repository issue
number or owner is instance evidence and is intentionally not a default of this
reusable observation contract.

## References

- [Operational Observability And Improvement Governance](operational-observability-governance.md)
- [Runtime Work Session Governance](../../../work/session-handoff-resume/runtime-work-session-governance.md)
- [Slice Delivery And Observability Governance](../../../work/session-slice-delivery/slice-delivery-observability-governance.md)
- [Tool Adapter Contract](../../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
