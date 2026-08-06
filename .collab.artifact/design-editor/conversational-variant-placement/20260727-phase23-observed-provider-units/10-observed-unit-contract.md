# Observed Provider Unit Contract

## unit definition

One generation unit is one candidate observed as started in one provider
dispatch round.

- duplicate start/success/failure events for the same candidate in the same
  round count once;
- the same candidate dispatched in a bounded regeneration round counts again;
- success or failure without an explicit start counts as an implicit start;
- accepted, completed, cancelled, or stream termination without a candidate
  event counts zero.

This is a provider-neutral application contract. It does not infer
provider-specific HTTP retry billing.

## lifecycle

```text
authorize(maxCandidates)
  -> durable generating(observed=0)
  -> initial provider projection(observed=N)
  -> optional regeneration projection(observed=M)
  -> settle(N + M)
  -> durable terminal governance/metrics(N + M)
```

## replay

A terminal operation is returned from the operation store before capability,
provider start, or governance settlement. It cannot consume another unit.
