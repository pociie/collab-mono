# Work Objective Change Propagation Hook

## Trigger

Run after Active Work Change Impact Review accepts a revision that affects an
active or accepted assignment. Reapply before dependent fan-in whenever the
objective revision, target HEAD, assignment binding, governing digest, delivery
state, or acknowledgement changes.

## Procedure

1. Verify the accepted impact review and any required current human decision.
2. Publish one next objective and plan revision under the declared owner.
3. Resolve affected assignments and architecture-specific propagation from
   paths, semantic domains, dependencies, contracts, validation, contribution
   validity, and external effects.
4. Create one `work-objective-change/v1` envelope and one idempotent message per
   affected assignment.
5. Select a compatible `message_deliver` adapter. If none exists, record
   `delivery_unknown`; do not use unbounded terminal injection as fallback.
6. Record delivery receipts separately from owner acknowledgements.
7. Reject stale, mismatched, duplicate-effect, or unauthorized responses. A
   duplicate message may reuse the prior receipt without replaying an effect.
8. Apply checkpoint, replan, fence, revalidation, supersession, and assignment
   rebinding only through their existing lifecycle owners.
9. Recompute convergence. Keep dependent Dispatch and integration fan-in fenced
   until every required assignment is current and lifecycle effects are proven.
10. Preserve the envelope digest and receipts in work tracking and semantic
    contribution reconciliation.

## Delivery And Acknowledgement

Delivery proves only that the selected transport produced a receipt.
Acknowledgement proves only that the current assignment owner observed and
classified the revision. Neither fact publishes a plan, transfers authority,
mutates a Task, or integrates source.

## Provider Adapter Notes

An Orca adapter should address the current Dispatch or supervised worker with a
structured message and retain Run/Task/Dispatch refs as opaque evidence. Other
transports may use a durable queue, coordinator mailbox, or manual accepted
handoff. The common output and authority rules remain identical.

## Output

Record objective and plan revisions, affected assignments, architecture
pattern, message and adapter refs, delivery and acknowledgement receipts,
missing or stale recipients, lifecycle application refs, convergence state,
and residual risks. Do not record raw prompts, private reasoning, credentials,
or unrestricted terminal output.
