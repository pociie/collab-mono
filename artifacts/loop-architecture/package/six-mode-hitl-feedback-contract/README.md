# Six-Mode HITL Feedback Contract

## Purpose

`six-mode-hitl-feedback/v1` is a provider-neutral, report-only record for
collecting bounded user feedback after the engineering rubric predecessor and
its producing worktree have completed and settled, an independently accepted
six-mode source baseline remains bound and runtime-held, the follow-up router
has classified an eligible user-owned gap, and a separate decision has selected
this loop and plan. It connects one consolidated question set, a sanitized
structured response, routing and architecture feedback, an immutable
candidate-revision proposal, and accepted-outcome population readiness without
storing the question or answer bodies.

The contract does not ask a live user, change a routing policy, mutate an
offline corpus, accept a label, release a runtime hold, authorize a component
change, activate an agent pattern, or grant authority. A material policy or
replan decision still requires the existing digest-bound HITL decision packet
and its owning phase transition.

## Package Layout

```text
six-mode-hitl-feedback-contract/
  README.md
  schemas/six-mode-hitl-feedback.schema.json
  vocabularies/hitl-information-catalog.json
  examples/six-mode-hitl-feedback.example.json
  scripts/check_six_mode_hitl_feedback.cjs
  scripts/test_check_six_mode_hitl_feedback.cjs
```

## Preconditions

The feedback loop remains closed until all of these facts are exact:

- the engineering rubric roadmap and final phase are completed through a
  digest-bound transition;
- the rubric-producing worktree has settled its candidate, validation,
  contribution, terminal, claim, and resource state;
- the accepted `six-mode-prompt-routing-agent-architecture/phase-10` source
  baseline remains exact, independently reviewed, settled, report-only, and
  bound to successor activation `none` and its existing runtime-integration
  hold;
- the current plan revision explicitly excludes
  `six-mode-non-runtime-readiness-and-review-hardening` as a prerequisite and
  evidence source;
- a valid `six-mode-follow-up-loop-routing/v1` record has the outcome
  `select_hitl_feedback_loop`, identifies one primary goal, preserves impacted
  goals, and keeps successor activation at `none`;
- a separate digest-bound decision selects this exact operation and roadmap,
  and guarded plan readiness accepts the exact Phase 10 revision;
- the immutable accepted `structural_skeleton` evaluation and case-set
  revision are bound with their explicit later-phase limitations; Phase 40,
  not an excluded predecessor, owns the first complete offline candidate;
- the user-feedback purpose, expected use, privacy notice, opt-out route, and
  impact timing are declared;
- the question fingerprint has not already been answered, declined, deferred,
  or exhausted without a material evidence change.

Worktree existence, a Codex terminal status, `worker_done`, a passing checker,
an Orca card, or a pull request is not rubric-predecessor completion or
source-baseline acceptance.

The routing record is eligibility evidence, not plan-selection authority. A
source loop that already declares a direct successor uses that successor and
does not rediscover or replace it through this contract.

## Responsibility Boundary

| Owner                       | Owns                                                                                               | Does not own                                              |
| --------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| feedback request owner      | source-gap inventory, minimal question set, purpose and impact notice                              | user answer, policy value, corpus mutation                |
| follow-up routing owner     | goal, gap-owner, discoverability, route, and loop-candidate record                                 | plan selection, question delivery, source mutation        |
| plan-selection owner        | current exact operation, roadmap, and first-phase selection                                        | source-loop completion, user answer, candidate acceptance |
| human decision owner        | the user's own intent, tradeoff, risk, privacy, or policy-value decision within the declared scope | validator result, runtime authority, integration          |
| response curator            | sanitized selections, derived facts, correction/withdrawal lineage                                 | raw answer publication, semantic acceptance               |
| candidate owner             | a new immutable corpus, contract, or plan candidate revision                                       | in-place baseline mutation, self-validation               |
| independent validator       | exact-candidate semantic, privacy, metamorphic, adversarial, and join checks                       | candidate repair, residual-risk acceptance                |
| acceptance/transition owner | accept, reject, defer, or supersede the exact candidate through the owning contract                | inferring acceptance from feedback volume or sentiment    |

## What To Ask

Ask only for facts that the user owns, cannot be recovered from current source
and lifecycle evidence, and belong to the selected primary or impacted goal.
The information catalog groups them as:

- intended outcome and allowed effect boundary;
- correct mode label or a fact needed to resolve a higher-precedence
  `require_context` result;
- acceptance criteria and the relative cost of false escalation versus false
  simplification;
- risk tolerance and residual-risk disposition;
- collaboration needs such as independent perspectives, ordered handoffs,
  revision, or dynamic discovery, rather than asking the user to select a
  pattern name;
- representative positive, negative, ambiguous, adversarial, metamorphic, and
  accepted-outcome cases;
- privacy, retention, corpus-reuse, correction, and withdrawal choices;
- the intended calibration population and whether an observed result should be
  treated as correct, incorrect, ambiguous, or insufficiently evidenced.

Do not ask the user to rediscover Git state, schema failures, checker output,
Task/Dispatch state, worktree settlement, locally available source facts, or a
decision already answered for the same fingerprint. Technical owners must
resolve those facts before HITL.

## Question Design

One request revision carries one consolidated, bounded question set. Each
question records a stable semantic ID, information class, target and source-gap
refs, selected goal ID, answer shape, closed answer IDs, decision scope, owner,
and unanswered disposition. Question wording and any free-text answer remain in private
interaction state and are represented only by refs and digests.

Questions should:

1. explain what information is collected and why;
2. state how and when an answer may affect a future candidate;
3. provide mutually exclusive choices when the semantics permit it;
4. always permit `insufficient_information`, `defer`, or `decline`;
5. avoid exposing architecture implementation names when user-owned needs and
   constraints are the real decision;
6. cap the request at eight questions and avoid a second request for an
   unchanged fingerprint;
7. bind a prompt-engineering contract when a model composes or summarizes the
   private question material.

The prompt contract stores objectives, method decisions, budgets, evaluation,
privacy, and stop conditions. It never stores prompt bodies, answers,
transcripts, private reasoning, or runtime handles.

## Feedback Application

```text
completed rubric predecessor + settled producer + accepted six-mode source baseline
  -> goal-classified report-only follow-up route
  -> separate plan selection and readiness
  -> selected-goal source-gap and question-eligibility review
  -> one private HITL request
  -> sanitized response projection
  -> feedback classification and limitations
  -> optional material HITL decision packet
  -> new immutable candidate revision proposal
  -> deterministic and independent validation
  -> owner acceptance/rejection/defer transition
  -> accepted-outcome join reassessment
```

Feedback never edits the accepted baseline in place. A correction or withdrawal
supersedes the response projection and invalidates affected candidate evidence.
The candidate owner creates a new case-set, policy, prompt-contract, or plan
revision. The validator evaluates that exact revision; only the owning
acceptance or phase-transition contract can adopt it.

One execution run has one primary improvement goal. Impacted goals select
questions and regressions but do not widen the source-change slice. The
candidate goal must equal the primary goal. Candidate work first runs the
focused goal delta and then the complete seven-family regression baseline.

## Calibration Population

A calibration population is `eligible` only when its sampling frame and the
complete chain from routing decision through validation, acceptance, delivery,
and settlement are exact. Partial or unavailable joins retain missing edges and
limitations and emit no accepted-outcome effectiveness or efficiency metric.

Human labels should include `confirm`, `correct`, `ambiguous`,
`insufficient_information`, and `out_of_scope`. Abstention is evidence about
label quality; it must not be forced into a positive or negative label.

## Privacy And Recourse

- Notify the user of collection purpose, retained representation, expected
  impact, and opt-out route before collecting feedback.
- Store only explicit structured selections and sanitized derived facts in a
  tracked record. Keep raw questions and answers private and separately
  governed.
- Do not store user identity, prompt or transcript content, private reasoning,
  credentials, local paths, session/worktree/terminal handles, or replayable
  authority.
- Preserve the ability to correct, withdraw, or reset prior feedback. A
  withdrawal invalidates future reuse; it does not rewrite immutable history.
- Never infer intent from implicit interaction signals in this contract.

## Validation

```sh
node artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/scripts/test_check_six_mode_hitl_feedback.cjs
node artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/scripts/check_six_mode_hitl_feedback.cjs \
  --input artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/examples/six-mode-hitl-feedback.example.json \
  --pretty
```

The checker proves declared shape, privacy, lineage, response, revision, and
join invariants only. It cannot prove that a user understood a question, that a
label is correct, that a population is representative, that feedback improved
an outcome, or that any runtime behavior changed.

## External Evidence

- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
  calls for defined human-AI oversight roles, documented feedback integration,
  risk-context mapping, and independent review.
- [NIST AI 600-1](https://doi.org/10.6028/NIST.AI.600-1) recommends documented
  user-feedback and recourse mechanisms, risk-proportional independent
  evaluation, and structured external feedback exercises.
- [Google PAIR Feedback and Control](https://pair.withgoogle.com/guidebook-v2/chapter/feedback-controls/)
  recommends explaining what is collected, its value and timing, allowing
  opt-out and correction, and aligning response choices with the improvement
  that can actually be made.
- [OpenAI evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices)
  recommends task-specific typical, edge, and adversarial cases and calibrating
  automated scoring against human judgment.

These sources inform the contract but grant no local authority or acceptance.

## Related Contracts

- [Six-Mode Follow-Up Loop Routing Contract](../six-mode-follow-up-loop-routing-contract/README.md)
- [Six-Mode HITL Feedback Operation](../../../agent-loop/operation/six-mode-hitl-feedback/six-mode-hitl-feedback-governance-structure.md)
- [Six-Mode Offline Evaluation Contract](../six-mode-offline-evaluation-contract/README.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Agent Review Architecture Contract](../agent-review-architecture-contract/README.md)
- [Execution Supervision Contract](../execution-supervision-contract.md)
- [Worktree Settlement Hook](../../hooks/worktree-settlement.md)
- [Pre-Route Workflow Resolution](../../core/pre-route-workflow-resolution.md)
