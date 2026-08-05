# EM4 P2-B0 implementation report

## Result

The dormant owner-fact hardening slice is implemented and remains disconnected from the
production prompt-run lifecycle. The transition authorizer now accepts only three opaque,
process-local, one-shot proofs: a fresh derivation receipt, a reservation challenge, and
an exact run-set cancellation challenge.
No caller can supply prior mode, lifecycle state, check booleans, workspace material,
transition reason, evidence, budget, or seed material to that boundary.

This report does not authorize P2-B1 or P2-B2. Activation remains blocked until B2 creates
the successor orchestrator and the real run/cancellation owner can issue the third proof.

## Implemented boundary

- Added a bounded one-shot prepared-successor authority and a dormant owner that can mint
  only inside the actual `prepareContinuation(...).ready` branch. Its hidden material
  includes a distinct opaque generation because repeated continuations may reuse the same
  request ref.
- Added a bounded one-shot fresh-derivation authority that privately retains the
  validated successor seed, exact zero-grant workspace projection, factual reason,
  generation, correlation, and value-free evidence.
- Added continuation readiness that performs the owner calls synchronously in the order
  purpose, trusted selection, workstream, capability, workspace projection, posture, and
  Runtime execution-profile derivation before issuing a receipt. Ordinary observation and
  continuation now share this private derivation operation.
- Added a revision/reservation-bound challenge to the singleton binding registry. The
  registry supplies stored prior mode and active binding facts, prevents re-entrant
  evaluation, rejects asynchronous callbacks, and rechecks the same reservation after
  Runtime evaluation before minting a transition receipt.
- Reduced the authorizer input to `{ derivation, reservation, cancellation }`. The
  cancellation claimant must match the prepared generation/correlation and yields the
  exact successor orchestrator only after its synchronous pre/post check.
- Sealed the exact continuation correlation and successor orchestrator in the transition
  receipt, then revalidated them during consume so successor A proof cannot move successor
  B.
- Retained Agent Runtime as the only transition policy evaluator and now rejects returned
  reason/check facts that differ from owner-derived facts.
- Added private composition tokens/providers without adding a production lifecycle
  consumer. Existing observation remains the only opening-path shadow consumer.

## Preserved behavior

- No opening, submission, continuation, settlement, approval, handoff, cancellation,
  terminal, transport, or React call site invokes continuation readiness, reservation
  challenge issuance, transition authorization, or binding consumption.
- No public DTO, package entry, event, read model, trace, status, fixture, or React model
  carries the new opaque proofs or untrusted workspace root.
- Workspace projection remains zero-grant: `not_requested`, `unavailable`, or
  `present_untrusted`; a root is retained privately only for the last state and grants no
  workspace capability.
- No Gateway copy of Runtime mode, capability, budget, workspace, or reason-to-transition
  allow policy was introduced.

## Verification

- focused tests: 5 files, 80 tests passed;
- full Chat Gateway tests: 279 files, 910 tests passed;
- Chat Gateway typecheck: passed;
- Chat Gateway lint: passed;
- Chat Gateway build: passed;
- repository governance/documentation/plugin-runtime fitness: passed;
- touched-file Prettier check: passed;
- `git diff --check`: passed;
- public-surface search for fresh derivation, reservation challenge, continuation
  derivation, transition receipt, and successor seed carriers: no matches.

## Remaining activation blocker

Prepared-successor provenance is now enforced by a one-shot proof issued from the actual
ready branch. The remaining blocker is deliberately structural: no production run-set
cancellation claimant or transition authorizer provider exists. P2-B2 must issue the
cancellation challenge only after successor orchestrator creation, re-read the exact old
orchestrator, required sub-agent, and successor orchestrator from the run owner, bind them
to the same prepared generation/correlation, and perform pre/post cancellation checks.
Until that owner is independently accepted, the authorizer cannot be composed or called.
