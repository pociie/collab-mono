# Engineering Decision Rubric Governance Roadmap

- Plan ID: `engineering-decision-rubric-governance`
- Plan status: `planned`
- Roadmap revision: `5`
- Owner: `engineering-rubric-governance-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Selection policy: `separate_plan_selection_and_readiness`
- Knowledge source: `knowledge:architecture:engineering-decision-rubrics-reuse`
- Planned package: `artifacts/loop-architecture/package/engineering-decision-rubric-contract`
- Predecessor successor effect: `none`
- Canonical state namespace: `.collab/memory/engineering-decision-rubric-governance/`
- Authority effect: `none`
- Runtime integration: `prohibited`

## Objective

Create and independently validate one provider-neutral, report-only rubric
contract that converts engineering goals, quality-attribute scenarios,
component responsibilities, evidence, uncertainty, and alternatives into
closed follow-up-loop and component-reuse dispositions. Keep rubric
assessment separate from plan selection, phase readiness, assignment,
instruction admission, effect authority, acceptance, integration, promotion,
and successor activation.

This roadmap is the reusable framework prerequisite for context plans such as
the six-mode HITL feedback and improvement roadmap. Merely creating this plan,
the knowledge page, a schema, a checker, or a passing assessment does not select
Phase 10 here or in any consumer plan.

Revision 2 responds to the rejected immutable candidate at commit
`62d8f8c32bc19829cb1f4f1d30a568cb216beaa9`. It requires ref-and-digest
identity binding, source-bundle evidence coherence, bounded fact values,
reachable retirement, closed quality scenarios and scoped criteria, and
executed adversarial/metamorphic oracle evidence before a fresh Phase 50
review. The rejected candidate grants no transition or adoption effect.

Revision 3 additionally closes two locally reproduced revision-2 weaknesses:
typed-string fact values could still carry secret-like tokens, and an
`expected`/`observed` pair could be changed together because the oracle followed
the declaration. Revision 3 permits only boolean, numeric, or null fact values,
derives case observations from checker-owned fixture semantics, and supports an
exact repository-relative live source-bundle binding for later HITL work.
It also binds source evidence roles to criterion IDs, binds each scenario back
to its criteria, and prevents scoped criteria from crossing the parent family,
scenario, criticality, or hard-gate boundary.

Revision 4 responds to the independent rejection of candidate
`38f8c9b952535792c77221140aa46bc80fb1a911`. It transitively validates the
exact bound source bundle, closes its supported-criterion vocabulary, permits
only boolean or null facts, requires `true` polarity for favorable evidence,
rejects credential-shaped identifiers, closes every quality scenario over the
loaded knowledge source and its owning criteria, and binds decision-family
polarity and adversarial attack class to checker-owned fixture semantics. The
rejected candidate and its passing declared tests grant no transition effect.

Revision 5 responds to the independent rejection of candidate
`8c1fa4f972d53354a7a905e097ea6de8ed48ac5f`. It prohibits more than one fact
from owning the same evidence reference, treats duplicate ownership as
ambiguous rather than applying last-write-wins, and requires forward and
reversed contradictory-fact regressions to produce the same rejection. The
rejected candidate and its otherwise passing 66-case mutation matrix grant no
transition effect.

## Decision Layers

The contract must keep these records distinct:

1. `follow_up_necessity`: whether another loop is due after exact completion,
   acceptance, and settlement;
2. `follow_up_selection`: which registered reuse, composition, investigation,
   HITL, or ephemeral residual-gap candidate is smallest and compatible;
3. `component_reuse_disposition`: whether observed work supports reuse as-is,
   composition, bounded improvement, a report-only candidate, task-specific
   retention, retirement, or no candidate;
4. `candidate_validation`: findings against an immutable candidate and exact
   activated rubric;
5. separately owned plan, readiness, authority, acceptance, integration,
   promotion, and activation decisions.

Rubric output always has `authorityEffect: none` and cannot activate a
successor.

## Rubric Model

The framework defines:

- criterion kinds `mandatory`, `qualifying`, `comparative`, and
  `observational`;
- named anchors `not_applicable`, `unavailable`, `conflicting`,
  `fails_mandatory`, `partially_supported`, `supported`, and
  `independently_verified`;
- non-compensatory precedence so an average or weighted result cannot hide a
  mandatory failure;
- quality-attribute scenarios bound to goal, source/stimulus, environment,
  artifact, expected response, response measure, sensitivity, tradeoff,
  failure containment, evidence, owner, validation, expiry, and stop;
- exact facts, derived claims, counterevidence, assumptions, uncertainty,
  applicability, generalizability, freshness, alternatives, validation, and
  integrity;
- one exact source bundle whose refs, freshness, applicability, and value class
  agree with every fact used by a favorable anchor;
- closed report-only outcomes without a universal execution or promotion
  score.

Context packages select activated criteria and owner-selected response
measures. They may narrow but must not delete an activated framework hard gate.

## Component Responsibility Classes

The plan covers stable reusable units for:

- workflow topology;
- loop lifecycle and convergence;
- reusable agent responsibility profile;
- agent architecture and composition pattern;
- skill or bounded procedure;
- lifecycle hook;
- schema, vocabulary, contract, checker, or fitness rule;
- portable knowledge or project reference composition;
- ephemeral dynamic loop or agent blueprint.

Existing workflow, loop, agent, assignment, acceptance, and integration
responsibilities remain owned by their current governance. This plan creates no
new runtime role.

## Phase Sequence

| Order | Phase                                                       | Contract                                                                                                                            | Plan status |
| ----: | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------- |
|    10 | component responsibility and quality-lens taxonomy          | [10-component-responsibility-and-quality-lens-taxonomy.md](phases/10-component-responsibility-and-quality-lens-taxonomy.md)         | planned     |
|    20 | rubric definition, assessment, and AI inference contract    | [20-rubric-definition-assessment-and-ai-inference-contract.md](phases/20-rubric-definition-assessment-and-ai-inference-contract.md) | planned     |
|    30 | follow-up and reuse criteria catalogs                       | [30-follow-up-and-reuse-criteria-catalogs.md](phases/30-follow-up-and-reuse-criteria-catalogs.md)                                   | planned     |
|    40 | adversarial, metamorphic, and representative evaluation     | [40-adversarial-metamorphic-and-representative-evaluation.md](phases/40-adversarial-metamorphic-and-representative-evaluation.md)   | planned     |
|    50 | independent validation and report-only adoption disposition | [50-independent-validation-and-report-only-adoption.md](phases/50-independent-validation-and-report-only-adoption.md)               | planned     |

Every phase requires a separate digest-bound transition. No phase is selected
while this roadmap remains `planned`.

## Engineering Goal And Priority

Apply the Engineering Operating Model in order:

1. Tier 0: authority, privacy, semantic correctness, evidence integrity, and
   recoverability are mandatory and non-compensatory;
2. Tier 1: convergence, reliability, compatibility, ownership, bounded
   failure, rollback, and settlement qualify a candidate;
3. Tier 2: cohesion, maintainability, testability, independent reviewability,
   observability, traceability, portability, and evolvability compare safe
   alternatives;
4. Tier 3: speed, bounded autonomy, coordination cost, and cost per accepted
   outcome apply only inside the Tier 0/1 safe set with Tier 2 guards.

ISO/IEC 25010 is a coverage reference, SEI QAW/ATAM supplies scenario and
tradeoff methods, NASA decision analysis supplies mandatory-versus-enhancing
decision criteria, NIST AI RMF supplies AI evaluation and uncertainty controls,
and NASA reuse guidance supplies intended-context and V&V expectations. None
supplies local authority or universal thresholds.

## AI Execution Architecture

The smallest compatible mode for implementing this roadmap is `loop`. The
primary pattern is a finite `pipeline`:

```text
responsibility and quality-lens crosswalk
  -> rubric definition and assessment contract
  -> follow-up and reuse criteria catalogs
  -> deterministic, adversarial, metamorphic, and representative evaluation
  -> independent validation and report-only disposition
```

Use a nested `generator_validator` only after an immutable contract or catalog
candidate exists. The model may classify impacts, activate semantic criteria,
generate scenarios, compare existing coverage, and explain tradeoffs.
Deterministic validation owns closed shape, exact refs/digests, mandatory
coverage, decision precedence, privacy, freshness, and no-authority output.
Independent acceptance and promotion remain separate. Default execution is
`local_coordinator_only`; agent count or reviewer labels do not prove
independence.

Material instructions must bind
`knowledge:ai:prompt-design-quality-engineering` and an exact
`prompt-engineering-contract/v1` record without storing prompt bodies or
private reasoning.

## Plan-Wide Scope Fence

Allowed future implementation surfaces are:

- `artifacts/loop-architecture/package/engineering-decision-rubric-contract/**`;
- bounded additions to responsibility, fitness, prompt, reviewer, routing,
  extraction, and composition-improvement contracts required by the rubric;
- `artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md`;
- this roadmap and its phase documents;
- context-specific rubric profiles and deterministic tests selected by a later
  consumer plan;
- exact documentation, index, and governance-fitness registration after path
  ownership settles.

Prohibited surfaces and effects are:

- every `apps/**` product or runtime component, including Chat Gateway and
  Agent Runtime;
- prompt ingress, live routing, persistence, telemetry production, provider or
  model selection, deployment, or runtime calibration;
- mutable Run, Task, Dispatch, assignment, worktree, or phase state in source;
- prompt bodies, transcripts, private reasoning, user identity, credentials,
  absolute local paths, runtime handles, or replayable authority;
- automatic plan selection, dispatch, acceptance, integration, promotion, or
  successor activation.

## Plan-Wide Completion Contract

- one closed rubric-definition and assessment schema family is immutable and
  deterministically checked;
- ref and digest pairs identify the same loaded rubric, profile, catalog,
  prompt contract, and source bundle, without a circular profile/prompt digest;
- every supported or independently verified anchor resolves to current,
  applicable, non-unavailable facts, and terminal independent validation binds
  a validator and evidence;
- every evidence reference resolves to exactly one fact; duplicate ownership
  is rejected without selecting a value by array order;
- framework mandatory criteria and local specialization rules are explicit;
- follow-up necessity, selection, component reuse, and candidate validation
  remain separate;
- workflow, loop, agent profile, agent architecture, skill, hook,
  contract/checker, knowledge/reference, and dynamic blueprint classifications
  have positive, negative, and ambiguous responsibility fixtures;
- facts, inference, counterevidence, conflict, uncertainty, applicability,
  freshness, alternatives, and invalidation remain inspectable;
- a high comparative result cannot compensate for a mandatory failure;
- existing registered coverage is compared before new or dynamic candidates;
- generalization, failure, recovery, migration, rollback, privacy, owner,
  version, and retirement evidence are represented;
- prompt injection, authority inference, missing/conflicting evidence,
  metamorphic, correction/withdrawal, fingerprint, and partial-join regressions
  pass;
- every evaluation case binds a closed input digest, deterministic observation,
  evaluator, and oracle agreement; labels alone never count as execution;
- one independent disposition keeps adoption report-only or returns a bounded
  revision/blocker;
- all plan-owned resources settle and no runtime or successor effect occurs.

## Global Stop Conditions

Stop on unresolved component ownership, duplicate vocabulary, an invented
universal threshold, a scalar result that hides a blocker, rubric/catalog or
subject drift, unsupported AI inference, privacy leakage, unavailable
independent validation, runtime-scope expansion, active-child path ownership,
or a repeated unchanged rejection fingerprint.

## Validation Ladder

Run focused schema, checker, fixture, privacy, prompt-contract, phase-plan,
knowledge, link, and loop-package checks first. Then run `git diff --check` and
`npm run fitness` when the candidate crosses common governance boundaries.
Keep prose truth and owner acceptance outside deterministic checker claims.

## Publication And Adoption Boundary

The knowledge page remains `draft` until independent validation accepts its
claims and limitations. The rubric package begins `proposed` or `report_only`.
Stronger fitness states require representative pilots, false-positive and
false-negative review, runtime parity where applicable, rollback or waiver,
owner acceptance, and a separate lifecycle transition.

The loop-architecture root README and artifact registry remain outside this
candidate while the active child owns those exact paths. Register future
artifacts only after child settlement and a fresh ownership preflight.
