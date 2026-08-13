# Option O6: Project-Owned Atomic Worker-Start Wrapper

## Status And Selection Trigger

- Status: `not-selected; feasibility-unknown`.
- Target level: L7 project-owned guarantee.
- Select when correctness requires the selected worktree/context/instruction to
  remain bound through worker start and public primitives may support a lease,
  compare-and-set or transaction boundary.

## Outcome

Provide one project-owned operation that acquires/validates a target lease,
binds the active context and instruction digest, starts the worker exactly
within the documented boundary, and returns a reconstructable receipt or an
explicit unknown result.

## Entry Gate And Owners

- exact atomicity property and prohibited races written as tests;
- public Orca/Git/runtime primitives and version support verified;
- lease/transaction state owner and canonical store selected;
- recovery, fencing, expiry and duplicate start semantics defined;
- instruction/context digest source and worker-start authority named;
- product liaison confirms which guarantee remains external.

## Implementation Slices

1. Run a read-only feasibility spike against official/public surfaces; record
   whether a true lease/CAS/fencing primitive exists.
2. If feasible, define domain language for target binding, lease, fence,
   instruction digest, start receipt and unknown outcome.
3. Implement application ports/use case independently of Orca/CLI adapters.
4. Implement canonical lease/store and adapters, then wire in composition.
5. Add expiry, crash recovery, fencing and duplicate dispatch protection.
6. Integrate in shadow/canary mode with explicit fallback and telemetry.

## Acceptance And Telemetry

- target/HEAD/context change between validation and start, lease theft/expiry,
  concurrent starters, crash at every boundary, duplicate response and unknown
  start fixtures;
- prove the stated property under the chosen store and public surface; if it
  cannot be proved, mark the option infeasible rather than relabeling a
  verify-act sequence atomic;
- measure contention, expired lease, fenced start, duplicate/unknown start,
  recovery and latency;
- independent architecture/runtime review.

## Rollback, Settlement And Replan

Stop new acquisitions, settle or expire each lease under policy, reconcile
unknown starts and return to advisory verification. Preserve fenced/unknown
receipts. If the provider operation cannot participate in the required
boundary, reject O6 and route to O7 or weaken the requested guarantee through
an explicit owner decision.

## Non-Scope And Successor Decision

No claim about durable completion delivery; combine with O4/O5 only through a
separate integration plan. O7 is selected when only product behavior can close
the race.
