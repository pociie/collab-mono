# Session Handoff Hook

## Purpose

Use this hook when the current session must pass unfinished work to a new chat
or runtime session. It applies the
[Session Handoff And Resume Contract](../package/session-handoff-resume-contract.md)
after a normal [Session Checkpoint](./session-checkpoint.md).

## Seal And Offer

1. Pause new mutation and identify the explicit source work session.
2. Reconcile canonical event offset and projection revision.
3. Capture one fresh checkpoint and immutable workspace/source digests.
4. Classify accepted outputs, pending attempts, uncertain external outcomes,
   blockers, human gates, next actions, budgets, and stop conditions.
5. List exact active claims and a disposition for each claim.
6. Store exposed narrative, prompt, or reasoning evidence as managed content
   refs with classification and retention; record unavailable hidden reasoning
   as availability only.
7. Record provider and Orca refs as optional non-authoritative evidence.
8. Canonically serialize and digest the capsule, then seal it.
9. Offer the digest and capsule ref to the intended new session.
10. Keep the source session and its claims active until exact acceptance and
    transfer settlement are durable.

## Stop Conditions

Do not offer a resumable capsule when canonical/projection state diverges,
ownership is ambiguous, an external outcome is unknown, freshness cannot be
bounded, required managed content violates policy, or a human gate lacks an
owner. Use lifecycle reconciliation or checkpoint recovery first.

## Report

Record handoff id and mode, capsule and digest refs, source checkpoint and
cursor, expiry, pending and settled work, claim dispositions, content evidence
availability, external control-plane refs, unresolved gates, and the exact
condition that permits the source session to stop.
