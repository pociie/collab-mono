# Six-Mode Transition Governance Solution

## Current Status

- Consumer contract: `implemented; focused and repository validation passed`
- Runtime effect: `not selected`
- Deployment/canary work: `out of scope`
- Independent acceptance: `pending exact candidate`
- External delivery: `not requested`

## Selected Design

The correction introduces `ai-execution-mode-transition/v1` as a closed,
digest-bound report-only packet. The pure evaluator receives supplied JSON and
catalog bindings. A thin CLI adapter owns filesystem input and current catalog
loading. No provider or runtime dependency exists in the decision kernel.

The primary ladder uses canonical adjacent paths. A large requested promotion
is one state-machine macrostep whose path records each evidence boundary.
`session_control` uses explicit suspend/resume semantics. Source revisions are
fenced, hard blockers cannot be offset, and post-transition convergence
requires a separate observation.

## Problem Traceability

| Problem     | Change                                         | Verification                                          | Status      |
| ----------- | ---------------------------------------------- | ----------------------------------------------------- | ----------- |
| `P-SMT-001` | candidate-target semantics plus canonical path | all primary-mode pairs and skipped-path negative test | implemented |
| `P-SMT-002` | expected/observed source revision              | stale-revision test                                   | implemented |
| `P-SMT-003` | pre/post stages and observation                | missing, converged and divergent observation tests    | implemented |
| `P-SMT-004` | saved primary mode in session binding          | suspend/resume and wrong-target tests                 | implemented |
| `P-SMT-005` | explicit non-deployment scope                  | knowledge, roadmap, phase and owner docs              | implemented |

## Changed Contract Surfaces

- reusable transition knowledge with primary-source provenance;
- one selected single-phase execution plan;
- transition README, JSON Schema, pure evaluator, CLI and tests;
- mode and operation catalog contract refs and transition-policy invariants;
- central six-mode checker negative coverage;
- operation governance, project reference, workflow admission and registry
  integration.

## Compatibility

The six mode IDs, precedence, routing predicates, `transitionTargets`, command
families and authority effect remain unchanged. Existing targets are now
explicitly classified as reassessment candidates. Consumers that do not opt
into the new packet remain report-only and gain no transition verification.

## Validation Ledger

| Date       | Command                           | Result                                                                                      |
| ---------- | --------------------------------- | ------------------------------------------------------------------------------------------- |
| 2026-08-16 | mode-transition Node tests        | 15 tests passed, including all 25 primary-mode pairs                                        |
| 2026-08-16 | transition example CLI            | `report_only_transition_candidate`, no findings                                             |
| 2026-08-16 | central AI execution contract     | tests and repository check passed after catalog integration                                 |
| 2026-08-16 | phase-plan checker                | one selected phase, no findings                                                             |
| 2026-08-16 | artifact knowledge fitness        | 44 indexed pages; passed after one required-section correction                              |
| 2026-08-16 | strict loop-architecture check    | issues 0, warnings 0                                                                        |
| 2026-08-16 | `npm run fitness`                 | governance, documentation and plugin checks passed; Turbo reported no package fitness tasks |
| 2026-08-16 | JSON parse and `git diff --check` | passed                                                                                      |

## Decisions And Failure Behavior

- malformed or digest-drifted input: `invalid_transition_packet`;
- stale source: `stale_transition_request`;
- target/classification disagreement: `reclassification_required`;
- illegal path, blocker, self-authority: `transition_not_permitted`;
- missing/unknown guard: `require_context`;
- complete preflight: `report_only_transition_candidate`;
- missing/divergent observation: `transition_reconciliation_required`;
- converged newer observation: `transition_observed`.

Every decision remains non-authoritative.

## Residual Risk And Follow-Up Boundary

- Supplied relationship and authority claims are not authenticated.
- The CLI reads current local catalog files but does not observe a live mode.
- Runtime adoption needs a separately selected adapter/authority plan.
- Independent safety and architecture review remains required before this
  roadmap can close.
- No push, PR, deployment, canary or enforcement change is implied.
