# Handoff Protocol

## Source Session

Produce one immutable capsule from a reconciled checkpoint. Keep it small by
using immutable refs for large outputs, prompts, rationale, exposed reasoning,
and lifecycle narrative. Record both accepted work and unfinished attempt
lineage. Declare how every claim will be settled.

Do not stop merely because the capsule was sent. Stop only after a distinct
target has accepted the exact digest and the source-side release or transfer
receipts required by the selected mode have been recorded.

## Target Session

Treat all capsule statements as claims to verify. Recompute the digest, inspect
freshness and lifecycle state, bind a distinct target session, and accept all
claim dispositions atomically or reject them. Create a new attempt only for an
unfinished logical task and link it to the prior attempt.

## Control-Plane Mapping

Canonical handoff refs are independent of the execution product.

| Canonical concept     | Orca example                      | Authority                             |
| --------------------- | --------------------------------- | ------------------------------------- |
| target work session   | new Orca chat/worktree session    | canonical only after lifecycle record |
| supervised assignment | Run + Task + Dispatch             | external evidence                     |
| full transfer         | new worktree/session prompt       | external evidence                     |
| worker outcome        | `worker_done`                     | evidence only                         |
| retry attempt         | `worker-start --retry-of` lineage | evidence linked to canonical attempt  |

An unknown mutation result must be inspected before retry. A duplicated message
or replayed request must resolve idempotently to the same handoff/digest result.

## Resume Decision

The target resumes only when the checker observes an accepted exact digest, a
newer recovery epoch, all required readiness checks, all ordered operation
receipts, complete claim acceptance, no settled-task retry, and no unresolved
human gate.
