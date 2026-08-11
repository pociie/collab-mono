# Issue Worktree Orchestration Governance Structure

## Purpose

This reusable loop turns a normalized, prioritized work-item graph into bounded
parallel assignments in isolated worktrees and one validated pull request. It
also coordinates mid-flight objective revisions across affected assignments
without making a message, worker, provider, or declarative catalog the source
of authority.

## Role Separation

| Component                      | Responsibility                                                               |
| ------------------------------ | ---------------------------------------------------------------------------- |
| work-orchestration coordinator | snapshot, priority, plan revision, bounded dispatch, A2A convergence, fan-in |
| lane owner                     | exact assignment output, checkpoint, impact acknowledgement                  |
| semantic-integration reviewer  | intent/invariant comparison and disposition recommendation                   |
| independent validator          | accepted candidate validation without source repair                          |
| integration owner              | clean target branch, commit, push, PR update                                 |
| human owner                    | material intent, external-effect, and merge decisions                        |

Project profiles are spawn candidates, not live workers. The runtime must bind a
selected profile to the current objective, plan revision, assignment, worktree,
authority, adapters, model-cost envelope, and stop conditions.

## Guaranteed Local References

- `artifacts/loop-architecture/core/distributed-work-coordination-governance.md`
- `artifacts/loop-architecture/package/github-work-item-contract/README.md`
- `artifacts/loop-architecture/package/work-objective-change-contract/README.md`
- `artifacts/loop-architecture/package/tool-adapter-contract/README.md`
- `artifacts/loop-architecture/package/semantic-contribution-reconciliation/README.md`
- `artifacts/loop-architecture/package/operational-observability-contract/README.md`
- `artifacts/loop-architecture/hooks/operational-observability-review.md`
- `artifacts/loop-architecture/core/agent-loop-extraction-governance.md`

## Discovered Evidence

Work-item snapshots, priorities, target HEADs, Run/Task/Dispatch and worker refs,
worktree state, current assignments, messages, commits, tests, PR state, and
external effects are discovered for each execution. They never become reusable
profile defaults or mutable state inside this package.

## Governance And Guardrails

Governance selects priority, architecture pattern, objective revision,
assignment contract, contribution disposition, validation, and fan-in.
Guardrails preserve authority separation, isolated writers, review capacity,
sensitive-content exclusion, idempotent change delivery, and fail-closed
unknown state. The report-only loop does not activate runtime mutation.

## Operating Flow

1. Reconcile GitHub work items into a provider-neutral graph. Rank only ready
   items and preserve why each item is ready, blocked, or deferred.
2. Set parallelism to the smallest of safe writer lanes, available isolated
   worktrees, validator capacity, and integration/review capacity.
3. Create exact assignments and run shared-worktree preflight. One writer owns
   one path; semantic conflict domains add coordination beyond path ownership.
4. Dispatch through a resolved orchestration adapter. Source-writing work uses
   isolated child worktrees and reports immutable contribution refs.
5. On a material goal or plan change, run impact review, publish the next
   objective revision, deliver change envelopes, and hold dependent fan-in until
   all required acknowledgement and lifecycle receipts converge.
6. Review related worktrees and commits by intent and invariants. Preserve every
   source contribution with a terminal or explicitly owned non-terminal
   disposition; “skip” is never a terminal semantic explanation.
7. Build one clean integration candidate, validate in proportion to blast
   radius, publish one branch, and update one PR against the declared target.
8. Reconcile work-item, runtime, contribution, PR, and external-effect axes.
9. Publish a report-only operational observation snapshot for the declared
   population and window. Review flow with quality, coordination, recovery,
   delivery, and data-quality guards before proposing a capacity or process
   change.

## Declarative And Procedural Use

The work-item graph, objective-change envelope, assignments, adapter manifests,
and reconciliation packets are declarative because their states are closed and
deterministically reviewable. Dynamic provider discovery, blocking message
delivery, conditional recovery, and bounded supervision may use procedural
extensions only through Tool Integration Governance. No YAML field may hide a
shell program or grant unreviewed capability.

## Extraction Basis

The coordinator and semantic reviewer profiles were extracted from repeated,
inspectable Issue 42 patterns: isolated review lanes, single-owner integration,
independent validation, objective-change impact review, and semantic
contribution reconciliation. Live ids, absolute paths, raw prompts, provider
sessions, and one-off incident instructions were intentionally excluded. The
profiles and this loop remain `report_only` until replay and promotion evidence
meets Agent And Loop Extraction Governance.

## Validation And Improvement

Validate the work-item graph, objective-change envelope, semantic
reconciliation, tool manifest structure, loop architecture, links, registry,
agent composition, operational observation snapshot, formatting, and repository
fitness. Use catalog ids for review queue, fan-in wait, objective-change
delivery/acknowledgement/convergence, stale revisions, validation and invariant
coverage, state divergence, resource release, integration conflicts, and
unintegrated contributions. Track source and join coverage beside every trend.
Reduce parallelism or split the objective only through an owned decision when
review backlog grows; the metric itself cannot mutate dispatch.
