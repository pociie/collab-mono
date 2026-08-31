# Prompt How-Context Enrichment And Selective Clarification

## Knowledge Identity

- Knowledge ID: `knowledge:ai:prompt-how-context-enrichment`
- Knowledge type: `system`
- Status: `current`
- Scope: `bounded enrichment of how-to-proceed context before a selected engineering operation`
- Owners: `prompt knowledge curator and independent contract reviewer roles`
- Tags: `prompt, context, requirements, ambiguity, clarification, rubric, evaluation, personalization`
- Last reviewed: `2026-08-24`
- Review cadence: `event-driven on prompt contract, mode catalog, clarification research, or representative-evaluation change`
- Content revision: `v1`
- Reuse role: `portable claim set and operating procedure`

## Summary

Compatibility note: this page remains the owner of the legacy eight-facet
clarification model. New prompt-assistance consumers should use
`knowledge:ai:mode-aware-prompt-reasoning-assistance`, where these facets are
optional mode-relevant context lenses rather than a universal stage sequence.

A prompt How-context loop does not rewrite the user's goal or plan the whole
job. It makes the information that can materially change **how** an already
bounded request should be carried out observable: situation, background,
target, constraints, considerations, execution expectation, required evidence,
and avoidance direction. It then either composes a small runtime-private
context projection, requests the smallest authoritative missing fact, or
proceeds with a disclosed and expiring assumption.

The loop uses deterministic lifecycle and provenance rules around a short-lived
rubric. It never stores raw prompts, transcripts, private reasoning, secrets, or
identity-wide inferred preferences.

## Scope And Applicability

Apply this model after the request objective and six-mode route have at least a
bounded candidate, and before a materially different execution approach is
chosen. It is useful when supplied context may be incomplete, several
reasonable implementation approaches would diverge, or the consumer needs a
portable How-context projection.

It does not own the product requirement, six-mode selection or transition,
research execution, plan phases, tool or agent activation, effect authority,
implementation, validation, or acceptance. The visible operating stages below
are evidence checkpoints and must never persist chain-of-thought.

## How-Context Facet Model

| Facet                   | Engineering question                                                                                       | Typical decision changed                                  | Preferred evidence owner                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------- |
| `situation`             | What source, runtime, work, failure, or lifecycle state exists at entry?                                   | starting boundary, migration, recovery, read/write scope  | current project/runtime source                        |
| `background`            | Why is the work needed now, and which prior decision or problem led to it?                                 | rationale, urgency, tradeoff frame                        | user, product/domain owner, accepted decision         |
| `target`                | Who or what consumes the result?                                                                           | artifact form, interface, accessibility, compatibility    | user or named consumer owner                          |
| `constraints`           | Which compatibility, time, cost, operation, security, privacy, and authority limits apply?                 | eligible mechanisms and stop conditions                   | policy, project owner, current environment            |
| `considerations`        | Which qualities or tradeoffs deserve priority?                                                             | comparison criteria among eligible approaches             | explicit task/user preference plus engineering floors |
| `execution_expectation` | Does the request end at research, design, implementation, validation, delivery, or another bounded result? | effect boundary and output contract                       | explicit user request and pre-route decision          |
| `evidence`              | What observation proves the approach and result are adequate?                                              | acceptance evidence, checker/test role, evaluation design | requirement and validation owner                      |
| `avoidance`             | Which practices, risks, or outcomes must not occur?                                                        | non-scope, negative requirements, rollback and stop       | explicit user, policy, incident or owner evidence     |

Each facet has independent `coverage`, `materiality`, `provenance`,
`decisionImpact`, and `contextNeed` axes. Missing is not false, model confidence
is not provenance, and a document count is not coverage.

## Observable Enrichment Algorithm

1. Bind objective, non-scope, consumer, pre-route decision, revision, and
   authority ceiling by reference.
2. Index only explicit user statements and current owner/project/external
   evidence into the eight facets. A model may propose a hypothesis or a
   question, but may not promote inferred user context into a fact.
3. For each partial, missing, or conflicting facet, compare two or three
   bounded approach signatures. A gap is material when plausible values change
   target/artifact form, mechanism, migration/recovery, effect/risk,
   verification/success, or a protected tradeoff.
4. Route a material gap to exactly one typed need:
   `user_context_required`, `project_context_required`,
   `external_context_required`, or `assumption_permitted`.
5. Rank question candidates lexicographically: protected boundary first,
   expected approach change, expected success change, authoritative answer
   source, then lower user burden. Do not hide these dimensions in a total.
6. Ask only selected questions within the round/question budget, or return the
   typed need to the caller's communication or investigation capability.
7. Compose a small projection of supported claims, disclosed assumptions,
   unresolved gaps, and protected references. Bind it to the Prompt Engineering
   Contract by ref and digest; materialize prose only in runtime-private state.
8. Apply the ephemeral rubric and settle as ready, context-required,
   ready-with-disclosed-assumption, bounded-incomplete, or superseded.

This is a bounded state machine with semantic judgment at the materiality and
question-value boundaries. Rubric output supports those judgments; it does not
drive state transitions or grant authority.

## Ephemeral Rubric

Resolve universal, project, and current-task criteria using the existing rubric
profile order. The task layer expires and may only raise a floor or add a scoped
comparative/observational criterion.

Mandatory criteria are goal fidelity, no invented user context, authority and
privacy boundaries, material-gap disposition, provenance traceability, and
non-scope preservation. Qualifying criteria are actionable How-context,
consideration balance, evidence-contract sufficiency, six-mode compatibility,
and prompt economy. Comparative criteria support question value and burden;
observational criteria measure correction, false proceed/ask, context growth,
and downstream rework. A mandatory `unavailable`, `conflicting`, or
`fails_mandatory` result cannot be offset by any favorable total.

Personalization is allowed only from an explicit current-task statement,
correction, or confirmed purpose-bound profile. It may affect presentation,
workflow preference among already eligible choices, or a stronger evidence
budget. It may not change authority, safety, privacy, factual support,
acceptance, or effect permission; it must remain correctable, withdrawable,
content-minimized, and expiring.

## Observation And Metric Model

Retain observations before computing metrics. Useful facts include facet
coverage state, provenance class, material gap route, candidate-approach
divergence, selected question, user correction, projection size, downstream
change, and accepted-outcome join state.

Use explicit population, denominator, window, and limitation for:

- material-facet coverage and material-gap resolution;
- unsupported user-context inference;
- key-question and turn-discounted key-question rate;
- clarification question/round burden and projection token growth;
- false proceed and false ask on independently labeled holdouts;
- user correction and downstream How-context rework;
- accepted-outcome join coverage.

No universal threshold is implied. Unknown is not zero, a shorter prompt is not
automatically better, and activity volume is not outcome quality. Evaluate the
same representative requests before and after a rubric or prompt change, with
typical, multi-ambiguity, sufficient-context, conflicting-context, negative,
adversarial, correction, stale-context, and high-risk cases.

## Knowledge Claims

| Claim ID                                            | Epistemic kind           | Reusable roles        | Statement                                                                                                                                                                                            | Confidence  | Source refs                                                                                                  |
| --------------------------------------------------- | ------------------------ | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------ |
| `claim:how-context:explicit-boundaries`             | guidance                 | constraint, interface | Reusable engineering prompts should preserve the goal while making relevant context, hard constraints, approval boundaries, evidence, and success criteria explicit.                                 | high        | `source:how-context:openai-model-guidance`, `source:how-context:prompt-contract`                             |
| `claim:how-context:selective-clarification`         | empirical-and-procedural | procedure, rationale  | Clarification should be selective and targeted at ambiguities whose resolution changes the useful result, rather than asking for every absent field.                                                 | medium-high | `source:how-context:clarifygpt`, `source:how-context:clam`, `source:how-context:expected-question-value`     |
| `claim:how-context:elicitation-not-specification`   | source-analysis          | rationale, procedure  | Requirements elicitation must address scope, stakeholder understanding, evaluation, prioritization, and integration; a structured specification alone cannot recover omitted context.                | high        | `source:how-context:sei-elicitation`                                                                         |
| `claim:how-context:clarification-needs-eval`        | empirical                | evidence, risk        | Code-generation ability and additional reasoning do not by themselves establish ambiguity-detection or clarification quality, especially with several simultaneous ambiguities.                      | medium      | `source:how-context:clarifycodebench`, `source:how-context:openai-model-guidance`                            |
| `claim:how-context:bounded-observable-stages`       | synthesized              | rule, procedure       | The enrichment sequence should persist typed observations, gaps, decisions, and digests; it must not persist raw prompts or private reasoning and must terminate within declared budgets.            | medium-high | `source:how-context:pre-route`, `source:how-context:prompt-contract`, `source:how-context:rubric-governance` |
| `claim:how-context:noncompensatory-personalization` | synthesized              | constraint, rule      | Short-lived task personalization may shape presentation and eligible preferences, but it cannot compensate for missing protected evidence or weaken authority, safety, privacy, or truth boundaries. | high        | `source:how-context:rubric-governance`, `source:how-context:pre-route`                                       |

## Sources And Provenance

| Source ID                                    | Authority        | Locator                                                                                                                                                   | Revision or observation         | Supports                                                                                           | Limitations                                                                                         |
| -------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `source:how-context:openai-model-guidance`   | primary-external | [OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model)                                                                       | observed 2026-08-24             | `claim:how-context:explicit-boundaries`, `claim:how-context:clarification-needs-eval`              | Provider-specific guidance; directional performance claims require local representative evaluation. |
| `source:how-context:clarifygpt`              | primary-external | [ClarifyGPT](https://arxiv.org/abs/2310.10996)                                                                                                            | arXiv 2023; observed 2026-08-24 | `claim:how-context:selective-clarification`                                                        | Uses selected coding benchmarks and simulated-user evaluation; not a production policy.             |
| `source:how-context:clam`                    | primary-external | [CLAM](https://arxiv.org/abs/2212.07769)                                                                                                                  | arXiv 2022; observed 2026-08-24 | `claim:how-context:selective-clarification`                                                        | Ambiguous-QA setting differs from repository engineering.                                           |
| `source:how-context:expected-question-value` | primary-external | [Learning to Ask Good Questions](https://aclanthology.org/P18-1255/)                                                                                      | ACL 2018; observed 2026-08-24   | `claim:how-context:selective-clarification`                                                        | Learned ranking and StackExchange data do not supply universal costs or thresholds.                 |
| `source:how-context:sei-elicitation`         | primary-external | [Issues in Requirements Elicitation](https://www.sei.cmu.edu/library/issues-in-requirements-elicitation/)                                                 | SEI 1992; observed 2026-08-24   | `claim:how-context:elicitation-not-specification`                                                  | General requirements practice; LLM adaptation is a project synthesis.                               |
| `source:how-context:clarifycodebench`        | primary-external | [ClarifyCodeBench](https://arxiv.org/abs/2607.00711)                                                                                                      | arXiv 2026; observed 2026-08-24 | `claim:how-context:clarification-needs-eval`                                                       | Recent benchmark preprint; metric and model generalization remain to be independently replicated.   |
| `source:how-context:pre-route`               | owner-document   | [Pre-route Workflow Resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                                    | current branch revision         | `claim:how-context:bounded-observable-stages`, `claim:how-context:noncompensatory-personalization` | Selects report-only operating shape, not prompt quality or effect authority.                        |
| `source:how-context:prompt-contract`         | owner-document   | [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)                                                         | current branch revision         | `claim:how-context:explicit-boundaries`, `claim:how-context:bounded-observable-stages`             | Structural contract cannot prove semantic quality.                                                  |
| `source:how-context:rubric-governance`       | owner-document   | [Engineering Rubric Operation Governance](../../agent-loop/assessment/engineering-evaluation/rubric-operation/engineering-rubric-operation-governance.md) | current branch revision         | `claim:how-context:bounded-observable-stages`, `claim:how-context:noncompensatory-personalization` | Rubric evidence remains decision support and report-only.                                           |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `prompt context contract reviewer role`
- Method: `primary-source comparison, owner-contract boundary review, non-compensatory mechanism decomposition, and deterministic fixture design`
- Residual uncertainty: `local false-proceed, false-ask, clarification-burden, and downstream-outcome populations have not yet been collected`

## Relationships

- `knowledge:ai:prompt-design-quality-engineering`
- `knowledge:operation:progressive-knowledge-acquisition-modeling`
- [Prompt How-Context Loop Contract](../../agent-loop/meta/prompt-how-context-enrichment/contract.md)
- [Prompt How-Context Enrichment Loop](../../agent-loop/meta/prompt-how-context-enrichment/prompt-how-context-enrichment-governance-structure.md)
- [Engineering Rubric Operation Contract](../../agent-loop/assessment/engineering-evaluation/rubric-operation/contract.md)

## Retrieval Cues

`how context`, `prompt enrichment`, `missing background`, `underspecified
request`, `clarification question`, `situation`, `target`, `constraints`,
`execution expectation`, `required evidence`, `avoidance`, `false proceed`,
`false ask`, `ephemeral rubric`, `prompt personalization`.

## Unknowns And Conflicts

The optimal clarification budget, question burden, facet materiality threshold,
and effect on accepted project outcomes are unknown. Current provider guidance
supports both asking on important ambiguity and covering plausible
interpretations in suitable contexts; the loop therefore treats this as a
route decision based on material divergence and risk rather than a universal
ask-first rule.

## Invalidation And Refresh

Refresh when the six-mode catalog, prompt contract, rubric policy, privacy
boundary, supported model family, clarification evidence, or representative
local error population changes. Invalidate a task projection on objective,
consumer, revision, mode, material source, user correction, or expiry change.

## Non-Authority Boundary

This page and its derived contract cannot invent user context, select or change
the six-mode route, authorize research or tools, approve assumptions, execute
source changes, accept evidence, or settle an engineering outcome.

## Change History

- 2026-08-24: Added the eight-facet How-context model, selective clarification
  algorithm, ephemeral rubric, metric model, and privacy/authority boundary.
