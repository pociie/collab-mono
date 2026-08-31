# Cycle 04 — Child-Worktree Coordination

## Input fingerprint

Cycles 01–03 plus shared-worktree coordination and settlement contracts.

## Change

Expose typed ownership, writer claim, generation fence, branch/HEAD, settlement,
and handoff ports without deriving authority from worktree or branch topology.

## Acceptance

Concurrent writers, dirty integration checkout, stale claim, settled handoff,
and read-only review have deterministic, user-visible outcomes.

## Validation and handoff

Validate single writer, multiple child worktrees, stale fence, and conflict cases.
