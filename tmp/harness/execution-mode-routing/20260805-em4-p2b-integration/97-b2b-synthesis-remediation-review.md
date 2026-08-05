# EM4 P2-B2-B synthesis remediation review

## Decision

`PASS-B2B-SYNTHESIS-REMEDIATION`

The latest `95-b2b-preflight-synthesis.md` closes the fresh-proof/cancellation handoff gap without
adding a public carrier or circular owner dependency.

## Cross-check

- `prepareContinuation(command)` remains a single effective call in
  `ChatPromptWorkflowService`; the prepared owner accepts that exact ready object and does not
  materialize a second value-equal request.
- Fresh readiness claims the prepared receipt once. Inside that one claim it observes the exact
  opaque generation, exact-compares the claimed material against the coordinator-held expected
  canonical correlation, issues the fresh receipt, and returns only frozen
  `{ receipt, generation }`.
- The prepared owner constructs the complete immutable correlation once from the exact lifetime
  claim and actual ready request, returns it with the prepared proof, and the coordinator retains
  that owner-produced value. Fresh readiness does not reconstruct it from command/request/run
  values. Copies made inside proof authorities are validation-owned frozen records, not a second
  public or value-recovery owner.
- After successor persistence, the coordinator therefore has the exact persisted successor,
  opaque generation, derivation receipt, and owner-produced correlation needed to issue the
  cancellation challenge before calling the unchanged authorizer. The authorizer later claims the
  derivation receipt and reveals the same generation/correlation for cancellation-claimant exact
  comparison. This removes the former issue-before-derivation-claim circularity.
- The composition dependency direction is acyclic: independent prepared/fresh authorities and the
  lifetime owner feed readiness/prepared ownership; those feed the coordinator; workflow consumers
  depend on the coordinator. The dormant cancellation authority depends only on the narrow
  read-only run-store view. Neither owner depends back on a workflow consumer or coordinator.
- Carrier, receipt, generation, correlation, challenge, reservation, handle, revision, expiry,
  seed, and cancellation facts remain Gateway-private. No request, command, run, event, trace,
  reply, inspection, React value, public inbound contract, or package export is changed.
- B2-B keeps cancellation issuance, transition-authorizer construction/invocation, `consume()`,
  and attempt transfer dormant. Their persisted-successor handoff is specified for B2-C only.

The ordered B2-B1/B2-B2/B2-B3 gates, atomic reserve/suppression activation, and immediate return
conditions remain intact. This review authorizes B2-B1 only; it is not a B2-B implementation or
B2-C activation decision.
