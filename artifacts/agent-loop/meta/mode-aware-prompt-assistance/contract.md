# Mode Reasoning Assistance Contract

## Purpose

`mode-reasoning-envelope/v1` is the provider-neutral, report-only interface
between an already selected six-mode decision and runtime-private prompt
materialization. It compiles the selected mode's observable reasoning
obligations, decision-relevant context lenses, non-compensatory rubric stack,
advisory reasoning-budget hint, stop conditions, and outcome observations.

The envelope does not store or request chain-of-thought. An operator such as
`conflict_and_bias_analysis` names a result obligation that can be inspected;
it is not a transcript of how a model reasoned.

## Responsibility Boundary

The meta-loop may:

- consume one caller-owned mode decision and exact revision;
- resolve the matching mode reasoning profile;
- include only purpose-bound context claims relevant to required operators;
- bind universal, mode, expiring task, and expiring user rubric layers;
- emit a minimized envelope or a typed context/incompatibility result; and
- recommend an advisory reasoning-budget class to the separate runtime owner.

It may not select or change a mode, fetch knowledge, call a tool, grant a
capability or effect, choose a model, set reasoning effort, dispatch an agent,
advance a phase, mutate memory or source, accept output, or settle resources.

## Position

```text
request
  -> six-mode structural decision
  -> optional mode-user-support-projection/v1
  -> explicit absent-or-exact mode-user-support-delivery-binding/v1
  -> mode reasoning assistance meta-loop
  -> Prompt Engineering Contract and runtime-private prompt materialization
  -> instruction admission and context-tool-memory binding
  -> selected mode execution
  -> observations and accepted-outcome join
  -> independently governed RSI
```

Mode selection remains owned by the routing and transition contracts. A mode
change invalidates the envelope. A bounded lower-mode segment gets a narrower
child envelope and cannot settle the parent obligation.

## Observable Meta-Loop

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

There is no execution state. Exact structure belongs to the schema/checker,
ordering belongs to the state machine and operator dependencies, semantic
fitness belongs to rubrics, and authority belongs to named external owners.

## Mode Reasoning Profiles

| Mode              | Required observable reasoning obligations                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `communication`   | align intent, fence the response, bind evidence/caveats, compose the bounded response                                                                      |
| `investigation`   | frame the question, select source strategy, analyze conflict/bias, produce a calibrated finding                                                            |
| `single_task`     | bind target, select mechanism, fence effects, align validation, state completion boundary                                                                  |
| `loop`            | read checkpoint, assess delta, choose the next bounded action, use validation feedback, test convergence/stop                                              |
| `orchestration`   | decompose work, bind dependency/ownership, contract contributions, apply selected-architecture completion and result composition, preserve dissent, settle |
| `session_control` | identify session, fence revision, validate control preconditions, bind transition/recovery, reconcile receipt                                              |

The machine-readable owner is
[`vocabularies/mode-reasoning-profile-policy.json`](vocabularies/mode-reasoning-profile-policy.json).
Required operators are always present and ordered. Optional operators are
activated only for a named risk or failure class. Prohibited operators fence
responsibility creep.

## Context Lenses And Personalization

Situation, background, target, constraints, considerations, execution
expectation, evidence, and avoidance are reusable context lenses rather than an
eight-step checklist. The catalog also provides source, dependency,
checkpoint, contributor, and session lenses used only by relevant modes.

Every included claim binds purpose, source class, relevant operator refs, and
evidence. `model_hypothesis` may identify an omission or candidate but cannot
be included as user-specific context. Confirmed user profiles and task/user
rubric overlays are purpose-bound, correctable, withdrawable, minimized, and
expire within seven days.

An in-flight requirement first produces a validated Context Resolution
reconciliation decision. A changed requirement-scope, active-phase-contract,
mode-state, or Projection digest supersedes the affected reasoning envelope;
append-only conversation history is not an eligible replacement. In-context
examples are optional context claims, not instructions or facts. Their semantic
fit, output and authority-contract compatibility, validation, rejection
reasons, order/position robustness, model revision, and workload evidence stay
observable outside private prompt material.

Personalization may change presentation, eligible workflow preference, or an
evidence budget. It cannot change truth, authority, safety, privacy, effect
permission, acceptance, or settlement.

When a bounded persona is used, consume a validated
[`mode-user-support-projection/v1`](./user-understanding/contract.md)
through a validated `mode-user-support-delivery-binding/v1` bound to the same
objective revision, mode-state revision, exact consumer binding, digest, and
expiry. Explicit `null` means that no user-support projection was selected; a
generic context-ref array cannot stand in for the typed binding. The projection
supplies source-complete support claims; it does not
become a reasoning operator or instruction. Each agent or nested segment
receives only the support items required by its responsibility. A mode change,
user correction, consent change, team membership or Bounded Context change,
source revision, or expiry supersedes the affected consumer binding and
requires re-projection before envelope reuse.

## Rubric Stack

Apply layers in this order:

```text
universal protected criteria
  -> selected mode criteria
  -> expiring task criteria
  -> expiring user criteria
```

Later layers may narrow scope or raise an evidence floor; they cannot weaken an
earlier layer. There is no aggregate score. A mandatory failure produces
`incompatible`; unavailable, conflicting, or partial mandatory evidence
produces `require_context`. Comparative criteria order only alternatives that
already satisfy every protected condition.

## Reasoning Budget Boundary

`economy`, `balanced`, and `deep` are advisory classes. The envelope must name
the separate runtime/model-cost owner. The hint neither selects a model nor
sets provider reasoning parameters. Promotion of a larger budget requires a
representative evaluation showing a material quality gain.

## Metrics And RSI

The metric catalog separates cross-mode conformance, context precision/recall,
unnecessary operator activation, unsupported user inference, prompt growth,
false allow/block, correction, downstream rework, and accepted-outcome joins
from mode-specific measures. Every metric needs a population, denominator or
explicit non-ratio shape, window, state, and limitation. Unknown is not zero
and no universal threshold is supplied.

RSI operates per mode and operator. A cross-mode repeated failure may change a
universal profile; a mode-local failure changes only that mode; one-task or
one-user preferences remain expiring overlays. Candidate author, independent
validator, decision owner, and effect owner remain separate. Freeze baseline,
profile, corpus, evaluator, and threshold digests before replay; require
holdout, shadow comparison, migration, rollback, and separate acceptance.

## Legacy Compatibility

`prompt-how-context/v1` remains readable and report-only. It is no longer the
preferred new-consumer contract. Its eight facets map to context lenses through
[`vocabularies/legacy-how-context-mapping.json`](vocabularies/legacy-how-context-mapping.json).
The mapping grants no semantic completion and cannot manufacture a selected
mode, reasoning operator, or rubric result. Retirement needs semantic consumer
closure, migration, rollback, and a separate owner decision.

## Layout

```text
mode-reasoning-assistance-contract/
  README.md
  schemas/mode-reasoning-envelope.schema.json
  vocabularies/mode-reasoning-profile-policy.json
  vocabularies/mode-reasoning-rubric-policy.json
  vocabularies/mode-reasoning-metric-policy.json
  vocabularies/legacy-how-context-mapping.json
  examples/mode-reasoning-envelope.example.json
  scripts/check_mode_reasoning_envelope.py
  scripts/test_mode_reasoning_envelope.py
```

## Validation

```sh
python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/scripts/check_mode_reasoning_envelope.py \
  --input artifacts/agent-loop/meta/mode-aware-prompt-assistance/examples/mode-reasoning-envelope.example.json \
  --pretty

python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/scripts/test_mode_reasoning_envelope.py
```

The checker proves catalog binding, mode/profile consistency, required and
prohibited operator rules, context provenance, rubric non-compensation,
ephemeral expiry, privacy, terminal consistency, metric shape, and integrity.
It cannot prove factual truth, model competence, actual runtime adoption,
reasoning quality, user agreement, effect authorization, or accepted outcomes.

## Related Contracts

- [AI Execution Mode Operation Governance](ai-execution-mode-operation-governance.md)
- [AI Execution Mode Composition Contract](./mode-composition/contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Component Interoperability Rubric Contract](../../assessment/engineering-evaluation/component-interoperability/contract.md)
- [Legacy Prompt How-Context Loop Contract](../prompt-how-context-enrichment/contract.md)
- [User Understanding Projection Contract](./user-understanding/contract.md)
