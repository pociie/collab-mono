# Six-Mode Transition Governance Problem

## Metadata

- Status: `mitigation-in-progress`
- Observation date: `2026-08-16`
- Scope: `six-mode catalog transition and promotion semantics`
- Owner: `six-mode-transition-contract-owner`
- Selected plan: `docs/plan/agent-operation/six-mode-transition-governance/six-mode-transition-governance-roadmap.md`
- Evidence boundary: `tracked report-only catalogs, contracts, knowledge and deterministic tests`

## Summary

The repository defines six structural execution modes and a primary promotion
ladder, but it does not provide one executable evidence contract for a mode
change. `transitionTargets` can be read as effect edges even though they are
reassessment candidates. Requested, selected, effected and observed modes are
not bound in one revision-fenced packet. `session_control` can consequently be
misread as the strongest promotion level rather than an orthogonal branch.

This problem concerns engineering-work operating shape. Deployment, release
rollout, canary traffic and control-strength activation are excluded.

## Expected State

- Selection and transition are separate deterministic decisions.
- Promotion and demotion record every adjacent primary-ladder boundary.
- A stale source revision cannot transition.
- Hard blockers and unknown guards remain distinct.
- `session_control` saves and resumes one exact primary mode.
- A decision cannot stand in for effect authority or observed state.
- Existing six-mode catalog compatibility remains intact.

## Investigation Method And Evidence Boundary

The investigation compared current catalogs, governance, admission and project
operation documents with W3C SCXML, OASIS XACML, etcd transaction semantics,
RFC 8342 and industrial state-machine evidence. It inspected no transcript
body, credential, private reasoning, mutable runtime handle or live provider
state. External sources inform the reusable model but do not prove local
runtime adoption.

## Problems

### P-SMT-001 — Reassessment Targets Are Ambiguous

- Condition: a consumer treats a catalog `transitionTargets` entry as an
  atomic executable edge.
- Evidence: targets permit farther structural candidates while the catalog
  separately says promotion is adjacent.
- Impact: context, mutation, plan or authority boundaries can appear skipped.
- Cause: selection/reassessment and transition/effect share one vocabulary.
- Verification: catalog and checker must name candidate-target semantics and
  validate a canonical adjacent path.
- Disposition: `mitigated-by-candidate`.

### P-SMT-002 — No Source-Revision Fence

- Condition: two instructions classify or request a mode change from the same
  source observation.
- Impact: a later stale request can overwrite a newer operating decision.
- Cause: mode selection does not carry compare-and-set semantics.
- Verification: expected source revision mismatch has a distinct deterministic
  decision.
- Disposition: `mitigated-by-candidate`.

### P-SMT-003 — Decision And Observation Are Collapsed

- Condition: selection, admission or an effect receipt is presented as proof
  that the target mode is effective.
- Impact: false mode convergence and premature work execution.
- Cause: no requested/observed transition packet.
- Verification: post-transition evaluation requires a newer, target-matching,
  objective-bound observation.
- Disposition: `mitigated-by-candidate`.

### P-SMT-004 — Session Control Can Lose Its Suspended Mode

- Condition: a session action exits to a different primary mode without a
  separate reclassification.
- Impact: recovery changes work shape and authority implicitly.
- Cause: session control is represented beside primary modes without an exact
  history/resume contract.
- Verification: resume target must equal the saved primary mode.
- Disposition: `mitigated-by-candidate`.

### P-SMT-005 — Promotion Is Confused With Deployment Or Enforcement

- Condition: “promotion” is interpreted as release rollout, production
  exposure, or control-strength activation.
- Impact: unrelated evidence and authority models enter work-mode operation.
- Cause: one overloaded lifecycle term.
- Verification: knowledge, plan and contract explicitly exclude deployment and
  keep runtime enforcement separate.
- Disposition: `mitigated-by-candidate`.

## Unknowns And Conflicts

- No accepted runtime owner or provider adapter performs a live mode effect.
- No independent reviewer has accepted the candidate.
- The current catalog remains report-only; consumer adoption is not inferred.
- Authority appointment and live session observation remain outside this work.

## Acceptance Criteria

The consumer-scope mitigation is complete when the new contract, schema,
checker, tests, catalog integration, knowledge, plan and report pass focused
and repository validation for one exact candidate. Overall acceptance remains
pending until an independent reviewer accepts that candidate.
