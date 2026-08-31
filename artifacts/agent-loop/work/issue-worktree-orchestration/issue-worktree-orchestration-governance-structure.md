# Issue Worktree Orchestration Governance Structure

## Purpose

This reusable loop turns one sanitized instruction into a validated execution
binding, then transfers execution and Draft PR delivery to one worktree-local
loop owner. A deterministic event router projects canonical lifecycle and
provider events back to the originating chat only for material HITL,
review-ready, completed, or stopped outcomes.

The intake Orchestrator is intentionally short-lived. It discovers reusable
knowledge, loops, and agents; validates a dynamic blueprint only for an
explicit coverage gap; binds the active phase, exact worktree, delivery owner,
and callback policy; and stops normal participation after the worktree owner
acknowledges the binding. It does not edit, validate, commit, push, operate a
PR, poll a terminal, synthesize progress, or close the session.

## Role Separation

| Component                      | Responsibility                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| work-orchestration coordinator | instruction normalization, reuse-first composition, execution binding, material-event route |
| Knowledge Projection curator   | phase-aware claim-role, protected-claim, conflict, unknown, and budget binding              |
| dynamic composition designer   | coverage-gap evidence and narrowed ephemeral blueprint recommendation                       |
| knowledge-role validator       | independent blueprint, Projection-use, authority, instruction, and expiry review            |
| worktree loop owner            | local planning, implementation, focused validation, checkpoints, review response            |
| bottleneck inspector           | one read-only repeated-fingerprint or lifecycle-anomaly report                              |
| semantic-integration reviewer  | intent/invariant comparison and disposition recommendation                                  |
| independent validator          | accepted candidate validation without source repair                                         |
| worktree delivery owner        | accepted commit set, branch push, one Draft PR, local settlement                            |
| deterministic event router     | event projection, deduplication, notification policy, callback receipt                      |
| human owner                    | material intent, external-effect, and merge decisions                                       |

Project profiles are spawn candidates, not live workers. The runtime must bind a
selected profile to the current objective, plan revision, assignment, worktree,
authority, adapters, model-cost envelope, and stop conditions.

## Guaranteed Local References

- `artifacts/agent-loop/meta/agent-coordination-policy/distributed-work-coordination-governance.md`
- `artifacts/agent-loop/work/github-issue-planning/contract.md`
- `artifacts/agent-loop/work/active-work-change-impact/contract.md`
- `artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md`
- `artifacts/agent-loop/work/semantic-contribution-reconciliation/contract.md`
- `artifacts/agent-loop/observation/execution-supervision/operational-observability/contract.md`
- `artifacts/agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md`
- `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/agent-loop-extraction-governance.md`
- `artifacts/agents/spec/agent-knowledge-role-governance.md`
- `artifacts/agents/spec/dynamic-agent-composition/contract.md`
- `artifacts/agent-loop/work/issue-worktree-orchestration/work-execution-binding/contract.md`
- `artifacts/agent-loop/observation/post-completion-reconciliation/loop.yaml`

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
   `blocked` records the condition that must change. Create one sanitized
   `work-execution-binding/v1` that links the opaque origin session and turn,
   instruction digest, work revision, selected loop/agent, assignment,
   worktree/branch/base, delivery target, and callback policy.
2. Before assembling instructions for a material knowledge-consuming agent,
   bind one phase-aware Projection through `knowledge-projection-curator`. Check
   registered profiles first. Only an explicit outcome, evidence, isolation,
   independence, or validation gap may activate
   `dynamic-agent-composition-designer`; its exact blueprint then requires
   `knowledge-role-validator` acceptance before a private ephemeral assignment.
   Persona, retrieved claims, and the blueprint have no authority effect.
3. Bind one `worktree-loop-delivery-owner` to a top-level Task Root. After that
   owner acknowledges the exact binding and completion capability, the intake
   Orchestrator exits normal execution. The deterministic event router retains
   only the four callback categories declared by the binding.
4. Inside the Task Root, the loop owner derives any component plan, conflict
   graph, capacity wave, child isolation, and focused validation ladder needed
   for the bound objective. A delegated child produces an immutable
   contribution for its direct parent and cannot push or operate an external
   PR.
5. On a material goal or plan change, run impact review, publish the next
   objective revision, deliver change envelopes, and hold dependent fan-in until
   all required acknowledgement and lifecycle receipts converge.
6. Review related worktrees and commits by intent and invariants. Preserve every
   source contribution with a terminal or explicitly owned non-terminal
   disposition; “skip” is never a terminal semantic explanation.
7. The worktree delivery owner builds one clean integration candidate,
   validates in proportion to blast radius, publishes one branch, and creates
   or updates one PR against the declared target. Ordinary work targets
   `integration`; promotion and hotfix work require an explicit `main` target.
8. On every canonical lifecycle or provider event, the deterministic router
   deduplicates by instruction digest, work revision, event type, and event
   revision. It suppresses normal progress and sends the origin callback only
   for `hitl_required`, `review_ready`, `completed`, or `stopped`.
9. Apply the post-completion router without collapsing completion axes.
   Keep Dispatch settlement, candidate acceptance, PR review/merge, target
   verification, knowledge publication, work-item reconciliation, resource
   settlement and canonical session close as separate axes.
10. After merge and target verification, run knowledge, work-item and resource
    follow-up lanes in bounded parallel with distinct owners, then serialize
    the close convergence fan-in. Unknown or blocked axes keep close fenced.
11. Publish a report-only operational observation snapshot for the declared
    population and window. Review flow with quality, coordination, recovery,
    delivery, and data-quality guards before proposing a capacity or process
    change.

## Progress And Completion Policy

The deterministic event router consumes canonical orchestration, lifecycle,
CI, and pull-request events. It is an application service, not an AI agent. It
acknowledges events idempotently, projects mutable state under
`.collab/memory/**`, and writes sanitized immutable receipts under tracked
`.collab/artifacts/**`. A timeout is a checkpoint, not a failure, and does not
wake the originating chat.

At a checkpoint, the event projection records `lastMeaningfulProgressAt` separately
from `lastLivenessAt`. One timeout does not activate an inspector. After the
same stable no-progress fingerprint reaches the configured inspection
threshold, the worktree loop owner may request exactly one read-only inspector
for the Run. An existing inspector, productive bounded activity, or a valid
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
fingerprint. The current capability owner stops equivalent Dispatch creation
and applies the declared local-owner, alternate-adapter, or HITL fallback.

`worker_done` settles one Dispatch attempt only. It is suppressed from the
originating chat until independent acceptance and the selected delivery state
produce `review_ready`, `completed`, or `stopped`. A material worker question
that cannot be resolved from the current binding becomes one consolidated,
digest-bound HITL packet; chat text alone is not the durable decision.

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
  artifacts/agent-loop/work/issue-worktree-orchestration/scripts/test_check_issue_execution_intake.py
python3 artifacts/agent-loop/work/issue-worktree-orchestration/scripts/check_issue_execution_intake.py \
  --input <issue-execution-intake.json> --format markdown

python3 -m unittest \
  artifacts/agent-loop/work/issue-worktree-orchestration/scripts/test_bounded_lane_planner.py
node artifacts/agent-loop/work/issue-worktree-orchestration/scripts/test_bounded_lane_schemas.cjs

python3 -m unittest \
  artifacts/agent-loop/observation/post-completion-reconciliation/scripts/test_post_completion_router.py

node artifacts/agents/spec/dynamic-agent-composition/scripts/check_dynamic_agent_blueprint.cjs \
  <dynamic-agent-blueprint.json>
node --test \
  artifacts/agents/spec/dynamic-agent-composition/scripts/test_check_dynamic_agent_blueprint.cjs
```
