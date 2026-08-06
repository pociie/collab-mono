# Governance Recovery Contract

## application port

`ImageGenerationGovernancePort.reconcileInterrupted` accepts only:

- exact operation ID;
- exact authorization ID;
- bounded recovery reason.

It returns the ledger-authoritative terminal settlement:

```text
released -> consumedUnits 0, settledMinorUnits 0
settled  -> persisted consumedUnits and computed settledMinorUnits
```

## ordering

For a stale authorized operation:

1. reconcile the transactional ledger;
2. receive its terminal settlement;
3. finalize the operation as cancelled with that settlement.

If the process stops after step 1, the next runtime repeats step 1
idempotently and completes step 3. The previous unsafe order—terminalizing the
operation without touching the ledger—is not used.

## fail-closed behavior

- no governance recovery port: operation remains non-terminal;
- unknown operation: operation remains non-terminal;
- mismatched authorization: operation remains non-terminal;
- active controller ID: excluded before reconciliation;
- already settled record: never rewritten as released.

## compatibility

The durable schema version is unchanged. The existing operation governance
projection already represents `authorized`, `settled`, and `released`.
