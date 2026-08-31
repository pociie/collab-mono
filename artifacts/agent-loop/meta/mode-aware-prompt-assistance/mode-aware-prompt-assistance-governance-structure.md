# Mode-Aware Prompt Assistance Loop Governance Structure

## Purpose

This package defines a small report-only meta-loop that assists the reasoning
shape of an already selected six-mode operation. It resolves one governed mode
profile, selects only decision-relevant context claims, applies protected and
expiring rubric layers, and hands a machine-readable reasoning envelope to the
Prompt Engineering Contract.

It does not decide **which** mode applies and does not perform the selected
mode. It does not expose or preserve chain-of-thought. The word `reasoning`
here means observable obligations such as exact-target binding, conflict
disposition, checkpoint comparison, contribution accounting, or session
revision fencing.

## Artifact Layout

```text
artifacts/agent-loop/meta/mode-aware-prompt-assistance/
  loop.yaml
  mode-aware-prompt-assistance-governance-structure.md
  skill/mode-aware-prompt-assistance-loop-operation/
    SKILL.md
    references/mode-reasoning-protocol.md
```

Runtime request bodies, generated prompt bodies, transcripts, private
reasoning, secrets, tool handles, and mutable user profiles stay outside the
tracked package.

## Entry Contract

Entry requires all of the following:

- a caller-owned six-mode decision and exact mode-state revision;
- objective, objective revision, consumer, target, and non-scope refs;
- the currently governed profile, rubric, and metric catalog digests;
- admitted explicit-user, confirmed-profile, project, or external claim refs;
- output, effect, validation, privacy, and invalidation boundaries.

If the mode is missing, conflicting, or stale, return to pre-route resolution.
The meta-loop must not choose a likely mode from model priors.

## Observable State Machine

```text
intake
  -> mode_bound
  -> profile_resolved
  -> context_filtered
  -> rubric_bound
  -> envelope_validated
  -> handed_off

any state -> require_context | incompatible | superseded
```

These are meta-loop checkpoints, not plan phases. There is no search, tool,
execution, effect, validation-execution, acceptance, or settlement state.

## Profile Resolution Algorithm

1. Match the exact caller-selected mode to one catalog profile.
2. Copy every required operator in catalog order.
3. Activate an optional operator only when a named material risk or comparison
   obligation exists; retain the evidence ref that activated it.
4. Reject every prohibited operator and any operation belonging to another
   mode's responsibility.
5. Bind every catalog stop condition and invalidation trigger.
6. On a material mode or revision change, supersede the envelope and restart
   from the new caller decision.

This is exact lookup plus validation, not mode inference. A child segment may
receive a narrower child envelope; it cannot settle the parent obligation.

## Context Selection Algorithm

Situation, background, target, constraints, considerations, execution
expectation, evidence, and avoidance are context lenses, not mandatory steps.
Dependency, checkpoint, contributor, source-scope, and session-state lenses
are activated by modes that need them.

For each candidate claim:

1. identify its source class and evidence refs;
2. bind its purpose and the active operator it can change;
3. classify it `include`, `omit`, or `require_context`;
4. reject a model hypothesis as user-specific context or factual support;
5. move sensitive content to a separately governed protected channel;
6. expire confirmed profiles and task/user rubric overlays within seven days;
7. retain conflicts and unknowns instead of resolving them by model default.

An eligible envelope covers every required lens for the selected mode. More
context is not presumed better: precision, required-context recall, prompt
growth, unsupported inference, correction, and downstream rework remain
separate observations.

## Mode-Specific Reasoning Assistance

| Selected mode   | Meta-loop assistance                                                                                                   | Explicit non-responsibility                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| communication   | intent, response boundary, evidence/caveat, bounded composition                                                        | current-state retrieval or effects                                          |
| investigation   | question, source boundary, conflict/bias, calibrated finding obligations                                               | retrieval execution or mutation                                             |
| single_task     | target, mechanism, effect fence, implementation, validation, completion obligations                                    | iteration, decomposition, or execution                                      |
| loop            | checkpoint, delta, next-action, feedback, convergence/stop obligations                                                 | phase advance or orchestration                                              |
| orchestration   | decomposition, dependency, contribution, dissent, selected-architecture completion/composition, settlement obligations | architecture selection, dispatch, capability grant, or synthesis acceptance |
| session_control | identity, revision, control precondition, recovery, receipt obligations                                                | control effect or inherited authority                                       |

The meta-loop is identical in authority across modes; only its profile changes.

## Rubric And Personalization

Apply criteria in the fixed order `universal -> mode -> task -> user`.
Universal and selected-mode mandatory criteria are non-compensatory. Task and
user overlays are short-lived, purpose-bound, correctable, withdrawable, and
content-minimized. They may strengthen an evidence floor or influence an
eligible presentation/workflow preference, but cannot weaken truth, safety,
privacy, authority, effect, acceptance, identity, or settlement boundaries.

No total score is computed. Favorable anchors require evidence. A mandatory
failure yields `incompatible`; partial, conflicting, or unavailable mandatory
evidence yields `require_context`. Comparative criteria may rank only options
that already satisfy protected conditions.

## Reasoning Budget

The meta-loop may report `economy`, `balanced`, or `deep` as an advisory class
and must name the separate runtime/model-cost owner. It cannot select a model
or set provider reasoning parameters. Increase a budget only when
representative evaluation shows a material quality improvement after prompt
and context defects have been corrected.

## Prompt Materialization And Testing Boundary

The resulting envelope is an input to the Prompt Engineering Contract. That
contract materializes a lean runtime-private prompt from goal, context,
constraints, approval/effect boundaries, and success criteria. The envelope
does not become a tracked prompt template containing request content.

Schema and tests verify the envelope and its invariants. They do not implement
the requested feature, determine the mechanism, prove source truth, grant
effects, or serve as acceptance authority. Functional behavior remains in the
artifact layer that owns it.

## Role Separation

| Role                         | Owns                                                               | Must not own                                          |
| ---------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------- |
| six-mode decision owner      | effective mode and mode-state revision                             | prompt body or inherited effect permission            |
| meta-loop local owner        | profile lookup, ordering, context dispositions, record consistency | source truth, mode transition, execution, acceptance  |
| context evidence owner       | current claim, provenance, correction, applicability               | user preference inference or rubric promotion         |
| rubric assessor              | criterion anchors, evidence and limitations                        | lifecycle transition, model choice, effect permission |
| runtime/model-cost owner     | provider/model and runtime reasoning parameters                    | rewriting the governed envelope as factual evidence   |
| prompt materialization owner | lean runtime-private prompt projection                             | source authority, mode selection, output acceptance   |
| independent evaluation owner | holdout labels, error metrics, comparison evidence                 | self-promotion or production activation               |

One local owner may create a report-only candidate, but it cannot independently
label accepted outcomes or promote its own profile/rubric change.

## Guaranteed And Discovered Evidence

Guaranteed local references are the loop manifest and skill, Mode Reasoning
Assistance Contract and catalogs, Prompt Engineering Contract, six-mode
governance, and checker fixtures. Their presence proves only that a reusable
procedure exists.

Discovered evidence includes the current request, objective/non-scope,
consumer, exact mode and revisions, user corrections or withdrawals, current
project/external facts, sensitive-content classification, target/checkpoint
state, rubric observations, runtime adoption, evaluator labels, and accepted
outcomes. Missing discovered evidence remains unknown or context-required; a
package or model prior cannot supply it.

## Governance And Guardrails

Governance defines the responsibility boundary, source order, rubric
precedence, invalidation, role separation, and downstream handoff. Guardrails
deterministically reject stale or mismatched mode profiles, missing/prohibited
operators, unsupported or sensitive included claims, invented user context,
compensatory scores, expired overlays, non-advisory model budgets, stored
prompt/private reasoning, inconsistent terminals, and invalid integrity.

Passing guardrails does not prove factual truth, prompt usefulness, runtime
adoption, model competence, effect authorization, completion, or acceptance.

## Metrics, Evaluation, And RSI

Measure with independent populations and exact accepted-outcome joins:

- profile conformance and unnecessary optional-operator activation;
- context inclusion precision and required-context recall;
- unsupported user inference and runtime prompt growth;
- false allow, false block, user correction, and downstream rework;
- the selected mode's intent, claim, scope, repetition, contribution shape, or resume
  measure; and
- accepted-outcome join coverage as traceability, never outcome quality.

RSI changes the smallest responsible layer. Cross-mode repeated failures may
propose a universal criterion change; mode-local failures change only that
profile; one-task or one-user preferences remain expiring overlays. Freeze
catalog, corpus, evaluator, threshold, and baseline digests before replay.
Require representative holdout, shadow comparison, bias/privacy review,
migration, rollback, independent validator, decision owner, and effect owner.

## Completion Criteria

Structural completion requires a valid `mode-reasoning-envelope/v1`, exact
catalog digests, correct mode/profile and operator order, covered required
lenses, source-bound claims, complete universal and selected-mode rubrics,
advisory-only budget, explicit terminal disposition, and no stored prompt or
private reasoning.

Runtime value remains unproven until representative evaluation connects the
envelope to correction, rework, and accepted outcomes.

## Validation

```sh
python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/scripts/check_mode_reasoning_envelope.py \
  --input artifacts/agent-loop/meta/mode-aware-prompt-assistance/examples/mode-reasoning-envelope.example.json \
  --pretty

python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/scripts/test_mode_reasoning_envelope.py

python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/meta/mode-aware-prompt-assistance
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py \
  artifacts/agent-loop/meta/mode-aware-prompt-assistance
```

## Relationships

- [Mode Reasoning Assistance Contract](contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [AI Execution Mode Governance](ai-execution-mode-operation-governance.md)
- [Legacy How-Context Enrichment](../prompt-how-context-enrichment/prompt-how-context-enrichment-governance-structure.md)
