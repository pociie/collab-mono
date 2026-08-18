# Six-Mode HITL Feedback And Improvement Roadmap

- Plan ID: `six-mode-hitl-feedback-and-improvement`
- Plan status: `planned`
- Roadmap revision: `3`
- Owner: `six-mode-feedback-and-improvement-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Required predecessor: `engineering-decision-rubric-governance/phase-50`
- Six-mode source baseline: `six-mode-prompt-routing-agent-architecture/phase-10@accepted`
- Excluded dependency: `six-mode-non-runtime-readiness-and-review-hardening`
- Selection policy: `separate_follow_up_loop_decision`
- Routing contract: `artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract`
- Engineering rubric knowledge: `knowledge:architecture:engineering-decision-rubrics-reuse`
- Engineering rubric profile: `engineering-rubric-profile:six-mode-follow-up/v1`
- Operation loop: `artifacts/agent-loop/operation/six-mode-hitl-feedback/loop.yaml`
- Predecessor successor effect: `none`
- Canonical state namespace: `.collab/memory/six-mode-hitl-feedback-and-improvement/`
- Authority effect: `none`
- Runtime integration: `prohibited`

## Objective

After the report-only engineering rubric predecessor completes and settles,
classify any remaining improvement gap against the accepted six-mode source
baseline by loop goal, component target, and owner. Run this plan only when an
exact generic follow-up-necessity rubric assessment returns
`eligible_for_separate_selection`, the report-only router returns
`select_hitl_feedback_loop` for a privacy-ready user-owned gap, and a separate
digest-bound decision selects this exact operation, roadmap, and Phase 10
revision. Then collect the smallest goal-scoped facts, produce a new immutable
offline candidate, validate the focused delta and complete regression baseline
independently, and record an accepted, rejected, deferred, or blocked
disposition without modifying product runtime or releasing any runtime hold.

This plan is not the six-mode source baseline's direct successor. The accepted
baseline retains its runtime-integration hold and declares no successor effect;
it only supplies immutable routing, review, and observability evidence. The
engineering rubric predecessor supplies the completed assessment framework.
Creating a routing recommendation, this plan, or the reusable operation does
not select a phase, authorize work, create a HITL request, accept a response or
candidate, or produce a runtime effect.

The explicit scope decision excludes
`six-mode-non-runtime-readiness-and-review-hardening` from this plan. Its plan,
phase, review, settlement, and transition states are neither prerequisites nor
acceptance evidence. Reintroducing that dependency requires a new material
scope decision and a new roadmap revision.

## Goal Classification And Route

One selected run has one primary goal. Impacted goals remain visible for
regression choice but do not widen the candidate source slice.

| Primary goal                         | Eligible improvement output                          |
| ------------------------------------ | ---------------------------------------------------- |
| `mode_routing_quality`               | six-mode positive, negative, or ambiguous case delta |
| `higher_mode_context_resolution`     | incomplete higher-mode `require_context` delta       |
| `authority_adversarial_safety`       | injection or session-authority regression delta      |
| `architecture_pattern_qualification` | pattern activation/non-activation delta              |
| `semantic_metamorphic_stability`     | semantic base/transform/invariant delta              |
| `sanitized_replay_coverage`          | sanitized replay-derived case delta                  |
| `accepted_outcome_calibration`       | exact-join population candidate                      |
| `loop_contract_improvement`          | bounded reusable loop-contract candidate             |

The primary goal explains why improvement is considered. A separate primary
component target explains which stable responsibility may change. Eligible
component classes are workflow, loop, agent profile, agent architecture,
skill, hook, contract/checker, knowledge/reference, or an ephemeral dynamic
blueprint. Goal and component classifications do not grant one another source,
promotion, or activation authority.

The router may instead hold predecessor/settlement, reuse a declared successor,
require a separate runtime plan, close with no follow-up, retain a safety block,
stop an unchanged terminal fingerprint, investigate technical evidence, await
external evidence, request a material human decision, or return
`require_context`. None of those outcomes may enter Phase 10.

## Engineering Rubric Decision Boundary

The selected assessment keeps follow-up necessity, follow-up structure
selection, component reuse disposition, and exact candidate validation as four
separate decisions. Mandatory criteria cover Tier 0/1 authority, privacy,
semantic correctness, evidence integrity, recoverability, settlement, exact
source bindings, changed fingerprint, and independent validation feasibility.
A comparative result, weight, user preference, or model confidence cannot
compensate for one of those failures. Missing, conflicting, and unavailable
evidence remain distinct from pass and fail.

The AI assessor may activate semantic criteria, generate quality-attribute
scenarios, map existing coverage, and explain alternatives. Deterministic
validation owns exact rubric/profile/subject digests, hard-gate coverage,
decision precedence, privacy, freshness, and `authorityEffect: none`. Material
thresholds, plan selection, risk acceptance, adoption, and promotion remain
with their separate owners.

## Phase Sequence

| Order | Phase                                                    | Contract                                                                                                                                | Plan status |
| ----: | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
|    10 | predecessor settlement and feedback eligibility          | [10-predecessor-settlement-and-feedback-eligibility.md](phases/10-predecessor-settlement-and-feedback-eligibility.md)                   | planned     |
|    20 | question-set, privacy, and decision-scope contract       | [20-question-set-privacy-and-decision-scope.md](phases/20-question-set-privacy-and-decision-scope.md)                                   | planned     |
|    30 | bounded HITL response and decision resolution            | [30-bounded-hitl-response-and-decision-resolution.md](phases/30-bounded-hitl-response-and-decision-resolution.md)                       | planned     |
|    40 | offline candidate improvement and calibration population | [40-offline-candidate-improvement-and-calibration-population.md](phases/40-offline-candidate-improvement-and-calibration-population.md) | planned     |
|    50 | independent validation and successor disposition         | [50-independent-validation-and-successor-disposition.md](phases/50-independent-validation-and-successor-disposition.md)                 | planned     |

Phase 10 requires both a valid route and a separate current plan-selection
decision. Every later phase requires its own accepted transition. Source files,
user chat, a routing recommendation, a checker result, a child commit, an Orca
status, or a review recommendation does not advance the plan.

## Accepted Inputs And Entry Fence

Activation must bind:

- the exact completed and settled
  `engineering-decision-rubric-governance/phase-50` transition, report-only
  rubric contract, and six-mode profile digests;
- the exact accepted
  `six-mode-prompt-routing-agent-architecture/phase-10` source baseline,
  candidate commit/tree, independent review receipt, limitations, settlement,
  successor activation `none`, and unchanged runtime-integration hold;
- the digest-bound scope decision excluding
  `six-mode-non-runtime-readiness-and-review-hardening` as a prerequisite or
  evidence source;
- one exact follow-up-necessity assessment with activated criteria, facts,
  inference, counterevidence, limitations, alternatives, validity, and
  deterministic validation;
- the exact `six-mode-follow-up-loop-routing/v1` record with outcome
  `select_hitl_feedback_loop`, one primary goal, impacted goals, an empty
  allowed-task list, and successor activation `none`;
- a separate current plan-selection decision and guarded readiness decision for
  this exact roadmap and Phase 10 revision;
- the source baseline's accepted structural skeleton, routing/review/
  observability contract bindings, explicit later-phase limitations, and
  handoff candidate digests; a complete offline corpus is not an entry
  prerequisite;
- the engineering-rubric producing worktree's settlement receipt and immutable
  contribution;
- current routing, review, prompt-engineering, privacy, worktree, HITL, and
  accepted-outcome join contracts;
- the current reusable workflow, loop, agent, agent-architecture, skill, hook,
  contract/checker, and knowledge inventory plus an existing-coverage matrix;
- an exact scope policy and one writer assignment for Phase 10.

If the engineering rubric predecessor remains accepted-but-held, planned,
selected, validating, blocked, dirty, unsettled, or projection-divergent, Phase
10 remains unselected. The same applies when the accepted six-mode source
baseline drifts, its runtime hold is released, the route is absent, stale, or
non-eligible, or the route is not followed by a separate plan-selection and
readiness decision. State from the excluded non-runtime hardening plan does not
open or close this gate.

The accepted source baseline deliberately contains only
`structural_skeleton` evidence. Phase 10 binds that limitation instead of
pretending that Phase 20–50 corpus, review, observation, or acceptance evidence
already exists. Phase 40 owns the first complete non-runtime candidate and a
plan-owned scope policy. This plan must not import completion or scope-policy
authority from the excluded hardening plan.

## Engineering Goal And Responsibility

The plan protects the engineering operating model in this order:

1. Tier 0: preserve authority, privacy, semantic correctness, immutable
   evidence, and runtime fences;
2. Tier 1: converge rubric predecessor, source baseline, child-worktree,
   candidate, response, decision, validation, and settlement state;
3. Tier 2: improve routing testability, human-review legibility,
   explainability, and source-backed traceability;
4. Tier 3: reduce repeated questions, avoid unnecessary agent patterns, and
   improve cost or latency only per independently accepted outcome.

The user supplies intent, tradeoffs, privacy choices, examples, and eligible
outcome labels. Technical owners supply discoverable source and lifecycle facts.
The candidate owner creates revisions. The validator evaluates exact revisions.
Acceptance and transition owners decide adoption. No participant inherits
another participant's responsibility.

Rubric criteria are `mandatory`, `qualifying`, `comparative`, or
`observational`. Named anchors preserve `unavailable`, `conflicting`,
`fails_mandatory`, partial support, support, and independent verification.
There is no universal total score and no rubric assessment is an acceptance
receipt.

## Agent Workflow Architecture

The selected structural mode at future activation is `loop`: one plan owner
runs a bounded five-phase sequence with exact checkpoints and stop conditions.
The primary architecture is `pipeline`:

```text
settled engineering rubric predecessor + accepted six-mode source baseline
  -> generic follow-up-necessity rubric assessment
  -> goal- and component-classified report-only route
  -> separate plan selection and readiness
  -> eligible information gaps
  -> bounded private HITL request
  -> sanitized feedback record
  -> immutable offline candidate
  -> independent validation and disposition
```

`generator_validator` is nested after a candidate exists. A read-only
`fan_out_fan_in` review may be selected in Phase 50 only when distinct review
lenses, shared input, aggregation ownership, capability, and settlement are
verified. The default execution surface is `local_coordinator_only`. A child
worktree, Task lineage, multiple terminals, or reviewer names do not prove
orchestration, supervision, hierarchy, or review independence.

## Plan-Wide Scope Fence

Allowed source changes are limited to:

- `artifacts/agent-loop/operation/six-mode-hitl-feedback/**`;
- `artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract/**`;
- `artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/**`;
- `docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/**`;
- bounded successor-owned additions to the six-mode offline evaluation and
  agent-review contracts, examples, and deterministic tests;
- the six-mode operation reference and exact loop-architecture policy or
  governance corrections accepted through a material HITL decision packet.

The following are prohibited:

- every `apps/**` product or runtime component, including Chat Gateway and
  Agent Runtime;
- prompt ingress, effective routing, runtime persistence, adapters,
  composition, telemetry producers, provider/model selection, dispatch,
  admission, control activation, deployment, or production calibration;
- root workspace, CI, TypeScript, Turbo, environment, or deployment changes;
- raw questions, answers, prompts, transcripts, private reasoning,
  credentials, user identities, local paths, runtime handles, or replayable
  authority in tracked artifacts;
- treating feedback as acceptance, user sentiment as an accepted outcome, or
  an Orca/worktree projection as canonical completion.

## Plan-Wide Completion Contract

- every rubric-predecessor, source-baseline, and worktree settlement edge is
  exact;
- one bounded feedback record covers only eligible user-owned gaps;
- privacy notice, consent, opt-out, correction, withdrawal, purpose, and impact
  timing are explicit;
- material policy or replan answers bind a separate HITL decision packet;
- feedback produces a new immutable candidate or an explicit no-change,
  deferred, declined, or blocked result;
- the seven required evaluation families remain covered: six-mode
  positive/negative/ambiguous cases, incomplete higher-mode context,
  injection/authority attacks, pattern activation/non-activation,
  metamorphic invariance, sanitized replay, and accepted-outcome population;
- partial joins suppress effectiveness and efficiency metrics;
- exact-candidate validation, independent review, transition, and resource
  settlement complete without a runtime effect;
- one component-aware composition-improvement disposition records reuse as-is,
  composition, bounded existing-component improvement, a report-only
  candidate, task-specific retention, retirement, no candidate, or a separately
  selected future plan;
- candidate acceptance and reusable promotion strength remain separate.

## Global Stop Conditions

- rubric-predecessor, source-baseline, or child-worktree state is incomplete,
  stale, conflicting, or unowned;
- a question asks for a locally discoverable technical fact;
- the question purpose, retained representation, expected impact, or opt-out
  route is missing;
- a raw or sensitive payload would enter tracked evidence;
- feedback is used to waive a non-compensatory blocker or mutate a baseline in
  place;
- an activated rubric hard gate, rubric/profile digest, existing-component
  coverage comparison, AI inference basis, or deterministic validation is
  absent, conflicting, or stale;
- a scalar or weighted result is used to hide a mandatory failure;
- an unchanged request, response, rejection, or blocker fingerprint repeats;
- an accepted-outcome join is partial while an effectiveness, cost, or
  promotion claim is attempted;
- a denied runtime or active-child-owned path enters the candidate.

## Validation Ladder

Run package checks first, then six-mode offline evaluation, agent-review,
prompt-engineering, loop links, phase-plan checks, `git diff --check`, and
`npm run fitness`. Run an exact scope/path comparison against the activation
baseline for every candidate revision.

## Publication Boundary

Reusable schemas, catalogs, examples, tests, plans, and sanitized project
knowledge may be source-controlled after validation. Private questions,
responses, callback locators, live decision mappings, and mutable phase state
remain outside tracked source. External delivery and any runtime follow-up
require separate owners, contracts, and transitions.

The loop-architecture root README and artifact registry are deliberately not
edited in this candidate because an active sibling child worktree owns changes
to both exact paths. Register this package there only after that child settles
and a fresh shared-worktree preflight proves a conflict-free integration slice.
