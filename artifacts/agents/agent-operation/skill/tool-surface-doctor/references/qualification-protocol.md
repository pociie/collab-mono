# Qualification Protocol

## Documentation Packet

For each provider adapter, maintain eight sections: identity, capability
mapping, readiness model, deadline/retry, evidence/retention, failure
normalization, fallback, and validation/promotion. Provider-specific exact
commands belong in the current owner guide or scoped provider reference, not in
the common contract.

## Lifecycle Order

```text
process_started -> session_reported -> protocol_initialized
  -> capabilities_negotiated -> agent_ready -> input_accepted
  -> task_acknowledged -> executing -> output_verified
  -> completion_observed -> dispatch_closed -> evidence_archived
  -> resource_released
```

Every stage is independently `verified`, `failed`, `unknown`, or
`not_applicable`. Later evidence cannot synthesize an earlier transition.

## Evidence Procedure

1. Freeze adapter revision, installed version, target class, required stages
   and observation time.
2. Collect raw evidence privately under an explicit retention policy.
3. Project only sanitized refs and normalized outcomes.
4. Bind failed and unknown stages to a common failure category and provider
   detail code.
5. Record coordinator/provider/worker/external stop provenance and
   confirmed/suspected/unproven root cause.
6. Capture required result material before release and verify the archive as a
   separate stage.
7. Run the contract checker and the internal doctor evaluator; investigate any
   disagreement instead of selecting the favorable result.
8. Submit the record to the separate capability/activation owner or choose the
   declared fail-closed fallback.

## Privacy

Portable records exclude provider payloads, prompt or transcript bodies,
private reasoning, credentials, secret-shaped values, absolute local paths,
runtime handles and replayable approvals. Exact local evidence may be retained
privately, but its existence does not make the portable claim true unless the
projection cites an observed outcome.

## Authority

The protocol, doctor, checker and qualification record are report-only. They
perform no provider call beyond the doctor's closed read-only inventory, no
runtime or Git mutation, no assignment, no phase transition, no acceptance,
and no settlement.
