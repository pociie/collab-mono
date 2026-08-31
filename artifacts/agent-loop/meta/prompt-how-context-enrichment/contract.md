# Prompt How-Context Enrichment Loop Contract

> Compatibility status: `prompt-how-context/v1` remains readable and
> report-only for existing consumers. New six-mode prompt-assistance consumers
> should use the [Mode Reasoning Assistance Contract](../mode-aware-prompt-assistance/contract.md).
> Eight facets map to context lenses only; the legacy record cannot derive a
> mode profile, reasoning operators, rubric completion, runtime adoption, or
> authority.

## Purpose

`prompt-how-context/v1` is the provider-neutral, report-only record for the
small context-enrichment loop that clarifies **how** an already bounded user
request should be carried out. It represents eight independently observable
facets:

`situation`, `background`, `target`, `constraints`, `considerations`,
`execution_expectation`, `evidence`, and `avoidance`.

The record binds provenance, material gaps, candidate-approach divergence,
selected clarification questions, an expiring task rubric, metric observations,
the resulting context projection, and a terminal disposition. It contains no
raw prompt, question body, transcript, private reasoning, secret, runtime
handle, or identity-wide user profile.

## Responsibility Boundary

The contract owns only the How-context assessment and projection interface. It
does not own:

- user-goal or product-requirement revision;
- six-mode selection, combination, or transition;
- plan phase or workflow architecture selection;
- knowledge/tool/skill/MCP discovery or execution;
- agent dispatch, implementation, validation, acceptance, or effects; or
- durable personal memory.

A missing fact is emitted as a typed need for the caller's `communication`,
`investigation`, project-context, or other authorized capability. This contract
does not fetch the fact itself.

## Loop-Local Layout

```text
prompt-how-context-enrichment/
  contract.md
  schemas/prompt-how-context.schema.json
  policy/how-context-facets.policy.json
  policy/how-context-metrics.policy.json
  policy/ephemeral-how-rubric.policy.json
  examples/prompt-how-context.example.json
  scripts/check_prompt_how_context.py
  scripts/test_check_prompt_how_context.py
```

## Operating Algorithm

1. Bind objective, consumer, non-scope, pre-route revision, and effect ceiling.
2. Map explicit observations to every facet and preserve `missing`,
   `conflicting`, and `not_applicable`.
3. For an unresolved facet, compare two or three opaque approach signatures.
   A gap is material when plausible values change artifact/target, mechanism,
   migration/recovery, effect/risk, verification/success, or tradeoff.
4. Route each material gap to exactly one of
   `user_context_required`, `project_context_required`,
   `external_context_required`, or `assumption_permitted`.
5. Rank question refs lexicographically: mandatory boundary, expected approach
   change, expected success change, authoritative source, and lower burden.
6. Ask only the selected refs within the declared round/question budget, or
   return the typed need to the caller.
7. Bind the minimized runtime-private context projection and Prompt Engineering
   Contract by ref and digest.
8. Apply the expiring non-compensatory rubric and settle. Reassess from current
   facts after any answer, correction, source revision, objective change, mode
   change, or expiry.

The state machine controls lifecycle. The ephemeral rubric classifies semantic
evidence. The lexicographic rule ranks question candidates. None substitutes
for another.

## Provenance And Assumption Rules

`explicit_user`, `project_evidence`, and `external_evidence` may support a
facet when the cited source is current and applicable. `model_hypothesis` may
only propose a gap, candidate approach, or disclosed assumption; it cannot be
recorded as a supported user situation, background, culture, preference,
constraint, or desired outcome.

An assumption is eligible only when the gap route permits it, the effect is
reversible and within existing authority, the assumption is explicit in the
projection, it has an expiry, and no mandatory rubric criterion fails. A user
correction invalidates it immediately.

## User-Understanding Interoperation

The eight facets describe the current work context; they are not persona
dimensions or a durable user profile. When current-task personalization is
material, bind a separately validated
[`engineering-user-persona-projection/v1`](../mode-aware-prompt-assistance/user-understanding/contract.md)
and let the caller create a `mode-user-support-projection/v1` only after the
effective mode is selected. The support projection may derive presentation,
artifact, evidence-budget, eligible-workflow, clarification, accessibility,
risk-escalation, or collaboration assistance from explicit refs. It cannot
rewrite facet coverage, manufacture a missing user fact, select a mode, or
change truth, authority, safety, privacy, effect permission, acceptance, or
settlement.

## Ephemeral Rubric

The [rubric policy](policy/ephemeral-how-rubric.policy.json) specializes the
common Engineering Rubric Operation profile for one task and at most seven
days. It uses `mandatory`, `qualifying`, `comparative`, and `observational`
criteria with visible anchors. It has no aggregate score.

Mandatory or qualifying `unavailable`, `conflicting`, or `fails_mandatory`
results keep the relevant boundary open. A task profile may add a stricter
criterion or evidence floor; it cannot delete or weaken the universal/project
criteria. Personalization is limited to explicit current-task evidence and
must be correctable, withdrawable, content-minimized, and expiring.

## Observation And Metrics

The [metric policy](policy/how-context-metrics.policy.json) separates
facts, metrics, rubric signals, decisions, and accepted outcomes. Every metric
declares a population, denominator, window, state, and limitation. Required
families cover:

- material facet coverage and material gap resolution;
- unsupported user-context inference;
- key-question yield and turn-discounted yield;
- clarification and context-growth burden;
- false proceed, false ask, correction, and downstream rework; and
- accepted-outcome join coverage.

Unknown is not zero. No universal threshold is defined. Prompt length,
questions, turns, model confidence, or rubric totals cannot stand in for an
accepted outcome.

## Six-Mode Interoperation

The caller supplies the effective mode reference. This contract never changes
it.

| Effective mode    | How-context use                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `communication`   | ask the selected user-owned question or state a disclosed interpretation                      |
| `investigation`   | resolve selected project/external evidence needs without mutation                             |
| `single_task`     | bind exact target, effect, evidence, and avoidance context before the bounded change          |
| `loop`            | re-evaluate on checkpoint or material facet change; do not turn these stages into plan phases |
| `orchestration`   | project the same settled capsule to assignments; each assignment may only narrow it           |
| `session_control` | require exact session/revision situation evidence and preserve the saved primary mode         |

Mode transitions remain governed by the mode-transition contract. A
How-context disposition is input evidence only.

## Validation

```sh
python3 artifacts/agent-loop/meta/prompt-how-context-enrichment/scripts/check_prompt_how_context.py \
  --input artifacts/agent-loop/meta/prompt-how-context-enrichment/examples/prompt-how-context.example.json \
  --pretty

python3 artifacts/agent-loop/meta/prompt-how-context-enrichment/scripts/test_prompt_how_context.py
```

The checker proves declared shape, coverage, provenance, non-compensation,
ranking, privacy, and terminal consistency. It cannot prove the user's real
intent, question usefulness, factual truth, evaluator independence, local
threshold validity, downstream outcome, or runtime adoption.

## Promotion And RSI Boundary

Initial use is report-only. Calibrate on independently labeled typical,
sufficient-context, single-ambiguity, multi-ambiguity, conflicting, negative,
adversarial, correction, stale, and high-risk requests. Compare the same
workload before and after change; inspect false proceed, false ask, user burden,
unsupported inference, accepted-outcome join, and downstream rework.

RSI may propose criterion, anchor, question-ranking, budget, or projection
changes only from digest-bound evidence. Promotion requires holdout replay,
independent review, privacy/accessibility review, migration, rollback, named
rubric/metric owners, and separate owner acceptance. The rubric cannot assess
and promote itself.

## Related Governance

- [Prompt How-Context knowledge](../../../knowledge/ai/prompt-how-context-enrichment.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Engineering Rubric Operation Governance](../../assessment/engineering-evaluation/rubric-operation/engineering-rubric-operation-governance.md)
- [Engineering Rubric Operation Contract](../../assessment/engineering-evaluation/rubric-operation/contract.md)
- [Algorithm Mechanism Assessment Contract](../../assessment/engineering-evaluation/algorithm-mechanism-assessment/contract.md)
- [Pre-route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Multi-Turn Mode Composition Governance](../mode-aware-prompt-assistance/mode-composition/multi-turn-mode-composition-governance.md)
- [User Understanding Projection Contract](../mode-aware-prompt-assistance/user-understanding/contract.md)
