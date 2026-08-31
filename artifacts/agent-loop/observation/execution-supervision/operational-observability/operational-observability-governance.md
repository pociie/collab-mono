# Operational Observability And Improvement Governance

## Purpose

This document defines how loop execution, engineering delivery, and runtime
operation become observable without turning activity counts into performance
judgements. It connects durable facts to provider-neutral metric snapshots,
bounded signals, review decisions, and improvement experiments.

Use the
[Operational Observability Contract](./contract.md)
for machine-readable snapshots and the
[Operational Observability Review Hook](operational-observability-governance.md)
at Run, phase, integration, and periodic improvement boundaries.

Observability is advisory by default. A metric can reveal a condition, support
a hypothesis, or recommend an action. It cannot complete a Task, accept a
phase, transfer ownership, rank an individual, merge a pull request, or widen
runtime authority.

## Observation Stack

Keep the following layers separate:

1. **Facts** are immutable domain or operation events such as dispatch,
   acknowledgement, meaningful progress, validation, handoff, commit,
   publication, failure, and resource release.
2. **Traces** correlate one objective revision across Run, Task, Dispatch,
   assignment, worktree, validation, and delivery boundaries.
3. **Metrics** aggregate bounded facts over a declared population and window.
4. **Diagnostic records** retain typed failures and safe event detail by
   immutable reference. They are not metric labels.
5. **Signals** interpret one or more metrics against a baseline or explicit
   threshold and retain limitations.
6. **Decisions** are separately authorized pause, replan, capacity, promotion,
   recovery, or investment actions.

A dashboard is a replaceable projection. The canonical facts and the decision
receipt remain authoritative.

## Canonical Metric Families

The common families match the existing session final-report contract.

| Family            | Operational concern                                                          |
| ----------------- | ---------------------------------------------------------------------------- |
| `progress`        | flow, queueing, capacity, meaningful progress, and critical-path time        |
| `delivery`        | accepted output through commit, integration, PR, checks, and settlement      |
| `quality`         | validation, evidence, invariant preservation, safety, and telemetry quality  |
| `cost_efficiency` | bounded resource cost per accepted outcome, never activity alone             |
| `coordination`    | revision propagation, handoffs, ownership, review, and fan-in                |
| `recovery`        | runtime reliability, state divergence, retries, replay, and resource release |

Context-specific reports may use a narrower local identifier, but a shared
dashboard or cross-loop report maps it to an identifier in the operational
metric catalog through an adapter. Do not introduce a second common family
vocabulary for the same concern.

## Metric Record Requirements

Every observation records:

- a stable metric and observation id;
- family, value, unit, aggregation operator, and bounded dimensions;
- observation window and explicitly included and excluded populations;
- exact numerator and denominator for a ratio;
- distribution sample count and percentiles for a latency distribution;
- `exact`, `derived`, `inferred`, or `unavailable` quality;
- immutable source refs and limitation codes;
- collection adapter and capture time;
- join coverage, source completeness, clock quality, and freshness;
- privacy classification and an explicit `authorityEffect: none`.

Unknown is not zero. A missing timestamp is not a zero-duration Task, an
unlinked PR is not a failed delivery, a retained terminal is not necessarily a
live worker, and a terminal status timestamp is not active working time.

## Metric Portfolio

Use a balanced portfolio instead of one optimization target.

### Flow And Capacity

- objective acceptance to first dispatch;
- assignment queue and declared-wait duration;
- meaningful-progress age and accepted-output cycle time;
- fan-in and integration wait;
- review queue depth and oldest review age;
- critical-path duration versus parallel worker time.

Wall time, queue time, worker time, and blocked time remain different duration
kinds. Never sum overlapping parallel worker time and label it elapsed time.

### Quality And Safety

- first-pass focused and full-validation yield;
- acceptance-evidence and semantic-invariant coverage;
- validation invalidation and reuse accuracy;
- rework amplification and repeated rejected fingerprints;
- escaped defect or reopened work-item count;
- authority denials, policy violations, and unsafe telemetry rejection;
- source completeness, cross-system join coverage, and clock quality.

Validation pass rate without scope, revision, and evidence coverage is not a
quality measure.

### Coordination

- objective-change delivery, acknowledgement, and convergence time;
- missing, stale, duplicate, or superseded receipts;
- stale-revision work and invalidated output;
- ownership conflicts and transfer latency;
- handoff publication-to-acceptance time;
- fan-in wait, review backlog, and duplicate context delivery.

### Reliability And Recovery

- Task, Dispatch, worker, worktree, and canonical-session state divergence;
- stalled or orphaned assignments backed by supervision evidence;
- retained-resource count, release latency, and missing retention reasons;
- replay errors, projection lag, and immutable-id conflicts;
- recovery attempts, successful resumptions, and repeated failure
  fingerprints;
- worktree settlement and archive backlog by age bucket.

### Delivery And Cost Efficiency

- accepted output to commit, commit to PR, checks, and integration settlement;
- unintegrated contributions and semantic-disposition coverage;
- integration conflicts and target-drift invalidations;
- tokens, tool calls, turns, context bytes, and cost per accepted criterion;
- coordination and validation overhead relative to accepted outcomes.

Cost metrics must include the accepted outcome denominator. Lower token, call,
or duration counts do not prove a better result.

## Orca History Baseline

The report-only baseline in
[`orca-history-baseline.example.json`](./examples/orca-history-baseline.example.json)
was captured on 2026-08-11 from the local Orca runtime. It observed:

- 28 Runs, 554 Tasks, 232 supervised worker resources, and 55 worktrees;
- 39 worktrees marked `in-progress`, 10 `in-review`, 6 `completed`, and none
  archived;
- 3 worktrees linked to an issue, none linked to a PR, and 1 with a structured
  linked work item;
- 429 completed, 57 blocked, 50 failed, 9 pending, 5 dispatched, and 4 ready
  Tasks;
- 249 Tasks without process-incarnation provenance;
- 231 retained worker resources, only 1 released resource, 179 without a
  release request, and 148 retained resources without a retention reason;
- completed-Task terminal timestamp deltas with p50 594 seconds and p95 5,914
  seconds.

These values identify measurement and lifecycle questions, not individual or
agent productivity. The snapshot cannot reconstruct active work time, cause of
failure, terminal liveness, stale worktree age, or delivery success because the
required transitions and cross-system joins are incomplete. The first
improvement target is therefore instrumentation and lifecycle settlement, not
an arbitrary throughput threshold.

## Review And Improvement Cadence

| Boundary                    | Review focus                                                                    | Possible owned action                                |
| --------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| rolling Run checkpoint      | progress age, waits, state divergence, resource ownership                       | inspect, wake, fence, or record a declared wait      |
| phase or fan-in             | acknowledgement convergence, review queue, validation coverage, stale revisions | reduce dispatch, replan, or request missing evidence |
| integration and PR delivery | contribution coverage, target drift, checks, settlement                         | repair mapping, revalidate, or hold publication      |
| periodic improvement review | distributions, data quality, recurring failure fingerprints, capacity           | select a bounded experiment with owner and expiry    |
| incident or recovery        | correlated trace, causation chain, replay, release, projection lag              | execute an authorized recovery plan                  |

Compare equivalent windows and populations. Record repository, objective,
plan revision, architecture pattern, validation scope, and adapter version.
Use distributions for latency and age; averages alone hide long tails.

An improvement experiment names a hypothesis, baseline snapshot, target
metric set, guard metrics, owner, minimum sample, review date, rollback rule,
and accepted decision. If a target improves while a guard metric worsens, the
experiment does not auto-promote.

## Threshold And Alert Policy

Start new metrics as report-only. A threshold may become a warning only after:

- the event and join coverage are known;
- the population and exclusion policy are stable;
- clock and duration semantics are verified;
- false positives and missing-data behavior are reviewed;
- an owner, response runbook, hysteresis, and expiry exist;
- at least one recovery or rollback path has been exercised.

Hard gates remain limited to stable safety invariants such as secret leakage,
unauthorized mutation, corrupt canonical history, or a required validation
failure. Trend degradation alone is not a hard gate.

## Anti-Gaming And Human Guardrails

Do not use these as standalone success measures:

- commit, line, prompt, token, Task, message, or terminal counts;
- worker utilization or online time;
- raw completion rate without acceptance and validation;
- latency without complexity, queue, blocked, and quality dimensions;
- failure count without typed cause and retry lineage;
- model or agent rankings derived from one Run or one provider.

Do not publish individual productivity rankings. Prefer objective-, slice-,
architecture-, or repository-level improvement questions. Preserve explicit
qualitative review for maintainability, clarity, architectural fit, user value,
and unexpected risk.

## Privacy And Cardinality

Metrics use bounded categorical dimensions. Run, Task, Dispatch, assignment,
worker, worktree, branch, commit, user, email, prompt, and transcript ids stay
in access-controlled event or trace records referenced from the snapshot; they
must not become time-series labels.

Never collect hidden reasoning, raw prompts, terminal transcripts, credentials,
complete environment dumps, source contents, or unrestricted tool output as
metric payloads. Aggregate token and cost observations only at an authorized
scope.

Prometheus documents that every distinct label set creates a time series and
warns against unbounded label values. OpenTelemetry likewise separates traces,
metrics, and logs and provides common semantic conventions. Therefore common
policy defines stable domain attributes while exporter-specific naming,
sampling, cardinality limits, and retention remain adapter configuration:

- [OpenTelemetry documentation](https://opentelemetry.io/docs/)
- [OpenTelemetry semantic conventions](https://opentelemetry.io/docs/concepts/semantic-conventions/)
- [Prometheus metric and label naming](https://prometheus.io/docs/practices/naming/)
- [Prometheus instrumentation guidance](https://prometheus.io/docs/practices/instrumentation/)

## Tool And Adapter Responsibilities

The runtime emits provider-neutral facts through an observability port. A
composition binding may select:

- an OpenTelemetry-compatible trace, metric, or log exporter;
- a Prometheus-compatible aggregate exporter;
- a local JSON snapshot adapter for report-only validation;
- Orca adapters for Run, Task, Dispatch, worker-resource, and worktree facts;
- GitHub adapters for work-item, PR, review, check, and delivery facts;
- validation, source-control, and model-cost adapters.

Collectors and exporters transport observations. They do not define domain
meaning or decision authority. Dashboards and alerts consume catalog ids and
bounded dimensions. Diagnostic stores retain high-cardinality correlation refs
under access and retention policy.

Runtime implementation must add transition timestamps, correlation and
causation refs, objective revision, lifecycle receipts, resource settlement,
and cross-system join keys before claiming the higher-order metrics above.
Until then, adapters emit `unavailable` with limitation codes rather than
estimating success.

Bounded runtime implementation and shadow-instrumentation work must be selected
through a separately owned work-item record. Repository issue identity is
runtime planning evidence, not framework governance.

## Related Governance

- [Runtime Work Session Governance](../../../work/session-handoff-resume/runtime-work-session-governance.md)
- [Slice Delivery And Observability Governance](../../../work/session-slice-delivery/slice-delivery-observability-governance.md)
- [Plan Execution Efficiency Governance](../../../document/plan-execution-readiness/plan-execution-efficiency-governance.md)
- [Distributed Work Coordination Governance](../../../meta/agent-coordination-policy/distributed-work-coordination-governance.md)
- [Tool Capability Resolution Governance](../../../execution-preparation/tool-capability-resolution/governance.md)
- [Loop Governance Management](../../../management/loop-governance-management/governance.md)
