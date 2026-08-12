# Issue Worktree Orchestration Governance Structure

## Purpose

This reusable loop turns a normalized, prioritized work-item graph into bounded
parallel assignments in isolated worktrees, one validated pull request, and a
post-completion reconciliation through target verification, knowledge,
work-item, resource and session-close lanes. It also coordinates mid-flight
objective revisions across affected assignments without making a message,
worker, provider, or declarative catalog the source of authority.

Every issue execution starts with a serial pre-route intake lane. The lane
discovers reusable knowledge and capability packages, materializes one active
phase plan, admits a digest-bound progressive execution context, verifies exact
placement and completion delivery, derives a bounded component lane plan, and
freezes the completion-signal policy before any writer dispatch.

## Role Separation

| Component                      | Responsibility                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------- |
| work-orchestration coordinator | snapshot, priority, plan revision, bounded dispatch, A2A convergence, fan-in     |
| Knowledge Projection curator   | phase-aware claim-role, protected-claim, conflict, unknown, and budget binding   |
| dynamic composition designer   | coverage-gap evidence and narrowed ephemeral blueprint recommendation            |
| knowledge-role validator       | independent blueprint, Projection-use, authority, instruction, and expiry review |
| lane owner                     | exact assignment output, checkpoint, impact acknowledgement                      |
| bottleneck inspector           | one read-only repeated-fingerprint or lifecycle-anomaly report                   |
| semantic-integration reviewer  | intent/invariant comparison and disposition recommendation                       |
| independent validator          | accepted candidate validation without source repair                              |
| integration owner              | clean target branch, commit, push, PR update                                     |
| human owner                    | material intent, external-effect, and merge decisions                            |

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
- `artifacts/loop-architecture/core/agent-knowledge-role-governance.md`
- `artifacts/loop-architecture/package/dynamic-agent-composition-contract/README.md`
- `artifacts/agent-loop/operation/post-completion-reconciliation/loop.yaml`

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

1. Run the always-on pre-route intake lane. Query `artifacts/knowledge/**` and
   `docs/reference/**`, inventory reusable `artifacts/agent-loop/**` and
   `artifacts/agents/**` packages, select one active phase plan, run readiness
   and worktree/tool preflight, and validate one `issue-execution-intake/v2`
   record for a new material dispatch. Version 1 remains readable for legacy
   evidence and replay; it is not the new-dispatch target. Version 2 binds a
   portable Knowledge Projection and Execution Context to a runtime-only Local
   Execution Envelope, progressive-disclosure decision, exact pre-start
   placement receipt, and completion-delivery receipt. Only `execute_now` opens
   a writer lane; `ask_human` publishes one consolidated HITL packet and
   `blocked` records the condition that must change.
2. Before assembling instructions for a material knowledge-consuming agent,
   bind one phase-aware Projection through `knowledge-projection-curator`. Check
   registered profiles first. Only an explicit outcome, evidence, isolation,
   independence, or validation gap may activate
   `dynamic-agent-composition-designer`; its exact blueprint then requires
   `knowledge-role-validator` acceptance before a private ephemeral assignment.
   Persona, retrieved claims, and the blueprint have no authority effect.
3. Reconcile GitHub work items into a provider-neutral graph. Rank only ready
   items and preserve why each item is ready, blocked, or deferred.
4. Inventory components from the module boundary map and active phase. Record
   owner, paths, semantic domains, mutable resources, output contract,
   validation, shared contracts, dependencies, and context estimate. Freeze
   shared-contract decisions before dependent writer dispatch.
5. Run the deterministic bounded lane planner. Set parallelism to the smallest
   of worker, writer, isolated-worktree, validator, integration/review, context,
   and total-lane capacity. A missing component, unresolved contract, budget
   breach, or unverified completion capability fails closed.
6. Create exact assignments and run shared-worktree preflight. One writer owns
   one path; semantic conflict domains add coordination beyond path ownership.
7. Dispatch through a resolved orchestration adapter. Read-only lanes use the
   task root. Concurrent source writers use isolated child worktrees; a serial
   writer may use the clean task root after preflight. Every Task has explicit
   dependencies and reports immutable contribution refs.
8. On a material goal or plan change, run impact review, publish the next
   objective revision, deliver change envelopes, and hold dependent fan-in until
   all required acknowledgement and lifecycle receipts converge.
9. Review related worktrees and commits by intent and invariants. Preserve every
   source contribution with a terminal or explicitly owned non-terminal
   disposition; “skip” is never a terminal semantic explanation.
10. Build one clean integration candidate, validate in proportion to blast
    radius, publish one branch, and update one PR against the declared target.
11. On every completion or delivery event, apply the post-completion router.
    Keep Dispatch settlement, candidate acceptance, PR review/merge, target
    verification, knowledge publication, work-item reconciliation, resource
    settlement and canonical session close as separate axes.
12. After merge and target verification, run knowledge, work-item and resource
    follow-up lanes in bounded parallel with distinct owners, then serialize
    the close convergence fan-in. Unknown or blocked axes keep close fenced.
13. Publish a report-only operational observation snapshot for the declared
    population and window. Review flow with quality, coordination, recovery,
    delivery, and data-quality guards before proposing a capacity or process
    change.

## Progress And Completion Policy

The coordinator consumes canonical orchestration messages. It waits for
`worker_done`, `escalation`, or `question` with a bounded event wait, processes
the complete delivery, and acknowledges the delivery before the next wait. A
timeout is a supervision checkpoint, not a failure.

At a checkpoint, the coordinator records `lastMeaningfulProgressAt` separately
from `lastLivenessAt`. One timeout does not activate an inspector. After the
same stable no-progress fingerprint reaches the configured inspection
threshold, the coordinator may dispatch exactly one read-only inspector for
the Run. An existing inspector, productive bounded activity, or a valid
declared wait suppresses another dispatch. Reaching the attempt limit, or an
inspector failure without an environment change, routes to replan or HITL.

Material instruction changes use a revision-bound objective-change envelope
addressed to the exact Dispatch. Delivery and worker acknowledgement are
separate receipts. Only dependent fan-in is held while acknowledgement is
missing; unaffected lanes continue.

Terminal output, TUI idle, heartbeat freshness, and workspace cards are
liveness projections only. They never prove task completion or justify a
redispatch. Repeated terminal reads, `sleep` plus status polling, and rerunning
the full acceptance suite after every local correction are no-progress
anti-patterns. The second occurrence of the same no-progress fingerprint must
change one strategy, owner, or validation scope; the configured limit routes
to replan or HITL instead of another equivalent Task.

`input_accepted` is a transport receipt, not proof that the agent is executing
the Task. Before the first real wave, one bounded smoke Dispatch must prove the
exact worktree placement, visible Task instruction, and accepted completion
capability. A mismatch uses a stable placement, input-delivery, or completion
fingerprint. The coordinator stops equivalent Dispatch creation and applies the
declared coordinator-only, alternate-adapter, or HITL fallback.

Code records rationale through types, reason codes, tests, and stable invariant
identifiers. Add a short code comment only where a non-obvious safety or
compatibility reason would otherwise be lost, and reference an identifier from
`invariants/**`. Keep rejected alternatives, contribution history, target
mapping, and validation evidence in semantic reconciliation artifacts rather
than duplicating them in source comments.

Validation follows a narrow-to-broad ladder. A correction reruns only the
invalidated focused boundary. The full acceptance set runs once at the stable
integration boundary or earlier only when the correction changes shared
fixtures, contracts, or harness behavior.

PR publication changes the work item to review/settlement state; it does not
complete the session. PR merge likewise requires target reachability and
smoke/deploy evidence before the follow-up lanes open. Issue closure, resource
release, knowledge publication and canonical session close remain separate
receipts and must be re-read through their owning adapters.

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
coverage, state divergence, resource release, integration conflicts,
unintegrated contributions, PR review wait, merge-to-verification, follow-up
reconciliation, worktree retirement, and post-completion convergence coverage.
Track source and join coverage beside every trend.
Reduce parallelism or split the objective only through an owned decision when
review backlog grows; the metric itself cannot mutate dispatch.

Validate the intake contract with:

```sh
python3 -m unittest \
  artifacts/agent-loop/operation/issue-worktree-orchestration/scripts/test_check_issue_execution_intake.py
python3 artifacts/agent-loop/operation/issue-worktree-orchestration/scripts/check_issue_execution_intake.py \
  --input <issue-execution-intake.json> --format markdown

python3 -m unittest \
  artifacts/agent-loop/operation/issue-worktree-orchestration/scripts/test_bounded_lane_planner.py
node artifacts/agent-loop/operation/issue-worktree-orchestration/scripts/test_bounded_lane_schemas.cjs

python3 -m unittest \
  artifacts/agent-loop/operation/post-completion-reconciliation/scripts/test_post_completion_router.py

node artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/check_dynamic_agent_blueprint.cjs \
  <dynamic-agent-blueprint.json>
node --test \
  artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/test_check_dynamic_agent_blueprint.cjs
```
