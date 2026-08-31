# Prompt How-Context Enrichment Loop Governance Structure

## Purpose

This package defines a small, reusable, report-only loop that improves the
context for **how** to carry out an already bounded request. It assesses eight
facets—situation, background, target, constraints, considerations, execution
expectation, evidence, and avoidance—then returns either a minimized context
projection or one typed missing-context need.

It is not a general requirements agent, planner, research orchestrator, mode
router, executor, validator, or memory system. It neither rewrites the user's
goal nor owns the execution that follows.

## Artifact Layout

```text
artifacts/agent-loop/meta/prompt-how-context-enrichment/
  loop.yaml
  prompt-how-context-enrichment-governance-structure.md
  skill/prompt-how-context-enrichment-loop-operation/
    SKILL.md
    references/how-context-protocol.md
```

Runtime requests, question bodies, answers, prompt material, corrections, and
mutable state remain in caller-approved runtime-private storage. Reusable
source contains only procedure, schema, vocabularies, refs, and examples.

## Entry And Exit

Entry requires an objective, non-scope, consumer, current request ref, current
six-mode decision/ref, source revision, and caller-owned output boundary. A
mode may invoke this as a nested bounded segment; the loop cannot select or
change that mode.

Exit is exactly one of:

- `ready` with a minimized projection;
- `needs_user_context`, `needs_project_context`, or
  `needs_external_context` with one selected next need;
- `ready_with_disclosed_assumption` for a reversible, non-user-specific,
  expiring assumption;
- `bounded_incomplete` on budget or repeated fingerprint; or
- `superseded` when objective, consumer, source, or mode revision changes.

## Observable Stage Sequence

```text
bind objective and caller mode
  -> index explicit evidence into eight facets
  -> classify coverage, provenance and materiality
  -> compare opaque candidate approach signatures for unresolved facets
  -> open and route material gaps
  -> rank only eligible clarification question refs
  -> bind minimized context projection
  -> apply ephemeral rubric
  -> settle or return one typed need
```

These stages are observable decision checkpoints. They are not plan phases and
do not request, expose, or persist private chain-of-thought.

## How Each Facet Is Processed

| Facet                 | Minimum observation                                                              | Typical failure                                  | Material response                    |
| --------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------ |
| situation             | exact source/runtime/work revision and state ref                                 | stale or assumed start state                     | project/session context need         |
| background            | explicit rationale, triggering problem, or accepted decision ref                 | generic model rationale replaces user need       | user/owner context need              |
| target                | named consumer, interface, or beneficiary ref                                    | artifact form optimized for the wrong consumer   | user/consumer context need           |
| constraints           | applicable compatibility, budget, operation, security/privacy and authority refs | one visible limit hides another                  | project/external policy context need |
| considerations        | protected engineering floors and explicit task priorities                        | universal weight or inferred preference          | rubric conflict or user context need |
| execution expectation | requested end boundary and effect class                                          | research request silently becomes mutation       | user/pre-route reassessment need     |
| evidence              | success observation, verifier, and limitation refs                               | test/schema becomes the implementation mechanism | requirement/validator context need   |
| avoidance             | negative requirement, non-scope, prohibited practice, stop/rollback refs         | omission treated as permission                   | user/policy context need             |

Coverage, evidence quality, confidence, materiality, disclosure, and authority
remain separate axes. `missing` is not `false`; `not_applicable` needs an
evidence-backed scope reason.

## Materiality And Question Algorithm

For a partial, missing, or conflicting facet, form two or three bounded opaque
approach signatures. The signature contains decisions, not private reasoning.
The gap is material when signatures differ on target/artifact, mechanism,
migration/recovery, effect/risk, verification/success, or a protected tradeoff.

For each material gap, enumerate question refs and apply the first differing
criterion in this order:

1. mandatory safety, authority, privacy, semantic-integrity, or effect boundary;
2. greater expected approach change;
3. greater expected success/evidence change;
4. answer route that reaches the authoritative source;
5. lower burden and lower leading risk.

No weighted sum is calculated. Ask no question when current evidence closes the
gap. Ask no more than the configured per-round and total-round budgets. A
question body is materialized only by the caller's communication surface.

## Rubric And Metric Use

The deterministic state machine owns lifecycle, the lexicographic algorithm
owns candidate ordering, and the task rubric owns semantic evidence
classification. The rubric's universal/project/task layers expire within seven
days and cannot remove inherited mandatory or qualifying criteria.

Record facet/gap observations before metrics. Use the contract catalog for
coverage, unsupported inference, key-question yield, turn discount, burden,
projection growth, false proceed, false ask, correction, downstream rework,
and accepted-outcome joins. Metric owners must bind populations, denominators,
windows, thresholds, and response policy; this loop supplies no universal
target.

Tests and schemas validate the artifact. They are not the functional mechanism
that interprets user intent, resolves context, or implements the requested
engineering behavior.

## Six-Mode Interoperation

The same contract can be nested under all six modes:

- `communication` materializes one selected user question or disclosed
  interpretation;
- `investigation` resolves one selected project/external evidence need;
- `single_task` consumes the settled capsule before bounded execution;
- `loop` reassesses at a checkpoint or material change, not at every phase by
  default;
- `orchestration` projects the same objective and protected claims to children,
  which may narrow but not widen it; and
- `session_control` requires exact session/revision situation facts before a
  control request continues.

The caller remains responsible for a real mode transition, current memory
placement, context/tool admission, and effect authorization.

## Role Separation

| Role                         | Owns                                                        | Must not own                                         |
| ---------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| local loop owner             | ordering, budgets, record consistency, terminal disposition | source truth, mode transition, execution, acceptance |
| evidence owner               | current claim, provenance, applicability, correction        | rubric preference or effect permission               |
| rubric assessor              | facet/materiality/question/projection anchor assessment     | lifecycle transition or self-promotion               |
| question/communication owner | safe materialization and collection of the selected answer  | answering on the user's behalf                       |
| metric/calibration owner     | population, denominator, window, error labels, drift        | inferred causation or automatic promotion            |
| downstream consumer          | use of the settled capsule within its own authority         | widening objective, mode, capability, or effect      |

One local agent may produce a report-only candidate. Independent labels and
accepted outcomes are still required for false-proceed/false-ask calibration
and promotion claims.

## Guaranteed And Discovered Evidence

Guaranteed local references are the loop manifest and skill, the Prompt
How-Context Contract, its facet/metric/rubric vocabularies, the Prompt
Engineering Contract, and common rubric governance.

Discovered evidence includes the current user request and correction, active
objective/non-scope, consumer, mode and revisions, project/runtime/external
facts, candidate approach signatures, policy applicability, question answers,
outcomes, and evaluator labels. Package presence or a passing checker cannot
supply these facts.

## Governance And Guardrails

Governance defines the evidence order, typed need, projection and settlement
responsibilities. Guardrails reject duplicate/missing facets, unsupported
user-specific model assertions, untyped material gaps, compensatory scores,
non-authoritative questions, unbounded rounds, prompt/private-reasoning
retention, ready-with-open-material-gap, stale assumptions, and mode/authority
widening.

The package begins report-only. It cannot block runtime until representative
replay, independent review, privacy/accessibility review, known error rates,
migration, rollback, and an explicit control-strength decision exist.

## RSI And Maintenance

Observe rubric drift and cost after downstream outcomes can be joined. RSI may
create a candidate to improve, split, merge, deprecate, or retire a criterion,
metric, question policy, or facet treatment only when:

- the repeated failure fingerprint and affected population are explicit;
- false proceed/ask, burden, correction, unsupported inference, and rework are
  retained rather than optimized into one score;
- a holdout shows improvement without mandatory regression;
- the author, assessor, calibration owner, and promotion owner are separated;
- migration and rollback preserve old contract interpretation; and
- the task-specific rubric has expired or been superseded.

Do not create a new facet for every incident. First determine whether it is a
source, value, relation, applicability, evidence-floor, or anchor correction to
an existing facet.

## Validation

```sh
python3 artifacts/agent-loop/meta/prompt-how-context-enrichment/scripts/check_prompt_how_context.py \
  --input artifacts/agent-loop/meta/prompt-how-context-enrichment/examples/prompt-how-context.example.json \
  --pretty

python3 artifacts/agent-loop/meta/prompt-how-context-enrichment/scripts/test_prompt_how_context.py

python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/meta/prompt-how-context-enrichment
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py \
  artifacts/agent-loop/meta/prompt-how-context-enrichment
```

## Completion Criteria

The reusable package is structurally complete when the exact eight facets,
typed gaps, question ordering, ephemeral rubric, metrics, privacy boundary,
mode non-ownership, terminal consistency, and local skill pass focused
validation. Runtime effectiveness remains unproven until representative
holdout and accepted-outcome evidence exist.

## Relationships

- [Prompt How-Context Loop Contract](contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Prompt How-Context knowledge](../../../knowledge/ai/prompt-how-context-enrichment.md)
- [Runtime Context Discovery](../../observation/runtime-context-discovery/runtime-context-discovery-governance-structure.md)
- [Progressive Knowledge Research](../../work/progressive-knowledge-research/progressive-knowledge-research-governance-structure.md)
