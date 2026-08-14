# Capacity And Scheduling

## Scheduling Model

Scheduling is a team forecast over several constrained lanes. It is not a
promise derived from one date and is never an individual productivity score.

| Axis               | What consumes it                               | Minimum admission evidence                  |
| ------------------ | ---------------------------------------------- | ------------------------------------------- |
| worker             | bounded implementation/document/decision work  | one available writer or executor slot       |
| independent review | categories requiring non-author validation     | eligible non-author person plus review slot |
| integration        | source delivery and integrate-and-deliver work | Integration Owner plus integration slot     |
| iteration estimate | planned relative work in a two-week window     | estimate no greater than remaining capacity |

The effective executable capacity is the smallest required lane, not the sum of
members, retained workers, or Issue assignees.

## Schedule Health

| Value                           | Meaning                                                       | Action                                  |
| ------------------------------- | ------------------------------------------------------------- | --------------------------------------- |
| `Unscheduled`                   | ready or requester-owned work is outside an iteration         | prioritize before committing a forecast |
| `Needs estimate`                | iteration selected without a relative estimate                | obtain estimate before `execute_now`    |
| `Over capacity`                 | estimate exceeds remaining iteration capacity                 | create or reuse a capacity-gap Issue    |
| `Iteration committed/no target` | capacity is reserved; no external coordination date is needed | valid internal forecast                 |
| `Forecast on track`             | iteration, estimate, capacity, and target agree               | monitor evidence and dependencies       |

`Target Date` remains optional. It expresses coordination or forecast, not
acceptance. `Iteration` is a two-week planning window by default and does not
replace a release or `main` promotion decision.

## Commitment Rules

- Commit only `Ready`, current `Exception`, or planner `execute_now` work to an
  iteration.
- Reserve review and integration capacity before accepting work that requires
  those lanes.
- Keep an explicit buffer for interrupts and recovery; do not allocate the
  entire theoretical member count.
- Limit WIP at the team and category level. Starting more work does not
  increase throughput when review or integration is the constraint.
- Reconcile unfinished work at iteration end. Record the reason and decide
  rollover, split, replan, or stop; never roll automatically.
- When a required role is vacant, create or reuse the staffing-gap Issue and
  keep the blocked item out of execution.

## Current Bootstrap

`@judangs` is the only current organization member and therefore the candidate
for compatible Steward, DRI, Contributor, Product, Integration, and Effect
roles. This does not create independent review capacity. Any category requiring
a Review Partner remains blocked unless an eligible non-author becomes
available or a separately governed exception is approved.

For the first manual pilot, start with one worker slot and one integration slot.
Treat review capacity as zero until an actual independent reviewer is recorded.
Adjust capacity only from observed queue time, WIP, completion, review, and
rollover evidence, not from nominal team membership.
