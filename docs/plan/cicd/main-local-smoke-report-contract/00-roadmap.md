# Main Local Smoke Reporting Contract Roadmap

## Objective

Restore the post-merge `main-local-smoke` gate after pipeline 113 proved that
Reporting correctly rejects a local runtime without an explicit persistence and
security contract.

## Phase

- [Reporting Runtime Provisioning](phases/10-reporting-runtime-provisioning.md)

The phase is complete only when focused provisioning tests pass, Reporting is
healthy with the local target contract, and the repair PR receives successful
exact-head Woodpecker checks before merge.
