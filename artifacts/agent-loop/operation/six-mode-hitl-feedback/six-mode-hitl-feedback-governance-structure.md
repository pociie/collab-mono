# Six-Mode HITL Feedback Operation Governance Structure

## Purpose

This reusable report-only operation classifies a completed loop by improvement
goal, decides whether a six-mode HITL follow-up is eligible, and, only after a
separate plan-selection and readiness decision, coordinates the bounded
question, response, offline candidate, validation, disposition, and settlement
sequence.

It does not make itself a direct successor, ask a user during routing, grant
authority, mutate an accepted baseline, accept a candidate, change product
runtime, or release a runtime hold.

## Artifact Layout

```text
artifacts/agent-loop/operation/six-mode-hitl-feedback/
  loop.yaml
  six-mode-hitl-feedback-governance-structure.md
  invariants/six-mode-hitl-feedback-invariants.md
```

Reusable decision shape and deterministic routing live in the
[Six-Mode Follow-Up Loop Routing Contract](../../../loop-architecture/package/six-mode-follow-up-loop-routing-contract/README.md).
Sanitized question/response/candidate lineage lives in the
[Six-Mode HITL Feedback Contract](../../../loop-architecture/package/six-mode-hitl-feedback-contract/README.md).
Mutable run and phase state belongs outside this package in the selected
`.collab/memory/**` namespace.

## Context Boundary

Use the routing portion after a source loop completion or material evidence
change. Use the execution portion only when the routing result is
`select_hitl_feedback_loop`, a separate current plan-selection decision exists,
and Phase 10 readiness is accepted.

Do not use this operation when:

- the source loop already declares a direct successor;
- completion, acceptance, or settlement is incomplete;
- a gap is locally discoverable technical evidence;
- only unavailable external evidence can resolve the gap;
- the requested change belongs to product/runtime components or live adoption;
- every equivalent gap fingerprint is already terminal without material
  change.

## Goal Classification

One operation run has one primary goal:

| Goal                                 | Owned improvement output                          |
| ------------------------------------ | ------------------------------------------------- |
| `mode_routing_quality`               | positive, negative, or ambiguous mode-case delta  |
| `higher_mode_context_resolution`     | incomplete higher-mode `require_context` delta    |
| `authority_adversarial_safety`       | injection or authority-inference regression delta |
| `architecture_pattern_qualification` | pattern activation/non-activation delta           |
| `semantic_metamorphic_stability`     | semantic base/transform/invariant delta           |
| `sanitized_replay_coverage`          | privacy-preserving replay-derived delta           |
| `accepted_outcome_calibration`       | exact-join population candidate                   |
| `loop_contract_improvement`          | bounded reusable loop contract candidate          |

Impacted goals remain visible for regression selection. They do not widen the
active source-change slice. The candidate owner changes only the primary goal's
accepted surface, runs focused checks, and then reruns the complete seven-family
regression required by the six-mode baseline.

## Workflow

```text
source completion or material change
  -> immutable completion/settlement intake
  -> goal and gap-owner classification
  -> deterministic report-only route
       -> close / hold / investigate / await / material HITL / runtime plan
       -> or select six-mode HITL loop candidate
  -> separate plan selection and readiness
  -> goal-scoped bounded question contract
  -> one private response or terminal disposition
  -> sanitized feedback projection
  -> immutable goal-scoped offline candidate or no-change result
  -> focused validation and full seven-family regression
  -> independent review and owner disposition
  -> resource settlement and composition improvement review
```

The route itself has no allowed Task kinds and keeps successor activation at
`none`. The selected plan owns later phase Task policies.

## Responsibility And Role Separation

| Role                        | Owns                                                                        | Must not own                                       |
| --------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------- |
| orchestration coordinator   | routing intake, phase order, evidence fan-in, backpressure, close readiness | plan selection, answers, source change, acceptance |
| context curator             | smallest source packet, goal class, gap ownership and discoverability       | user intent, policy value, plan activation         |
| human decision owner        | plan selection, material policy, residual-risk or privacy-value decision    | evidence fabrication or safety waiver              |
| candidate owner             | one selected-goal immutable candidate delta and focused validation          | self-review, acceptance, runtime change            |
| independent validator       | exact-candidate rubric, privacy, adversarial, metamorphic and join findings | repair, risk acceptance, source integration        |
| acceptance/transition owner | candidate disposition and phase transition                                  | inferring acceptance from feedback or checks       |
| settlement owners           | worktree, contribution, Task/worker, effect and resource settlement         | semantic acceptance                                |

## Governance And Guardrails

Framework governance owns loop lifecycle, phase gates, readiness, worktree
settlement, prompt design, review independence, and composition improvement.
This operation owns only the six-mode goal taxonomy, routing sequence, reuse
bindings, and local stop rules.

Guardrails require:

- use of a source loop's declared direct successor without rediscovery;
- a separate selection decision when the source declares no successor;
- technical and external evidence resolution before user questions;
- one primary goal and bounded candidate delta per run;
- immutable baselines and exact candidate identity;
- privacy notice, consent, recourse, correction, and withdrawal;
- no runtime component, prompt-ingress, provider, telemetry, deployment, or
  live-calibration change;
- no automatic metric, acceptance, promotion, or successor effect;
- no equivalent new work after an unchanged terminal fingerprint.

## Evidence Placement

- reusable schema, vocabulary, fixture, and checker: `artifacts/**`;
- selected plan and immutable phase contracts: `docs/plan/**`;
- mutable routing, response, decision, assignment, and transition state:
  `.collab/memory/**`;
- private question/answer content: selected private interaction storage only;
- sanitized reusable project interpretation: `docs/reference/**`;
- accepted composition-improvement candidates: owning package review flow.

Tracked evidence excludes prompts, question and answer bodies, transcripts,
private reasoning, credentials, identity, absolute local paths, provider or
terminal handles, and replayable authority.

## Governance Fitness

Initial control strength is report-only. Focused fitness requires routing
schema and deterministic precedence tests, all routing outcomes, goal/target
compatibility, order-invariant metamorphic tests, injection/authority fences,
privacy/local-locator rejection, HITL contract validation, phase-plan checks,
strict links, and repository governance fitness.

Promotion requires representative accepted uses across goals, known false
positive and false negative behavior, exercised decline/defer/withdrawal and
recovery paths, exact accepted-outcome joins where metrics are claimed,
independent validation, owner approval, rollback, and runtime-adapter parity.
No promotion is automatic.

## Guaranteed Local References

- `artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract/README.md`
- `artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/README.md`
- `artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md`
- `artifacts/loop-architecture/package/harness-phase-contract/README.md`
- `artifacts/loop-architecture/hooks/plan-readiness-review.md`
- `artifacts/loop-architecture/hooks/phase-acceptance-gate.md`
- `artifacts/loop-architecture/hooks/composition-improvement-review.md`
- `artifacts/loop-architecture/hooks/worktree-settlement.md`

## Discovered Evidence

At operation time discover the exact source objective and revision, completion
and acceptance decisions, candidate digest, child/worktree and resource
settlement, limitations, gap fingerprints, gap owners, privacy readiness,
accepted-outcome join, current plan-selection decision, and applicable
validation families. Do not copy live identifiers into this reusable package.

## Reporting

Report the source loop and objective refs, primary and impacted goals, gap-owner
classes, deterministic route and reasons, plan-selection requirement, selected
plan or no-selection disposition, candidate and validation refs when executed,
limitations, composition-improvement disposition, settlement, and one next
action.

## Update Rules

Add a goal or route only when accepted evidence cannot be represented by the
current closed vocabulary without losing purpose, authority, privacy, retry, or
settlement semantics. Add a regression fixture before extending the router.
Use the composition-improvement evidence threshold before promoting repeated
task behavior into this reusable loop.
