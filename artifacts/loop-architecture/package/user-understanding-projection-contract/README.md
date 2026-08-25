# User Understanding Projection Contract

## Purpose

This package defines two provider-neutral, report-only records:

- `engineering-user-persona-projection/v1` binds task-scoped persona evidence,
  claim ceilings, permitted uses, validity, correction, and non-effects;
- `mode-user-support-projection/v1` combines the persona projection, all eight
  How-context facets, current engineering evidence, and one caller-selected
  six-mode profile into consumer-minimized support decisions.

The records do not store a raw prompt, transcript, private reasoning, identity,
credential, secret, replayable approval, or runtime handle. They do not select
or change a mode, retrieve context, dispatch an agent, mutate memory or source,
grant an effect, accept output, or settle resources.

## Position

```text
explicit user and current engineering evidence
  -> prompt-how-context/v1
  -> engineering-user-persona-projection/v1 when admitted
  -> caller-owned six-mode decision
  -> mode-user-support-projection/v1
  -> mode-reasoning-envelope/v1 and consumer context selection
  -> runtime-private prompt materialization
```

Persona evidence and How-context remain independently valid records. The support
projection references them and cannot rewrite either source.

## Package Layout

```text
user-understanding-projection-contract/
  README.md
  schemas/engineering-user-persona-projection.schema.json
  schemas/mode-user-support-projection.schema.json
  vocabularies/persona-evidence-policy.json
  vocabularies/mode-user-support-profile-catalog.json
  vocabularies/user-understanding-rubric-catalog.json
  vocabularies/user-understanding-metric-catalog.json
  examples/engineering-user-persona-projection.example.json
  examples/mode-user-support-projection.investigation.example.json
  scripts/check_user_understanding_projection.py
  scripts/test_user_understanding_projection.py
```

## Persona Projection

Every attribute binds one persona dimension, opaque value ref, evidence refs,
coverage, permitted uses, prohibited uses, validity, and correction treatment.
`declared_preference`, `observed_human_response`, and `synthetic_simulation`
remain separate. A synthetic item cannot support a task-user attribute, and an
observed item cannot make a population claim.

Claim ceilings are non-compensatory. An item cannot use confidence, rubric
weight, repeated occurrence, or model agreement to become permission,
expertise, identity, reviewer independence, comprehension, approval,
acceptance, or effect authority.

## Mode User-Support Projection

The record carries every core facet exactly once, mode-only lens bindings,
persona bindings, engineering evidence refs, derived support items,
recipient-specific disclosure, rubric results, observations, invalidation, and
terminal disposition.

Only these support kinds are permitted:

- `interaction_presentation`;
- `artifact_projection`;
- `evidence_budget`;
- `eligible_workflow_preference`;
- `clarification_priority`;
- `accessibility_accommodation`;
- `risk_escalation`;
- `collaboration_interface`.

Every support item names the exact facet, persona attribute, and engineering
evidence refs used in its derivation. It may narrow presentation or eligible
workflow choice; it may not change truth, authority, safety, privacy, factual
evidence strength, reviewer competence, effect permission, acceptance, or
settlement.

## Deterministic Checks

The checker proves:

- exact record kind, top-level shape, lifecycle, and integrity digest;
- persona evidence-class and claim-ceiling compatibility;
- consent, expiry, correction, deletion, and non-authority declarations;
- the exact eight core facets and source provenance;
- selected-mode profile and required-lens coverage;
- source-complete support-item derivation and recipient minimization;
- mandatory non-compensatory rubric behavior;
- metric vocabulary and unknown handling; and
- exclusion of content-bearing private or replayable fields.

It cannot prove real user intent, consent, identity, comprehension, factual
truth, source applicability, agent competence, runtime adoption, accessibility
effectiveness, population validity, authority, or accepted outcome.

## Validation

```sh
python3 artifacts/loop-architecture/package/user-understanding-projection-contract/scripts/check_user_understanding_projection.py \
  --input artifacts/loop-architecture/package/user-understanding-projection-contract/examples/engineering-user-persona-projection.example.json

python3 artifacts/loop-architecture/package/user-understanding-projection-contract/scripts/check_user_understanding_projection.py \
  --input artifacts/loop-architecture/package/user-understanding-projection-contract/examples/mode-user-support-projection.investigation.example.json

python3 artifacts/loop-architecture/package/user-understanding-projection-contract/scripts/test_user_understanding_projection.py
```

## Adoption And RSI

Initial use is shadow/report-only. Compare the same labeled workload with and
without the support projection. Include sufficient context, missing context,
conflict, correction, stale persona, accessibility, synthetic leakage,
authority attacks, mode transition, nested segment, orchestration disclosure,
and negative-transfer cases.

Promotion requires per-mode false-proceed and false-ask evidence, unsupported
inference and disclosure evidence, accepted-outcome joins, independent privacy
and accessibility review, migration, rollback, named rubric and metric owners,
and separate acceptance. The projection cannot evaluate or promote itself.

## Related Contracts

- [User Understanding And Persona Governance](../../core/user-understanding-and-persona-governance.md)
- [Prompt How-Context Contract](../prompt-how-context-contract/README.md)
- [Mode Reasoning Assistance Contract](../mode-reasoning-assistance-contract/README.md)
- [Engineering Rubric Operation Contract](../engineering-rubric-operation-contract/README.md)
- [Context Selection Hook](../../hooks/context-selection.md)
- [Multi-Turn Mode Composition Governance](../../core/multi-turn-mode-composition-governance.md)
