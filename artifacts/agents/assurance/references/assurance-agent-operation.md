# Assurance Agent Operation

## Ordered DAG

Operate the assurance chain as five decision responsibilities:

```text
knowledge verification
        |
reviewer eligibility issuance
        |
   +----+----+
   |         |
safety   architecture
review      review
   |         |
   +----+----+
        |
bounded governance decision
```

The orchestrator creates Tasks, records Dispatch provenance, waits for terminal
lifecycle events and opens the next decision gate only after the required
receipts validate. A `worker_done` event means only that a worker stopped with
an output; it never means the output is correct, the reviewer is qualified, the
phase is accepted or residual risk is accepted.

## Runtime Binding

Every assignment records its reusable profile ref, exact candidate and policy
digests, responsibility class, authority mode, output contract, runtime
identity, assignment ref, task ref and dispatch ref. Runtime identity and
assignment provenance must be captured from the actual execution surface.

The implementation owner cannot occupy any assurance assignment. The issuer
cannot be either reviewer. Safety and architecture reviewers must be distinct.
If relationship or correlation evidence is unknown, the gate remains closed.

Before eligibility issuance, materialize an exact-subject competence packet
using the scope-aware objective catalog. Model reasoning may select applicable
impact goals, create scenarios and explain findings; the contract checker
verifies minimum goal/method coverage, bindings, freshness, relationships,
correlations and non-authority effects. Preserve conclusion summaries and
evidence, not prompt bodies, transcripts or private reasoning.

Do not use that packet as the only qualification record. Resolve the current
[reviewer qualification operation](../../../knowledge/governance/reviewer-runtime-qualification-and-pair-admission.md)
in this order:

1. bind reusable, evaluator-observed lens/method calibration in
   `reviewer-baseline-competence/v1`;
2. capture one actual runtime, Task, Dispatch, acknowledgement, exact subject,
   method/scenario execution, relationship evidence, and output in
   `reviewer-assignment-observation/v1`;
3. compare the safety and architecture observations through
   `reviewer-pair-admission/v1`, including partially shared inputs;
4. request eligibility only after the pair is structurally ready and a current
   external policy owner-to-issuer delegation is verified.

The Orchestrator may observe and route lifecycle provenance, but it cannot fill
an absent runtime, relationship, correlation, policy, or delegation fact. A
local `ready_for_eligibility_issuance` result is an issuer handoff only.

## Settlement

Keep mutable claims and task state in `.collab/memory`. After all assignments
settle, publish sanitized receipts to a source-namespaced
`.collab/artifacts/<work-id>/<run-id>/` bundle. Revisions create successor
receipts; never edit an accepted receipt in place.

The machine checker determines structural readiness only. An external authority
source establishes whether the issuer or governance delegate was entitled to
act, and the consumer decides which authority source it trusts.
