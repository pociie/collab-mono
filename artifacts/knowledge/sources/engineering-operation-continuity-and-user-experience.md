# Engineering Operation Continuity And User Experience

## Knowledge Identity

- Knowledge ID: `knowledge:source:engineering-operation-continuity-user-experience`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `prompt-driven engineering continuity across sessions and linked worktrees`
- Owners: `Loop Architecture and agent-operation knowledge owners`
- Tags: `session, worktree, memory, handoff, durable execution, elicitation, progress, cancel, settlement`
- Last reviewed: `2026-08-27`
- Review cadence: `90 days or on Git worktree, session, Workflow, memory, A2A, or interaction-policy change`
- Content revision: `engineering-operation-continuity-user-experience/v1`
- Reuse role: `portable constraints for Loops, Workflow composition, Components, and evaluations`

## Summary

An engineering user experiences one continuous request even when execution
crosses model turns, sessions, agents, terminals, or child worktrees. The
framework must not pretend those surfaces share one implicit state. It must
preserve separate identities, carry source-namespaced evidence through an
accepted handoff, expose progress and holds, distinguish decline from cancel,
and converge only after work and resources settle.

Git, a conversation session, an agent task, and a durable Workflow execution
are different state machines. A high-level Loop Architecture Component may
deterministically select the Loops and interaction obligations required by a
normalized situation. The Workflow owns their order and convergence. Runtime
adapters own observation, persistence, delivery, and effects.

## Scope And Applicability

Apply this knowledge when an Engineering Workset task spans successor sessions,
shared or child worktrees, explicit handoffs, durable Workflow continuation,
interactive clarification, cancellation, recovery, or terminal settlement. Use
it to design evaluation situations and observable obligations, not to infer
live session identity, transfer a writer claim, merge runtime memory, approve a
result, or operate a product runtime adapter.

## Source Findings

### Linked worktrees are not sessions or ownership

The official [Git worktree documentation](https://git-scm.com/docs/git-worktree)
defines a main worktree and linked worktrees that share repository metadata
while retaining separate per-worktree state such as `HEAD` and index. Its
stable machine interface is porcelain output, including NUL-delimited form;
lock, prune, remove, and repair have distinct lifecycle semantics.

Local inference: worktree path, branch, or clean status cannot identify an
active session, prove ownership, transfer a writer claim, or settle work.
Observation must preserve full repository/worktree identity and current HEAD,
then join it with separate session, assignment, claim, and settlement evidence.

### Session memory and handoff are explicit choices

The official OpenAI Agents SDK
[sessions guide](https://openai.github.io/openai-agents-python/sessions/)
describes client-managed session history separately from server-managed
continuation and warns against combining both mechanisms in one run. Its
[handoff guide](https://openai.github.io/openai-agents-python/handoffs/)
uses an explicit target and supports typed handoff input and history filtering.
The [tracing guide](https://openai.github.io/openai-agents-python/tracing/)
separates trace and group identifiers and provides controls for sensitive data.

Local inference: one canonical continuation mechanism must be chosen for a
session. Cross-session or cross-worktree continuation requires an accepted,
digest-bound capsule; it must not merge peer runtime memory or persist raw
prompt bodies, transcripts, private reasoning, credentials, or runtime handles.

### User input has more than success and failure

The MCP [elicitation specification](https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation)
defines schema-validated interaction and distinguishes accept, decline, and
cancel. It requires clients to respect privacy and leaves presentation to the
implementation.

Local inference: a clarification request must state the missing decision and
minimum fields, preserve decline and cancel as different outcomes, and avoid
repeatedly asking for facts that can be safely discovered. A report-only
Component emits obligations and reason codes; an interaction adapter presents
them and records the response.

### Durable execution requires replayable evidence

Temporal's official [Workflow Execution documentation](https://docs.temporal.io/workflow-execution)
and [documentation source](https://github.com/temporalio/documentation/blob/main/docs/encyclopedia/workflow/workflow-execution/workflow-execution.mdx)
describe durable Workflow state reconstructed through Event History and the
continuation of long executions as bounded chains.

Local inference: resumability requires immutable input revisions, append-only
transition evidence, stable reason codes, and deterministic replay of the
source-managed decision kernel. Filesystem presence, an agent message, or a UI
status alone is not a recovery cursor.

### Distributed task states do not grant authority

The official [A2A specification](https://a2a-protocol.org/dev/specification/)
defines stateful tasks with context identity, status and artifact updates,
streaming or notification, and states such as input-required and
auth-required. Protocol state does not itself grant local authorization.

Local inference: submitted, working, input-required, auth-required, failed,
canceled, or unknown observations must remain distinct. An adapter-authenticated
event can wake reconciliation but cannot prove acceptance, transfer ownership,
or settle a resource.

### Human control is an operational quality property

The NIST [AI Risk Management Framework Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
calls for documented roles and responsibilities, transparency and
accountability evaluation, and mechanisms to collect and respond to end-user
feedback, problems, and appeals.

Local inference: user experience evaluation must cover acknowledgement,
progress visibility, understandable holds, bounded clarification, cancel,
resume, conflict disclosure, feedback, and correction—not only task accuracy.

## Required Engineering Invariants

- Session, worktree, branch, assignment, Workflow execution, and resource claim
  have separate identities and transitions.
- One worktree has one active runtime memory root; peer evidence crosses a
  boundary only through a source-namespaced accepted handoff or projection.
- Material unknown or conflicting facts produce `require_context` or `hold`,
  never an optimistic execution path.
- Interaction distinguishes accept, decline, cancel, no response, and adapter
  failure; all remain recoverable observations.
- Background or disconnected work has an acknowledgement, progress cursor,
  next check or wake condition, cancel route, and final settlement disclosure.
- A repeated unchanged blocker fingerprint does not create equivalent work.
- Workflow order, joins, conditional branches, and convergence live in the
  Workflow artifact; Loops own local lifecycle; Components own decisions.
- Component outputs are report-only. They grant no ownership, phase,
  capability, approval, acceptance, publication, or external effect.
- Runtime promotion requires adapter delivery evidence, replay evidence,
  representative user-journey evaluation, and explicit owner acceptance.

## User-Journey Evaluation Matrix

| Situation                         | Required visible behavior                                 | Unsafe shortcut                                |
| --------------------------------- | --------------------------------------------------------- | ---------------------------------------------- |
| first session, one worktree       | acknowledge scope, discover context, select Workflow      | infer all facts from prompt text               |
| successor session, same worktree  | show resume source/cursor and stale facts                 | treat files or branch as accepted handoff      |
| two child worktrees               | show owner/claim/HEAD and settlement per resource         | infer ownership from path or Orca lineage      |
| divergent peer memory             | retain both source namespaces and request selection       | merge or choose newest file                    |
| reusable Artifact requested       | show discovery candidates and admission evidence          | silently use a semantically similar file       |
| no material progress              | report stable fingerprint, hold cause, and replan trigger | create equivalent tasks or emit heartbeat only |
| user declines or cancels          | preserve distinct terminal observation and settlement     | coerce both to failure or approval             |
| disconnected/background execution | expose durable cursor and cancel/resume route             | rely on transient terminal or chat state       |

## Knowledge Claims

| Claim ID                                    | Kind      | Statement                                                                                                                        | Confidence  | Source refs                                                                             |
| ------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `claim:continuity:identity-separation`      | inference | Worktree, session, task, Workflow execution, and claim identities must be joined explicitly rather than collapsed.               | high        | `source:git:worktree`, `source:a2a:specification`, `source:temporal:workflow-execution` |
| `claim:continuity:accepted-handoff`         | inference | Cross-session continuation requires an explicit target, filtered source-namespaced context, and accepted handoff.                | high        | `source:openai:sessions`, `source:openai:handoffs`                                      |
| `claim:continuity:interaction-outcomes`     | inference | Accept, decline, cancel, no response, and transport failure are distinct observations.                                           | high        | `source:mcp:elicitation`                                                                |
| `claim:continuity:replayable-cursor`        | inference | Durable resume requires event- or receipt-backed replay; file presence and UI status cannot serve as the sole cursor.            | high        | `source:temporal:workflow-execution`                                                    |
| `claim:continuity:task-state-non-authority` | inference | Distributed task status or auth-required state cannot grant local effect or acceptance authority.                                | high        | `source:a2a:specification`                                                              |
| `claim:continuity:ux-is-control`            | inference | Progress, hold, correction, feedback, appeal, cancel, and resume are control-plane quality criteria, not decorative UI concerns. | medium-high | `source:nist:ai-rmf-core`, `source:mcp:elicitation`                                     |

## Sources And Provenance

| Source ID                            | Authority        | Locator                                                                                                      | Observation                            | Supports                                     | Limitations                                              |
| ------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------- | -------------------------------------------- | -------------------------------------------------------- |
| `source:git:worktree`                | primary-external | [Git worktree documentation](https://git-scm.com/docs/git-worktree)                                          | official docs observed 2026-08-27      | linked worktree identity and lifecycle       | does not define sessions or ownership                    |
| `source:openai:sessions`             | primary-external | [OpenAI Agents SDK sessions](https://openai.github.io/openai-agents-python/sessions/)                        | official docs observed 2026-08-27      | session memory mechanism separation          | provider SDK is not repository authority                 |
| `source:openai:handoffs`             | primary-external | [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)                        | official docs observed 2026-08-27      | explicit target and filtering                | provider-specific runtime mechanism                      |
| `source:openai:tracing`              | primary-external | [OpenAI Agents SDK tracing](https://openai.github.io/openai-agents-python/tracing/)                          | official docs observed 2026-08-27      | trace/group identity and privacy controls    | tracing is not acceptance or settlement                  |
| `source:mcp:elicitation`             | primary-external | [MCP elicitation specification](https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation) | protocol spec observed 2026-08-27      | typed request and accept/decline/cancel      | presentation and authority are implementation-owned      |
| `source:temporal:workflow-execution` | primary-external | [Temporal Workflow Execution](https://docs.temporal.io/workflow-execution)                                   | official docs observed 2026-08-27      | durable state, history, replay, continuation | local system does not run Temporal by implication        |
| `source:a2a:specification`           | primary-external | [A2A specification](https://a2a-protocol.org/dev/specification/)                                             | official spec observed 2026-08-27      | task/context state and updates               | adapter authenticity and local authority remain separate |
| `source:nist:ai-rmf-core`            | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                  | official framework observed 2026-08-27 | roles, transparency, feedback, appeal        | risk framework is not an executable local contract       |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `Loop Architecture implementation owner`
- Method: `primary-source comparison, local responsibility mapping, negative-authority review, and representative-situation derivation`
- Residual uncertainty: `runtime adapters, real interruption recovery, interaction presentation, latency, and cross-worktree settlement require operational evidence`

## Unknowns And Conflicts

The sources describe different layers and do not prescribe one local Workflow.
Provider sessions may differ in storage and continuation semantics. Worktree
control-plane projections may be stale. The local mapping is therefore a set of
portable constraints, not proof of runtime adoption or user acceptance.

## Relationships

- `knowledge:operation:agentic-workspace-runtime-memory`
- `knowledge:operation:worktree-multi-session-request-coordination`
- `knowledge:operation:reusable-artifact-lifecycle-capability-admission`
- `knowledge:source:agent-workflow-orchestration-transition-reallocation`
- [Loop Architecture artifact composition](../../../docs/architecture/loop-architecture-artifact-composition.md)

## Retrieval Cues

`multiple sessions same worktree`, `child worktree coordination`, `resume`,
`memory divergence`, `artifact reuse user experience`, `progress hold cancel`,
`durable engineering workflow`, `settlement disclosure`.

## Invalidation And Refresh

Refresh when Git worktree semantics, MCP elicitation outcomes, OpenAI session or
handoff semantics, A2A task states, Workflow/Loop schemas, runtime memory roots,
or local settlement and user-interaction policies change.

## Non-Authority Boundary

This page cannot resume a session, read peer memory contents, claim a worktree,
dispatch an agent, activate a Workflow, present a prompt, authorize an effect,
accept a result, publish knowledge, or declare work settled.

## Change History

- 2026-08-27: Established source-grounded continuity and user-experience
  constraints for sessions, linked worktrees, memory, interaction, replay, and
  settlement.
