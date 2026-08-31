# Mode-Aware Prompt Reasoning Assistance

## Knowledge Identity

- Knowledge ID: `knowledge:ai:mode-aware-prompt-reasoning-assistance`
- Knowledge type: `system`
- Status: `current`
- Scope: `minimum-authority prompt assistance after an exact six-mode decision and before runtime-private prompt materialization`
- Owners: `prompt architecture, six-mode governance, and independent evaluation owners`
- Tags: `prompt, six-mode, reasoning-profile, context, rubric, personalization, evaluation, bias, RSI`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on six-mode, prompt, model-guidance, rubric, privacy, or representative-evaluation change`
- Content revision: `mode-aware-prompt-reasoning-assistance/v1`
- Reuse role: `mode profile, context-selection, rubric, evaluation, and RSI claim set`

## Summary

Prompt assistance should be a small meta-loop downstream of an already
selected six-mode decision. It compiles that mode's observable reasoning
obligations, includes only context that can change those obligations, applies
non-compensatory universal/mode plus expiring task/user rubrics, and hands a
report-only envelope to prompt materialization.

It does not choose the mode, perform the task, retrieve evidence, call tools,
select a model, and must never expose chain-of-thought or grant effects. This boundary keeps
the assistance predictable and prevents missing user context from being
silently replaced by model priors.

## Scope And Applicability

Use this model only after the current objective and exact six-mode decision are
bounded and before the selected mode's runtime-private prompt is materialized.
It applies to direct responses, investigation packets, bounded implementation
instructions, loop checkpoints, orchestration contributions, and session
control candidates when their mode-specific output obligations need an
inspectable context and rubric envelope.

Do not use it to repair a missing mode decision, replace requirements
elicitation, perform retrieval, choose an agent architecture, execute a plan,
or decide acceptance. Those responsibilities return to their existing owners.

## Why The Design Is Mode-Aware

A fixed sequence such as “understand, research, plan, compose” duplicates the
six-mode system and gives one meta-loop excessive responsibility. The required
observable obligations differ materially:

| Mode              | Required assistance focus                                                                                              | Must remain outside                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `communication`   | intent, response boundary, evidence/caveat, response shape                                                             | retrieval and effects                                    |
| `investigation`   | question, sources, conflict/bias, calibrated findings                                                                  | mutation and implementation                              |
| `single_task`     | target, mechanism, effects, implementation, validation, completion                                                     | iteration and decomposition                              |
| `loop`            | checkpoint, delta, bounded next action, feedback, convergence/stop                                                     | phase advance and dispatch                               |
| `orchestration`   | decomposition, dependencies, contribution contracts, dissent, selected-architecture completion/composition, settlement | architecture selection, capability grant, and acceptance |
| `session_control` | identity, revision, action precondition, recovery, receipt                                                             | control effect and inherited authority                   |

The assistance layer therefore performs exact profile lookup after routing,
not a second mode inference. A mode change supersedes the envelope.

## Context And User Customization

Situation, background, target, constraints, considerations, execution
expectation, evidence, and avoidance are reusable lenses, not an eight-stage
reasoning recipe. Source scope, dependency, checkpoint, contributor, and
session-state lenses are mode-conditional.

Each included claim needs a purpose, active-operator relevance, source class,
and evidence. Explicit user statements and confirmed expiring profiles may
represent user context. Project and external evidence may represent observable
facts within their applicability. A model hypothesis may identify a missing
fact or question, but it cannot become a user preference, cultural fact,
constraint, or evidence merely because it is plausible.

Task and user personalization is short-lived, purpose-bound, correctable,
withdrawable, and minimized. It may affect presentation, an already eligible
workflow preference, or a stronger evidence budget. It may not change truth,
authority, privacy, safety, effects, acceptance, or settlement.

## Mechanism And Rubric

The deterministic mechanism is:

1. bind exact objective, mode, revisions, consumer, and non-scope;
2. resolve the exact mode profile and copy required operators in order;
3. activate an optional operator only for a named material failure/risk;
4. include, omit, or request context using source and purpose evidence;
5. apply rubric layers `universal -> mode -> task -> user`;
6. emit an advisory reasoning-budget class and explicit invalidation/stop refs;
7. validate and hand off an eligible, require-context, incompatible, or
   superseded report.

No aggregate rubric score is permitted. Mandatory failure is incompatible;
mandatory uncertainty/conflict is context-required. Comparative criteria rank
only candidates that already meet protected conditions.

The envelope records result obligations, not hidden thought. Structured output
and tests check the envelope's contract; they do not implement the requested
feature or prove semantic correctness.

## Knowledge Claims

| Claim ID                                            | Epistemic kind         | Reusable roles           | Statement                                                                                                                                                                         | Confidence  | Source refs                                                                                                 |
| --------------------------------------------------- | ---------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------- |
| `claim:mode-prompt:outcome-context-contract`        | guidance               | rule, interface          | Prompt quality begins with an explicit goal, relevant context, constraints/effect boundary, and success criteria; add detail for an observed gap rather than by default.          | high        | `source:mode-prompt:openai-model-guidance`, `source:mode-prompt:openai-prompt-engineering`                  |
| `claim:mode-prompt:profile-after-route`             | synthesized            | architecture, procedure  | A minimum-authority assistance loop should consume the exact selected mode and compile only its observable obligations rather than re-running a universal work-planning sequence. | high        | `source:mode-prompt:local-mode-governance`, `source:mode-prompt:local-prompt-contract`                      |
| `claim:mode-prompt:no-invented-context`             | synthesized            | constraint, bias-control | Model hypotheses and proxies must not be promoted into user-specific context; provenance, purpose, conflict, correction, and expiry remain explicit.                              | high        | `source:mode-prompt:nist-sp1270`, `source:mode-prompt:nist-ai-rmf`, `source:mode-prompt:local-bias-control` |
| `claim:mode-prompt:observable-not-private`          | guidance-and-synthesis | interface, privacy       | Persist inspectable output obligations, refs, digests, and dispositions; do not persist prompt bodies, transcripts, or private chain-of-thought.                                  | high        | `source:mode-prompt:openai-model-guidance`, `source:mode-prompt:local-prompt-contract`                      |
| `claim:mode-prompt:budget-evaluation-bound`         | guidance               | optimization, evaluation | Reasoning effort is a runtime decision that should be promoted only after representative evaluation shows material gain beyond prompt/context corrections.                        | medium-high | `source:mode-prompt:openai-model-guidance`, `source:mode-prompt:local-prompt-knowledge`                     |
| `claim:mode-prompt:personalization-noncompensatory` | synthesized            | rubric, personalization  | Expiring user/task preferences may narrow eligible behavior but cannot compensate for mandatory authority, evidence, privacy, truth, effect, or acceptance failures.              | high        | `source:mode-prompt:local-rubric-governance`, `source:mode-prompt:nist-ai-rmf`                              |

## Bias And Failure Ledger

| Bias ID                              | Class                           | Stage           | Mechanism                                                                | Observation                                                     | Control                                                              | Residual risk                                                  | Owner                           |
| ------------------------------------ | ------------------------------- | --------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------- |
| `bias:mode-prompt:model-prior`       | statistical-computational       | context         | plausible training-data defaults replace absent user situation or values | unsupported-user-inference and correction rates                 | model hypotheses cannot be included; require authoritative context   | users may not notice or correct a plausible inference          | context evidence owner          |
| `bias:mode-prompt:route-anchoring`   | human/systemic                  | profile         | an early mode decision frames all later context and evidence             | mode reassessment and correction records                        | digest-bound revision and material-change invalidation               | routing evidence may share the same framing                    | six-mode decision owner         |
| `bias:mode-prompt:context-selection` | systemic                        | projection      | relevance filtering omits low-visibility but required context            | precision paired with required-context recall and rework        | mode-required lenses, unknown/conflict preservation, holdout labels  | independent relevance labels remain judgmental                 | prompt evaluation owner         |
| `bias:mode-prompt:user-essentialism` | human                           | personalization | culture, identity, or past behavior becomes a durable preference         | user-specific source-class and expiry audit                     | explicit/confirmed source only; correction, withdrawal, minimization | silence is not agreement                                       | privacy and user-context owner  |
| `bias:mode-prompt:evaluator`         | human/statistical-computational | RSI             | the same model or rubric favors its own verbose reasoning profile        | evaluator disagreement and shadow replay                        | independent validation, frozen corpus/evaluator digests, dissent     | evaluators may still share model and institutional assumptions | independent evaluation owner    |
| `bias:mode-prompt:cost-quality`      | systemic                        | optimization    | token reduction or deeper reasoning is treated as quality                | prompt growth paired with false allow/block, correction, rework | non-compensatory quality floors and accepted-outcome joins           | outcome attribution remains incomplete                         | runtime cost and outcome owners |

Do not claim this loop is bias-free. Its controls make source, omission,
conflict, correction, and evaluation limits observable.

## Evaluation And RSI

Evaluate per mode on representative typical, sufficient, ambiguous,
multi-ambiguity, conflicting, negative, adversarial, correction, stale, and
high-impact cases. Freeze profile/rubric/metric catalog, prompt contract,
corpus, evaluator, model/runtime, threshold, and baseline digests.

Retain profile conformance, unnecessary operators, context precision and
required-context recall, unsupported user inference, prompt growth, false
allow/block, correction, downstream rework, and the selected mode's outcome
proxy. Join exact accepted outcomes before claiming effectiveness.

RSI changes the narrowest layer with repeated evidence: universal for a
cross-mode invariant, one mode profile for a mode-local failure, and an
expiring overlay for one task or user. Promotion requires a holdout and shadow
comparison, no protected regression, migration, rollback, and separate
candidate author, validator, decision owner, and effect owner.

## Sources And Provenance

| Source ID                                      | Authority        | Locator                                                                                                                                                   | Revision or observation        | Supports                                                               | Limitations                                                      |
| ---------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `source:mode-prompt:openai-model-guidance`     | primary-external | [OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model)                                                                       | observed 2026-08-24            | outcome/context contract, observable boundary, evaluation-bound budget | Provider/model guidance can change and needs local evaluation.   |
| `source:mode-prompt:openai-prompt-engineering` | primary-external | [OpenAI prompt engineering guide](https://developers.openai.com/api/docs/guides/prompt-engineering)                                                       | observed 2026-08-24            | outcome/context contract                                               | Provider-specific examples do not grant local authority.         |
| `source:mode-prompt:nist-sp1270`               | primary-external | [NIST SP 1270](https://doi.org/10.6028/NIST.SP.1270)                                                                                                      | NIST 2022; observed 2026-08-24 | socio-technical bias and context controls                              | AI bias taxonomy; local prompt adaptation is synthesized.        |
| `source:mode-prompt:nist-ai-rmf`               | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                                                                  | NIST 2023; observed 2026-08-24 | context, measurement, governance and feedback                          | Voluntary framework; supplies no project threshold or authority. |
| `source:mode-prompt:local-mode-governance`     | owner-document   | [AI Execution Mode Operation Governance](../../agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)                    | current branch                 | six-mode responsibilities and transition boundary                      | Structural decision support does not perform work.               |
| `source:mode-prompt:local-prompt-contract`     | owner-document   | [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)                                                         | current branch                 | portable prompt boundary and private materialization                   | Structural validity does not prove prompt quality.               |
| `source:mode-prompt:local-prompt-knowledge`    | owner-document   | [Prompt Design And Quality Engineering](prompt-design-and-quality-engineering.md)                                                                         | current branch                 | method selection and evaluation                                        | Method effects remain workload/model dependent.                  |
| `source:mode-prompt:local-rubric-governance`   | owner-document   | [Engineering Rubric Operation Governance](../../agent-loop/assessment/engineering-evaluation/rubric-operation/engineering-rubric-operation-governance.md) | current branch                 | layered non-compensatory rubrics                                       | Rubric evidence grants no effect or acceptance.                  |
| `source:mode-prompt:local-bias-control`        | owner-document   | [Contextual Knowledge And Repository Bias Control](../governance/contextual-knowledge-and-repository-bias-control.md)                                     | current branch                 | source, context, culture, bias and projection boundary                 | No local artifact can establish neutrality.                      |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `prompt architecture and independent contract-review roles`
- Method: `official provider guidance review, NIST bias/risk control comparison, local six-mode boundary analysis, contract counterexamples, and deterministic fixture validation`
- Residual uncertainty: `representative per-mode false-allow, false-block, correction, prompt-growth, and accepted-outcome populations have not yet been collected`

## Relationships

- `knowledge:ai:prompt-design-quality-engineering`
- `knowledge:ai:prompt-how-context-enrichment`
- `knowledge:governance:contextual-knowledge-bias-control`
- [Mode Reasoning Assistance Contract](../../agent-loop/meta/mode-aware-prompt-assistance/contract.md)
- [Mode-Aware Prompt Assistance Loop](../../agent-loop/meta/mode-aware-prompt-assistance/mode-aware-prompt-assistance-governance-structure.md)

## Retrieval Cues

`mode-aware prompt`, `six-mode prompt assistance`, `reasoning envelope`,
`observable reasoning obligation`, `prompt personalization`, `expiring user
rubric`, `unsupported user inference`, `prompt bias`, `reasoning budget`,
`prompt RSI`, `minimum-authority meta-loop`.

## Unknowns And Conflicts

The best profile granularity, optional-operator triggers, context precision and
recall tradeoff, per-mode budget class, and outcome effect remain unknown until
representative local evaluation exists. Concise provider guidance can conflict
with older technique-specific benchmarks that reward explicit decomposition;
treat this as a model/workload applicability question and retain the lean
profile unless a representative evaluation supports an added operator.

## Invalidation And Refresh

Refresh on mode/profile, prompt, provider/model, privacy, rubric, bias-control,
correction, or outcome evidence change. Invalidate a runtime envelope on its
objective, mode-state, target/checkpoint, consumer, evidence conflict, user
correction/withdrawal, privacy classification, or rubric expiry change.

## Non-Authority Boundary

This page and derived artifacts cannot infer user intent, choose or change a
mode, authorize sources/tools/models/effects, execute work, accept evidence, or
settle outcomes.

## Change History

- 2026-08-24: Added the six-mode-aware minimum-authority prompt assistance
  model, mode profiles, context selection, rubric/personalization, bias ledger,
  evaluation, and RSI boundaries.
