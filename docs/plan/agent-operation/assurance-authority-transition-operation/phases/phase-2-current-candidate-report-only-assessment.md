# Phase 2 — Current-Candidate Report-Only Assessment

Document role: `phase_execution_contract`.

## Entry Gate

- Phase 1 implementation is committed as an immutable candidate;
- the candidate commit/tree and governing policy/evidence digests are known;
- current reviewer-qualification evidence is settled and readable.

## Owned Scope

- create a sanitized packet for the exact implementation candidate;
- reference actual qualification evidence and mark absent external receipts as
  pending or absent;
- run the evaluator and preserve the report;
- list all remaining gaps and the first exact wake condition.

## Completion Contract

- the report binds the committed candidate and produces no authority effect;
- no synthetic owner, issuer, eligibility, review, risk or effect receipt is
  used as actual evidence;
- all missing gates remain visible even though one first-action decision is
  selected;
- the evidence bundle is immutable and source-namespaced.

## Validation

Run the CLI on the settled packet and compare its candidate commit/tree with
Git. Confirm the expected actual result is a closed gate, not readiness.

## Retry, Replan And External Blockers

Reassess only when the candidate or an external evidence digest changes. An
unchanged external blocker closes equivalent task creation and retains one wake
condition.

## Successor And Rollback

Accepted report-only evidence selects Phase 3. Candidate drift invalidates the
packet and requires a successor evidence revision.
