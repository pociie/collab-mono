# Final Reporting

## Completion Audit

Generate a final report only when every required slice is completed,
superseded, blocked, cancelled, or explicitly deferred; acceptance evidence is
classified; required validation is terminal; commit records reconcile; claims
are released or transferred; and required outputs have been reviewed.

The `completed` status additionally requires no failed, blocked, or deferred
acceptance criterion; no unresolved architecture; no unintegrated commit; no
uncommitted owned path; and explicit final-decision evidence. Use `blocked`,
`cancelled`, `superseded`, or `archived_with_deferred_work` when those facts are
truthful instead of weakening the completion contract.

## Metric Families

- Progress: slice and criterion counts, duration, pause, block, and defer state.
- Delivery: commit sets, integrated and unintegrated commits, validation
  coverage, residual owned changes, push/PR/CI state.
- Quality: validation, regression, baseline debt, evidence coverage,
  independent review, and repeated failure.
- Cost and efficiency: tokens, calls, turns, context reuse, revision and retry
  amplification, validation and waiting time.
- Coordination: pattern, branch, route, revision, task, subtree, handoff,
  quorum, dissent, ownership conflict, fan-in wait, review backlog, and
  coordinator intervention.
- Recovery: interruption, stale claim, replay, resume, reconciliation, and
  recovery failure.

## Aggregation Rules

Retain original metric scope and quality. Sum additive values, use maxima or
distributions for queue and latency values, distinguish wall time from parallel
worker duration, and report rejected revisions, non-selected routes, failed
tasks, dissent, and deferred branches separately from delivered output.
Every metric projection names its family, aggregation operator, dimensions,
duration kind when applicable, quality, and source refs. Final execution
coverage also preserves assignments, communication methods, lane modes,
provenance, and unresolved execution refs.

Persisted final reports contain only closed codes, opaque refs, bounded metric
scalars, closed units, and evidence links. Ref slots reject whitespace and
metric dimension keys and string values use bounded code syntax. They do not
store free-form Reason, rationale,
interpretation, recommendation, hidden reasoning, chain-of-thought, or raw
prompts. A user-facing presentation may explain structured facts transiently;
that prose is not written back into the canonical delivery record. Acceptance
evidence decides completion, while typed metrics identify improvement areas.
