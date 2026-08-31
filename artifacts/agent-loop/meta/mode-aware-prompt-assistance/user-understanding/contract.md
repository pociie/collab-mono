# User Understanding Projection Contract

## Purpose

This package defines three provider-neutral, report-only records:

- `engineering-user-persona-projection/v1` binds task-scoped persona evidence,
  claim ceilings, permitted uses, validity, correction, and non-effects;
- `mode-user-support-projection/v1` combines the persona projection, all eight
  How-context facets, current engineering evidence, and one caller-selected
  six-mode profile into consumer-minimized support decisions.
- `mode-user-support-delivery-binding/v1` carries an admitted support
  projection through exact task, objective revision, mode-state revision,
  consumer, digest, and expiry edges while keeping individual context and team
  shared context separately sourced.

The records do not store a raw prompt, transcript, private reasoning, identity,
credential, secret, replayable approval, or runtime handle. They do not select
or change a mode, retrieve context, dispatch an agent, mutate memory or source,
grant an effect, accept output, or settle resources.

This contract, its vocabularies, schemas, examples, and Checker are the
canonical reusable owner of user-understanding and task-scoped persona
projection semantics. A Skill may guide an operator through producing or
checking these records, but it must not restate their evidence, privacy,
authority, or lifecycle rules.

## Position

```text
explicit user and current engineering evidence
  -> prompt-how-context/v1
  -> engineering-user-persona-projection/v1 when admitted
  -> caller-owned six-mode decision
  -> mode-user-support-projection/v1
  -> mode-user-support-delivery-binding/v1
       -> Default Composition consumer binding
       -> Mode Reasoning consumer binding
       -> human_agent or software-Agent consumer binding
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
  schemas/mode-user-support-delivery-binding.schema.json
  vocabularies/persona-evidence-policy.json
  vocabularies/mode-user-support-profile-policy.json
  vocabularies/user-understanding-rubric-policy.json
  vocabularies/user-understanding-metric-policy.json
  vocabularies/user-understanding-delivery-rubric-policy.json
  examples/engineering-user-persona-projection.example.json
  examples/mode-user-support-projection.investigation.example.json
  examples/mode-user-support-delivery-binding.shared-team.example.json
  research-evidence.md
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

## Delivery Binding For Individuals And Teams

The support projection is not delivered by a generic ref array. Every consumer
gets one minimized binding with `consumerBindingId`, `consumerRef`, selected
support items, selected audience-context ids, omitted context, and expiry. The
same binding digest is retained by Default Composition, Mode Reasoning, HITL
request/response evidence, and post-outcome observation.

An individual audience context uses task-local declared preference or observed
human response. A team audience context uses a team-owned policy, accepted
convention, explicit team decision, or shared-environment observation and must
also bind membership snapshot, shared engineering environment, and Bounded
Context. It cannot represent individual preference, generalize from one
member, or erase dissent. The two scopes may inform the same consumer but may
not compensate for or overwrite one another.

The delivery rubric is timely rather than one-shot. Mandatory checkpoints run
at projection admission, immediately before consumer delivery, semantic
acknowledgement, response/correction, and post-outcome join. A material digest,
consumer, objective, mode, Bounded Context, membership, correction, withdrawal,
or expiry change supersedes and rebinds only the affected consumers.

## Deterministic Checks

The checker proves:

- exact record kind, top-level shape, lifecycle, and integrity digest;
- persona evidence-class and claim-ceiling compatibility;
- consent, expiry, correction, deletion, and non-authority declarations;
- the exact eight core facets and source provenance;
- selected-mode profile and required-lens coverage;
- source-complete support-item derivation and recipient minimization;
- exact consumer, digest, expiry, individual/team scope, and invalidation
  closure for delivery bindings;
- mandatory non-compensatory rubric behavior;
- metric vocabulary and unknown handling; and
- exclusion of content-bearing private or replayable fields.

It cannot prove real user intent, consent, identity, comprehension, factual
truth, source applicability, agent competence, runtime adoption, accessibility
effectiveness, population validity, authority, or accepted outcome.

## Validation

```sh
python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/scripts/check_user_understanding_projection.py \
  --input artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/examples/engineering-user-persona-projection.example.json

python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/scripts/check_user_understanding_projection.py \
  --input artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/examples/mode-user-support-projection.investigation.example.json

python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/scripts/check_user_understanding_projection.py \
  --input artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/examples/mode-user-support-delivery-binding.shared-team.example.json

python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/scripts/test_user_understanding_projection.py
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

- [Prompt How-Context Loop Contract](../../prompt-how-context-enrichment/contract.md)
- [Mode Reasoning Assistance Contract](../contract.md)
- [Engineering Rubric Operation Contract](../../../assessment/engineering-evaluation/rubric-operation/contract.md)
- [Context Selection Hook](../../../execution-preparation/ai-execution-governance.md)
- [Multi-Turn Mode Composition Governance](../mode-composition/multi-turn-mode-composition-governance.md)
