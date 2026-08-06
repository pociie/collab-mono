# Phase 22 Safety Review

## result

`accepted`

## checks

- Recovery uses only run-contained durable artifacts.
- No provider capability, start, edit, generation, or critic call is needed.
- Exact authorization identity is required.
- A settled record is immutable and remains billable evidence.
- A released record is an idempotent terminal replay.
- Unknown ledger state does not fabricate a release.
- The operation is terminalized only after ledger reconciliation succeeds.
- Current-runtime active operation IDs remain excluded.
- Source apply is unrelated and absent.

## residual

This slice does not correct the separate accounting rule that currently settles
planned candidate count rather than observed candidate starts. That is Phase 23.
Multi-process ownership leases remain outside the current model; the existing
timeout plus grace window is still the stale-owner boundary.
