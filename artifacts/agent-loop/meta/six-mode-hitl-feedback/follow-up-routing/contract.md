# Six-Mode Follow-Up Loop Routing Contract

## Purpose

`six-mode-follow-up-loop-routing/v1` is the provider-neutral, report-only
decision record that classifies why a completed work loop might need another
loop and whether the six-mode HITL feedback operation is an eligible candidate.
It separates loop-purpose classification from the six execution modes, agent
architecture selection, plan readiness, authority, and acceptance.

The router consumes one exact, valid generic
`engineering-rubric-assessment/v1` whose follow-up-necessity outcome is
`eligible_for_separate_selection`. A missing, stale, invalid, blocked,
`require_context`, or `not_due` assessment returns `require_context`; the
router cannot repair or override that prerequisite.

The deterministic checker binds the generic definition, profile, assessment,
and assessor prompt contract to their repository bytes and verifies that the
assessment carries the same definition/profile/prompt projection. A re-sealed
router example with any stale ref or digest is rejected as cross-contract
drift.

The router never activates a successor. It may recommend the registered
six-mode HITL feedback loop and its planned roadmap, but the source loop keeps
`successorActivation: none`. A separate digest-bound plan-selection decision
and minimal or guarded readiness must occur before Phase 10 can become ready.

## Package Layout

```text
six-mode-follow-up-loop-routing-contract/
  README.md
  schemas/six-mode-follow-up-loop-routing.schema.json
  vocabularies/follow-up-loop-goal-policy.json
  examples/six-mode-follow-up-loop-routing.example.json
  scripts/check_six_mode_follow_up_loop_routing.cjs
  scripts/test_check_six_mode_follow_up_loop_routing.cjs
```

## Responsibility Boundary

| Owner                | Owns                                                                                    | Does not own                                                    |
| -------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| source-loop owner    | objective, exact result, acceptance, completion, and limitations                        | follow-up selection                                             |
| settlement owners    | contribution, worktree, worker, claim, effect, and descendant settlement facts          | semantic improvement need                                       |
| gap curator          | gap identity, owner class, discoverability, materiality, and expected candidate surface | user intent or policy values                                    |
| follow-up router     | deterministic report-only outcome and reason codes                                      | plan selection, question delivery, dispatch, or source mutation |
| human decision owner | material policy and separate plan-selection decisions                                   | deterministic evidence or safety waiver                         |
| plan readiness owner | exact selected plan/phase readiness                                                     | source-loop completion or candidate acceptance                  |

## Goal Classification

The catalog defines eight follow-up goal classes:

- `mode_routing_quality`;
- `higher_mode_context_resolution`;
- `authority_adversarial_safety`;
- `architecture_pattern_qualification`;
- `semantic_metamorphic_stability`;
- `sanitized_replay_coverage`;
- `accepted_outcome_calibration`;
- `loop_contract_improvement`.

A run declares one primary goal and may retain impacted goals. Goal classes say
why the follow-up exists. The six execution modes say how selected work is
structured. Agent patterns say how distinct responsibilities cooperate. None
of these classifications grants authority or proves activation.

## Routing Precedence

The checker derives one closed outcome in this order:

1. `require_context` when the exact generic rubric assessment is absent,
   invalid, or not eligible for separate selection;
2. `hold_predecessor` when the source loop is not completed;
3. `hold_settlement` when acceptance or settlement is incomplete;
4. `use_declared_successor` when the source loop already names its direct
   successor;
5. `separate_runtime_plan` for product/runtime or live-adoption work;
6. `no_follow_up` when no gap remains;
7. `block_safety` for a non-compensatory safety gap;
8. `stop_unchanged_fingerprint` when every gap is already terminal without a
   material evidence change;
9. `investigate_technical_gap` when a locally discoverable fact remains;
10. `await_external_evidence` when required external evidence is unavailable;
11. `require_material_hitl` for policy values or material replanning;
12. `select_hitl_feedback_loop` for bounded, privacy-ready, user-owned gaps
    that map to a new candidate surface;
13. `require_context` for any remaining unresolved classification.

Technical and external evidence routes precede user feedback so the user is
not asked to rediscover repository, lifecycle, capability, delivery, or
settlement facts. Safety and runtime fences cannot be offset by feedback value.

## Selection Boundary

`select_hitl_feedback_loop` means only that the reusable loop and plan are the
smallest compatible follow-up candidate. Before work starts, bind:

- the exact routing record and digest;
- the exact generic rubric definition, profile, assessment, and assessor prompt
  contract digests;
- a separate current plan-selection decision;
- the planned roadmap and Phase 10 digests;
- source-loop completion and all settlement receipts;
- minimal or guarded readiness;
- exact writer ownership and scope preflight.

The routing record always carries `successorActivation: none` and an empty
allowed-task list. It cannot create a question, Task, Dispatch, worktree,
candidate, acceptance decision, or runtime effect.

## Evidence And Privacy

Tracked routing evidence may contain only sanitized IDs, classes, refs,
digests, closed reason codes, and limitations. Raw prompts, questions, answers,
transcripts, private reasoning, credentials, identities, absolute local paths,
runtime handles, and replayable authority are prohibited.

Mutable completion, selection, assignment, and phase state remains in the
owning `.collab/memory/**` namespace. This package defines reusable source
contracts only.

## Validation

```sh
node artifacts/agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/scripts/test_check_six_mode_follow_up_loop_routing.cjs
node artifacts/agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/scripts/check_six_mode_follow_up_loop_routing.cjs \
  --input artifacts/agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/examples/six-mode-follow-up-loop-routing.example.json \
  --pretty
```

The checker proves schema shape, goal vocabulary, deterministic precedence,
selection fencing, privacy, metamorphic order invariance, and canonical digest
integrity. It cannot prove source facts, user ownership, outcome correctness,
plan selection, readiness, execution, acceptance, or settlement.

## Related Contracts

- [Engineering Decision Rubric Contract](../../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Six-Mode HITL Feedback Contract](../contract.md)
- [Six-Mode Offline Evaluation Contract](../../../assessment/engineering-evaluation/six-mode-offline-evaluation/contract.md)
- [Active Work Change Impact Contract](../../../work/active-work-change-impact/change-impact-contract.md)
- [Harness Phase Contract](../../../work/issue-worktree-orchestration/harness-phase/contract.md)
- [Plan Readiness Review](../../../document/plan-execution-readiness/plan-execution-efficiency-governance.md)
- [Phase Acceptance Gate](../../../../gates/phase-acceptance/phase-acceptance-gate-governance.md)
- [Composition Improvement Review](../../../improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)
- [Six-Mode HITL Feedback Operation](../six-mode-hitl-feedback-governance-structure.md)
