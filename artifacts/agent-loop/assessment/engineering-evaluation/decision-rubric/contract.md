# Engineering Decision Rubric Contract

## Purpose

`engineering-decision-rubric-contract/v1` is the provider-neutral,
report-only contract family for classifying follow-up-loop necessity,
follow-up structure selection, reusable-component disposition, and immutable
candidate validation. It turns engineering goals, component responsibility,
quality-attribute scenarios, evidence, counterevidence, uncertainty, and
existing alternatives into closed dispositions without creating execution or
authority effects.

The contract is decision support. A valid assessment does not select a plan or
phase, assign an agent, admit an instruction, authorize an effect, accept a
candidate, integrate a contribution, promote a component, or activate a
successor.

## Package Layout

```text
engineering-decision-rubric-contract/
  README.md
  schemas/
    engineering-rubric-definition.schema.json
    engineering-rubric-profile.schema.json
    engineering-rubric-assessment.schema.json
    engineering-rubric-evaluation-cases.schema.json
    engineering-rubric-source-bundle.schema.json
  vocabularies/
    component-responsibility-policy.json
    engineering-rubric-definition.json
  profiles/
    six-mode-follow-up.profile.json
  examples/
    engineering-rubric-assessment.example.json
    engineering-rubric-assessor-prompt-contract.example.json
    engineering-rubric-evaluation-cases.json
    engineering-rubric-source-bundle.example.json
  scripts/
    check_engineering_decision_rubric.cjs
    test_check_engineering_decision_rubric.cjs
```

## Role Separation

The family keeps five records distinct:

1. `follow_up_necessity` decides whether another bounded loop is due;
2. `follow_up_selection` identifies a smallest report-only structure candidate;
3. `component_reuse_disposition` distinguishes reuse, composition,
   improvement, report-only candidacy, task retention, and retirement;
4. `candidate_validation` evaluates one immutable candidate; and
5. plan selection, readiness, authority, acceptance, integration, promotion,
   and activation remain separately owned.

## Guaranteed And Discovered Evidence

Guaranteed local references are the package schemas, vocabularies, profile,
checker, and prompt-contract boundary at the exact bound digests. Source facts,
component coverage, human selections, review outcomes, accepted outcomes, and
population joins are discovered evidence; they must be supplied through an
exact source bundle and never inferred from package existence or a passing
fixture.

## Governance And Guardrails

Governance defines who owns criteria, thresholds, review, lifecycle, and later
selection or acceptance decisions. Deterministic guardrails enforce closed
shape, evidence relationships, decision precedence, privacy, integrity, and
none-effect outputs. A guardrail finding cannot grant governance authority, and
a governance decision cannot make malformed or privacy-ineligible evidence
valid.

## Non-Compensatory Decision Order

Criteria have one of four kinds:

- `mandatory`: one failure blocks; unavailable or conflicting evidence returns
  context rather than a favorable result;
- `qualifying`: all activated minimum conditions must be supported before an
  eligible result;
- `comparative`: compares alternatives that already passed mandatory and
  qualifying criteria;
- `observational`: records learning and limitations but never blocks or
  promotes by itself.

Named anchors are `not_applicable`, `unavailable`, `conflicting`,
`fails_mandatory`, `partially_supported`, `supported`, and
`independently_verified`. The checker rejects scalar score, weight, rating,
average, and total fields so a favorable aggregate cannot conceal a mandatory
failure.

## AI And Deterministic Responsibility

The model-backed assessor may activate semantic criteria, propose
quality-attribute scenarios, map evidence and counterevidence, compare existing
coverage, and explain alternatives. The exact
`prompt-engineering-contract/v1` record stores only refs, digests, methods,
budgets, failure controls, evaluation classes, and privacy boundaries.

The deterministic checker owns schema closure, catalog/profile bindings,
ref-and-digest source identity, closed quality scenarios, scoped-criterion
parenting, mandatory criterion coverage, precedence, evidence-to-current-fact
coherence, independent-validator evidence, duplicate identities, exact
component class, existing-coverage and retirement ordering, partial-join
metric suppression, correction/withdrawal invalidation, bounded fact values,
canonical integrity, executed-case oracle agreement, and
`authorityEffect: none`. Humans or existing policy owners retain material
thresholds, disputed meaning, exceptions, residual risk, acceptance, and
promotion.

The assessment binds one `engineering-rubric-source-bundle/v1`. A favorable
anchor cannot cite an arbitrary ref: its evidence must resolve to a current,
applicable, non-unavailable fact whose metadata agrees with that exact bundle.
The bundle also names each source's evidence role and supported criterion IDs,
so swapping in unrelated but current evidence is rejected.
Each evidence reference may be owned by exactly one fact. Duplicate ownership
is treated as ambiguous and rejected before evidence can support a claim,
criterion, coverage result, or independent-validation disposition; fact order
therefore cannot select which contradictory value survives.
Terminal independent validation additionally requires both a validator ref and
coherent evidence. Prompt specialization uses a non-circular profile projection
digest that excludes the prompt digest while the profile separately binds the
complete prompt-contract digest.

The CLI derives each loaded source identity from its repository-relative path.
This keeps the tracked example exact while allowing a private, sanitized live
source bundle under `.collab/memory/**` to be checked without copying its
content into a tracked example. Fact values are boolean or null only; a
favorable evidence edge requires `true`, while categorical meaning belongs in
bounded, credential-safe refs. An assessment transitively validates its exact
source bundle and every declared supported criterion. Evaluation observations
are derived from a checker-owned oracle for each recognized input fixture,
never from the fixture's declared `expected` value.

Closed quality scenarios name only their owning criteria and the loaded
knowledge source whose digest is recomputed from the loaded knowledge file.
The assessor prompt's knowledge projection binds the same identity and digest.
A profile-added criterion must stay in its framework parent's decision family,
scenario, component applicability, quality tier, and criterion-kind strength;
it cannot turn a non-mandatory parent into a hard gate.

Higher-mode context cases accept only registered missing-fact names for the
claimed mode. Metamorphic cases bind distinct surface digests, equal semantic
projection digests, and a transform-validator identity. Sanitized shadow cases
bind distinct source and sanitized digests plus transform evidence while
retaining no raw replay. Accepted-outcome populations use the closed
input-to-routing, routing-to-candidate, and candidate-to-accepted-outcome edge
set; incomplete joins always withhold metrics.

Decision-family case polarity and adversarial attack class are part of the
checker-owned oracle binding. Replacing a positive anchor set with a recognized
negative set, or swapping an attack-class label while retaining a recognized
payload, is rejected even when declared and observed labels are resealed.

## Component Responsibility

The component catalog covers workflow, loop, Loop Architecture component,
Loop Architecture composition, agent profile, agent architecture, Agent Swarm,
skill, plugin, hook, Gate, contract/checker, knowledge/reference, and dynamic
blueprint. Every class names a stable unit, must-not-own set, and required reuse
evidence. The profile and assessment must compare registered reuse and
composition before proposing a new or dynamic component.

## Validation

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/scripts/test_check_engineering_decision_rubric.cjs

node artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/scripts/check_engineering_decision_rubric.cjs \
  --input artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessment.example.json \
  --definition artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/engineering-rubric-definition.json \
  --profile artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/profiles/six-mode-follow-up.profile.json \
  --prompt-contract artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessor-prompt-contract.example.json \
  --source-bundle artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-source-bundle.example.json \
  --quality-knowledge artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md \
  --pretty

python3 artifacts/agent-loop/execution-preparation/prompt-assistance/scripts/check_prompt_engineering_contract.py \
  artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessor-prompt-contract.example.json
```

The fixtures exercise positive, negative, ambiguous, missing-context,
conflicting, injection, authority-inference, pattern activation/non-activation,
metamorphic, sanitized replay, correction/withdrawal, fingerprint, retirement,
and accepted-outcome join behavior. Every case is closed and binds its
synthetic input digest, deterministic observation, evaluator, and oracle
agreement. These executions are deterministic contract simulations, not
model-backed or live-user evaluation, runtime calibration, independent
acceptance, or promotion.

End-to-end prompt, engineering-environment, and runtime-adapter realizability
is broader than this contract's single-component decision families. Route that
subject through the shared Engineering Evaluation kernel and its
[`loop-architecture-realizability` profile](../profiles/loop-architecture-realizability.profile.json)
rather than widening a follow-up or component-reuse assessment into runtime
acceptance.

## Lifecycle And Promotion

Version 1 begins `report_only`. Context profiles may narrow the framework or
add scoped criteria, but cannot delete an applicable mandatory criterion or
widen authority. A candidate remains report-only until representative
evaluation, false-positive/negative review, independent validation, rollback,
owner acceptance, and a separate lifecycle transition are complete.

Applicability, universal-to-task profile composition, bounded personalization,
assessment timing, accepted-outcome observation, meta-rubric review,
recalibration, deprecation, and retirement are owned by the separate
[Engineering Rubric Operation Contract](../rubric-operation/contract.md).
That contract references this definition/profile/assessment family and does
not change its disposition or authority.

## Related Governance

- [Engineering Decision Rubrics And Reuse Evaluation](../../../../knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md)
- [Engineering Rubric Operation Governance](../rubric-operation/engineering-rubric-operation-governance.md)
- [Engineering Rubric Operation Contract](../rubric-operation/contract.md)
- [Engineering Operating Model](../../../../../docs/architecture/engineering-operating-model.md)
- [Engineering Decision Rubric Governance Plan](../../../../../docs/plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md)
- [Prompt Engineering Contract](../../../execution-preparation/prompt-assistance/README.md)
- [Composition Improvement Review](../../../improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)

## Compatibility

This package adds no runtime consumer and changes no effective route. Context
plans adopt an exact definition/profile/assessment digest only through their
own selection and readiness contracts. Unknown, stale, or conflicting evidence
returns a bounded blocker; it never becomes an inferred pass.
