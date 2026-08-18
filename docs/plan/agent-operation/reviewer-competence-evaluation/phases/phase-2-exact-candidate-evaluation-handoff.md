# Phase 2 — Exact-Candidate Evaluation And Handoff

Document role: `phase_execution_contract`.

## Entry Gate

- Phase 1 validation passes and the POC candidate is frozen;
- the prior work-coordination candidate commit/tree and Phase 4 evidence refs
  are known;
- no live reviewer qualification is inferred from existing profiles.

## Owned Scope

- classify safety and architecture impacts for the prior candidate;
- inventory whether actual reviewer runtime identity, assignment provenance,
  competence exercises, correlations and current issuer policy exist;
- evaluate available evidence without fabricating missing facts;
- produce a Phase 5 handoff that separates completed mechanism work from
  external decisions and runtime evidence still required.

## Completion Contract

- a settled report names implemented artifacts and validation results;
- current-candidate readiness states which competence inputs are present and
  missing for each lens;
- absence of runtime or authority evidence results in
  `competence_evidence_insufficient`, not a synthetic qualification;
- the Phase 5 gate remains closed until an authorized issuer consumes current,
  exact-subject competence assessments for two distinct reviewers.

## Validation

Re-run the POC evaluator against any current-candidate packet, then run the
repository documentation and architecture fitness ladder. Record digests and
the Git status/commit selected for handoff.

## Settlement And Successor

Settle the Orca terminal and worktree through the lifecycle checks. A complete
mechanism with missing external authority/runtime evidence is a bounded handoff,
not Phase 5 acceptance. The successor is actual reviewer assignment and
authority-policy adoption outside this implementation plan.
