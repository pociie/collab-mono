# AI Execution Mode Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:ai-execution-mode-operation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `portable selection and operation of communication, investigation, single-task, loop, orchestration, and session-control modes`
- Owners: `agent-operation and loop-governance owners`
- Tags: `AI execution mode, agent architecture, context, plan, checkpoint, rollback, reassessment`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on execution-mode, workflow-resolution, or recovery-contract change`
- Content revision: `ai-execution-mode-operation/v2`

## Summary

Select a mode from structural facts, then bind the smallest reconstructable
context, plan policy, execution surface, capability set, evidence, and stop
condition needed for that mode. Keep execution mode separate from work purpose,
agent architecture, provider, tool availability, and authority. Reassess when
the objective, contribution count, dependency shape, iteration need, mutation
intent, or selected session changes.

## Scope And Applicability

Use this procedure before an AI-assisted task starts and whenever active work
receives a material instruction. It applies across local coordinator, Codex,
Orca, and other conforming adapters. It does not choose a provider, grant a
capability, activate a compatible workflow pattern, or replace project-specific
owner documents, plans, validation, or delivery policy.

## Knowledge Claims

| Claim ID                                | Epistemic kind | Reusable roles         | Statement                                                                                                                                                                                            | Confidence | Source refs                                                         |
| --------------------------------------- | -------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `claim:mode:structural-selection`       | procedure      | classifier, planner    | Select the highest-precedence complete structural shape; names, branch labels, model strength, and terminal counts are signals rather than sufficient selection evidence.                            | high       | `source:local:mode-operation`, `source:local:ai-execution`          |
| `claim:mode:context-minimum`            | procedure      | context, constraint    | Every non-communication mode needs reconstructable objective, sources, target revision, knowledge selection, execution surface, capability decisions, output, and stop evidence.                     | high       | `source:local:mode-operation`, `source:local:knowledge-governance`  |
| `claim:mode:pattern-activation`         | procedure      | architecture, evidence | Pattern compatibility is not runtime activation; activation requires pattern-specific assignments, outputs, aggregation or routing, and execution-surface evidence.                                  | high       | `source:local:mode-operation`, `source:knowledge:pattern-selection` |
| `claim:mode:adjacent-reassessment`      | procedure      | planner, coordinator   | Promote through adjacent primary modes so each newly required context, plan, capability, and evidence boundary is evaluated; session control remains a separate branch.                              | high       | `source:local:mode-operation`, `source:local:objective-change`      |
| `claim:mode:change-recovery`            | procedure      | coordinator, recovery  | Freeze affected mutation, map dependency impact, checkpoint, publish one revision, rebind affected work, and reconcile ownership and validation before resuming.                                     | high       | `source:local:objective-change`, `source:local:checkpoint-recovery` |
| `claim:mode:knowledge-responsibilities` | procedure      | context, knowledge     | Common contracts, reusable knowledge, project-purpose compositions, and mutable execution state require distinct stores and must be joined through revision-bound references.                        | high       | `source:local:knowledge-governance`, `source:local:mode-operation`  |
| `claim:mode:instruction-admission`      | procedure      | planner, coordinator   | Mode selection does not admit execution; a report-only admission packet may cross-check exact worktree/Git, phase, authority, completion, and settlement evidence while remaining non-authoritative. | high       | `source:local:instruction-admission`, `source:local:mode-operation` |

## Sources And Provenance

| Source ID                            | Authority      | Locator                                                                                                                                      | Revision or observation  | Supports                                                              | Limitations                                                  |
| ------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| `source:local:mode-operation`        | owner-document | [AI Execution Mode Operation Governance](../../agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)       | current branch revision  | all claims except provider behavior                                   | report-only common governance, not runtime proof             |
| `source:local:ai-execution`          | owner-document | [AI Execution Governance](../../agent-loop/execution-preparation/ai-execution-governance.md)                                                 | current branch revision  | `claim:mode:structural-selection`                                     | mode authority boundary, not a project operation guide       |
| `source:knowledge:pattern-selection` | owner-document | [Agent workflow pattern selection and evaluation](agent-workflow-pattern-selection-and-evaluation.md)                                        | current content revision | `claim:mode:pattern-activation`                                       | portable evidence procedure, not adapter activation          |
| `source:local:knowledge-governance`  | owner-document | [Knowledge Governance](../governance/knowledge-governance.md)                                                                                | current branch revision  | `claim:mode:context-minimum`, `claim:mode:knowledge-responsibilities` | does not select a task mode                                  |
| `source:local:objective-change`      | owner-document | [Work Objective Change Contract](../../agent-loop/work/active-work-change-impact/contract.md)                                                | current branch revision  | `claim:mode:adjacent-reassessment`, `claim:mode:change-recovery`      | applies after an accepted objective revision exists          |
| `source:local:checkpoint-recovery`   | owner-document | [Work History, Checkpoint, And Recovery Contract](../../agent-loop/work/session-handoff-resume/work-history-checkpoint-recovery-contract.md) | current branch revision  | `claim:mode:change-recovery`                                          | recovery authority and live adapter evidence remain separate |
| `source:local:instruction-admission` | owner-document | [Instruction Execution Admission Contract](../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)         | v1 report-only contract  | `claim:mode:instruction-admission`                                    | packet and report cannot authorize or enforce execution      |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `execution-contract author and architecture-boundary reviewer`
- Method: `mode-catalog parity, workflow-pattern compatibility, knowledge-store responsibility, and recovery-contract comparison`
- Residual uncertainty: `adapter capability and lifecycle parity must be observed for each runtime`

## Selection And Operation Procedure

1. Normalize the requested outcome, mutation intent, iteration signal,
   contribution units, aggregation, dependency shape, and session action.
2. Evaluate in precedence order: selected-session control; multiple
   contributions with aggregation; bounded iteration; one bounded task;
   read-only evidence work; direct response.
3. If a higher shape is signaled but incomplete, require its missing context.
   Do not silently choose an easier lower mode.
4. For every non-communication mode, bind owner sources, target revision,
   selected reusable knowledge, project-purpose reference, execution surface,
   capability decisions, output contract, validation, and stop condition.
5. Select the simplest compatible architecture from distinct evidence. Keep it
   report-only until the execution surface proves activation.
6. Resolve exact commands from current tool capability profiles and the
   project-purpose reference. Command availability never grants authority.
7. Record completion according to the selected mode and keep worker, commit,
   delivery, acceptance, and lifecycle settlement as separate states.

## Instruction Admission Procedure

1. Preserve a sanitized instruction ID, revision, and content digest; exclude
   sensitive instruction and session content from admission evidence.
2. Bind the selected six-mode catalog revision and evaluation stage. For a
   mutating mode, compose an independently evidenced
   `issue-execution-intake/v2` `execute_now` decision; readiness remains
   distinct from effect authority, and the checker does not derive the intake
   decision.
3. For executable modes, compare requested and observed Task
   Root/worktree/HEAD/tree and stop on mismatch.
4. Keep roadmap source plan/revision, source-phase projection, canonical-phase
   projection/revision, checkpoint, and transition records separate; verify
   each revision against its owner, compare phase projections rather than the
   roadmap to canonical state, and bind transition endpoints to both
   projections. Require a non-empty chain for a phase transition or changed
   source-phase/canonical-phase ID, state, revision, or digest; permit an empty
   chain only for same-projection pre-execution with an explicit not-applicable
   predecessor.
5. Resolve each owner, capability, plan, checkpoint, transition, snapshot,
   validation, completion, and settlement reference through one unique, fresh,
   role-appropriate evidence-index entry and match exact supplied digests.
6. Preserve assignment acknowledgement, output delivery, validation,
   completion signal, Dispatch completion, release, and resource settlement as
   independent evidence.
7. Require separately sourced capability and effect-authority evidence. A
   self-report or report-only packet cannot supply it.
8. Apply the exact-target, single-writer, bounded workspace, and effect-
   authority rules to `single_task`, `loop`, and `orchestration`. Pre-execution
   rejects current completed, released, or retained resources. It permits a
   distinguishable `pre_existing` retained resource only with a separately
   evidenced retention owner, sanitized reason, wake condition, and settlement
   receipt.
9. Treat `report_only_candidate` as decision support, `require_context` as a
   closed pre-execution boundary, `not_admitted` as a fence, and
   `legacy_unverified` as backward-compatible non-opt-in evidence.

## Mode And Architecture Guide

| Mode              | Structural discriminator                                                    | Smallest pattern | Conditional architecture consequence                                            |
| ----------------- | --------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------- |
| `communication`   | response needs no execution state or effect                                 | direct response  | ordered pipeline exists only when two stages and a handoff materialize          |
| `investigation`   | bounded information acquisition with no mutation                            | `pipeline`       | criteria evaluation routes by bounded outcome, not by read-only status          |
| `single_task`     | one task boundary and one production or evaluation output contract          | `pipeline`       | bounded specialist or generator-validator route; multiple contributions promote |
| `loop`            | checkpoint, iteration, or phases plus a bound and stop condition            | `pipeline`       | local bounded revision is valid; multiple material contributions promote        |
| `orchestration`   | at least two material contribution units and an explicit contribution shape | `pipeline`       | any registered pattern needs its own qualification and activation evidence      |
| `session_control` | action on one explicit session and expected revision for mutation           | `pipeline`       | does not inherit the session's source or delivery authority                     |

## Knowledge And State Responsibilities

- Common vocabulary, predicates, hooks, and report-only checks belong to
  `artifacts/loop-architecture/**`.
- Portable procedures and version-aware tool capability profiles belong to
  `artifacts/knowledge/**`.
- A maintained composition of reusable claims with one project's sources,
  scripts, versions, and history belongs to `docs/reference/**`.
- Objective, assignment, expected revision, checkpoint, acknowledgement, and
  live resource state remain in the selected work item, plan, or runtime-memory
  boundary.

## Change, Checkpoint, And Recovery Procedure

On a material new instruction, freeze affected mutation and capture the active
objective/plan revision, target state, owners, dependencies, validation, and
external effects. Classify unaffected, adaptable, replannable, or invalidated
work; preserve every contribution. Publish one successor revision, deliver a
revision-bound change envelope, obtain acknowledgement, and fence dependent
architecture-specific composition until all affected assignments converge.

Recovery starts from an explicit digest-bound checkpoint and a safety
checkpoint. Choose only `resume`, owned-path restoration, or a checkpoint fork
under the governing contract. Never erase canonical causal history. Rerun only
invalidated validation and resume after source, projection, ownership,
worktree, session, and external-effect state reconcile.

## Relationships

- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:ai-execution-routing-decision-intelligence`
- `knowledge:operation:ai-execution-mode-transition-governance`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:post-completion-reconciliation`
- `knowledge:tool:codex-cli`
- `knowledge:tool:orca-cli`

## Retrieval Cues

`six modes`, `communication mode`, `investigation mode`, `single task`, `loop
mode`, `orchestration mode`, `session control`, `mode selection`, `new
instruction`, `replan`, `checkpoint`, `rollback`, `agent architecture`,
`execution surface`.
`broad work category`, `routing dimension`, `routing blocker`, `routing
indicator`, `architecture routing`, `context partitionability`.
`instruction admission`, `report_only_candidate`, `require_context`,
`not_admitted`, `legacy_unverified`, `worktree mismatch`, `worker_done`,
`resource settlement`.
`mode transition`, `mode promotion`, `mode demotion`, `revision fence`,
`transition path`, `requested mode`, `observed mode`, `session suspend`,
`session resume`.

## Unknowns And Conflicts

The common catalog can permit a pattern that a current runtime cannot activate.
Some runtimes also expose legacy worker budgets or capability profiles that do
not yet match these report-only operation profiles. Preserve that mismatch as
an explicit degraded or promotion decision rather than inferring support.

## Invalidation And Refresh

Refresh when the mode catalog, pre-route architecture vocabulary, capability
catalog, evidence policy, objective-change contract, checkpoint contract, or a
consumer adapter changes. Also refresh when the instruction-admission schema,
checker semantics, target-identity fields, completion signal, or settlement
model changes. Revalidate runtime parity before enforcement.

## Non-Authority Boundary

This procedure does not authorize workspace or external mutation, agent
dispatch, session control, commit, integration, publication, destructive
recovery, or acceptance. It cannot prove a workflow pattern or runtime profile
activated.

## Change History

- 2026-08-13: Revision v2 added report-only instruction execution admission,
  provenance, decision meanings, retrieval cues, and invalidation triggers.
- 2026-08-13: Established portable six-mode selection, context, architecture,
  reassessment, and recovery operation guidance.
- 2026-08-14: Related the mode procedure to the multi-dimensional routing and
  decision-indicator knowledge contract.
- 2026-08-16: Related operation selection to the deployment-independent,
  revision-fenced mode-transition procedure.
