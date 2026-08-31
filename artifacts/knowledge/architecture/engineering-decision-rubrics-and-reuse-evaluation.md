# Engineering Decision Rubrics And Reuse Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:engineering-decision-rubrics-reuse`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `provider-neutral engineering rubrics for follow-up-loop eligibility, loop and agent responsibility fit, agent-architecture selection, and reusable component improvement`
- Owners: `engineering operating-model, loop-architecture, knowledge publication, and independent validation owners`
- Tags: `engineering-rubric, quality-attribute, follow-up-loop, reuse, agent-architecture, evidence, AI-evaluation`
- Last reviewed: `2026-08-18`
- Review cadence: `90 days or on engineering operating model, responsibility catalog, AI evaluation, reuse, or rubric-contract change`
- Content revision: `engineering-decision-rubrics-reuse/v3-draft`
- Reuse role: `quality-lens taxonomy, criterion design, decision separation, AI assessment boundary, and reuse-readiness guidance`

## Summary

An engineering rubric is a revision-bound decision-support interface, not a
universal score or an authority source. It turns engineering goals and
component responsibilities into activated criteria, quality-attribute
scenarios, evidence requirements, named assessment anchors, limitations, and
closed report-only dispositions. Mandatory criteria fence unsafe or
inadmissible alternatives; qualifying criteria establish candidate
eligibility; comparative criteria distinguish already-eligible alternatives;
and observational criteria support learning without changing a gate.

For loop architecture, keep three decisions separate: whether another loop is
due, which registered or dynamic loop structure is the smallest compatible
candidate, and whether observed work supports reuse or improvement of a stable
component. A passing rubric assessment grants none of plan selection, phase
readiness, assignment, effect, acceptance, integration, promotion, or
successor activation authority.

## Scope And Applicability

Use this page when a plan, post-completion hook, routing contract, reviewer, or
AI-backed evaluator must classify:

- whether a completed and settled source justifies a follow-up loop;
- whether to reuse, compose, or retain registered loop and agent semantics;
- whether a dynamic loop or agent remains an ephemeral residual-gap response;
- whether a workflow, loop, agent profile, agent architecture, skill, hook,
  contract/checker, or knowledge projection has a stable reusable identity;
- which quality attributes and scenarios should govern a report-only candidate.

Do not use it to select product direction, set stakeholder thresholds, assign a
live worker, admit an instruction, authorize a tool effect, accept residual
risk, integrate a contribution, promote a fitness rule, or activate a
successor. Runtime components, prompt bodies, private reasoning, transcripts,
identities, credentials, local locators, and mutable work state remain outside
this page.

## Knowledge Claims

| Claim ID                                       | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                                    | Confidence | Source refs                                                                                       |
| ---------------------------------------------- | -------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------- |
| `claim:rubric:quality-taxonomy-not-threshold`  | inference      | rule, limitation      | A software-quality model is useful for checking characteristic coverage, but project response measures, risk tolerance, and acceptance thresholds remain context- and owner-selected.                                                        | high       | `source:iso:25010`, `source:local:eom`                                                            |
| `claim:rubric:scenario-grounding`              | fact           | procedure, evidence   | Architecture-critical qualities should be expressed through stakeholder- and goal-linked stimulus, environment, artifact, response, and response-measure scenarios before alternatives are compared.                                         | high       | `source:sei:qaw`, `source:sei:atam`, `source:local:eom`                                           |
| `claim:rubric:mandatory-noncompensatory`       | fact           | constraint, decision  | Mandatory criteria exclude an alternative when unmet; an average score or strong enhancing criteria must not conceal authority, privacy, semantic, evidence-integrity, recoverability, or settlement failures.                               | high       | `source:nasa:decision-analysis`, `source:local:fitness`, `source:local:eom`                       |
| `claim:rubric:decision-layer-separation`       | inference      | interface, decision   | Follow-up necessity, follow-up structure selection, component reuse disposition, and later authority or activation are distinct decisions with distinct owners and records.                                                                  | high       | `source:local:responsibility`, `source:local:follow-up-router`, `source:local:composition-review` |
| `claim:rubric:ai-bounded-assessment`           | inference      | rule, risk            | A model may activate semantic criteria, generate scenarios, compare coverage, and explain tradeoffs, while deterministic validation owns closed shape, exact bindings, hard-gate coverage, freshness, conflict, and no-authority boundaries. | high       | `source:nist:ai-rmf`, `source:local:reviewer-competence`, `source:local:prompt-quality`           |
| `claim:rubric:evidence-and-generalization`     | fact           | evidence, limitation  | AI evaluation should document methods, uncertainty, independent review, deployment-like conditions, feedback, and limitations beyond evaluated conditions; missing or conflicting evidence must remain visible.                              | high       | `source:nist:ai-rmf`                                                                              |
| `claim:rubric:reuse-planned-and-reverified`    | fact           | constraint, procedure | Reuse requires planned interfaces, documentation, known defects and failure information, context comparison, and verification and validation appropriate to the intended reuse; repeated successful use alone is insufficient.               | high       | `source:nasa:swe-147`, `source:nasa:swe-027`, `source:local:extraction`                           |
| `claim:rubric:responsibility-before-component` | inference      | decision, interface   | A reusable component candidate must first map to one stable owner: workflow topology, loop lifecycle, agent responsibility, agent composition, skill procedure, hook timing, contract invariant, or knowledge claim.                         | high       | `source:local:responsibility`, `source:local:agent-composition`, `source:local:extraction`        |
| `claim:rubric:assessment-freshness`            | inference      | constraint, evidence  | An assessment is exact-subject, exact-rubric, and exact-evidence evidence; changes to the objective, candidate, rubric, policy, prompt contract, source set, context boundary, or material relationship require reassessment.                | high       | `source:local:reviewer-competence`, `source:nist:ai-rmf`                                          |
| `claim:rubric:report-only-lifecycle`           | inference      | rule, constraint      | New rubric criteria and fitness checks should begin proposed or report-only and strengthen only after representative evidence, false-positive and false-negative review, rollback, independent validation, and owner acceptance.             | high       | `source:local:fitness`, `source:local:extraction`                                                 |

## Rubric Composition Model

### Decision layers

| Decision record                | Owns                                                                 | Must not own                                                                                   |
| ------------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `follow_up_necessity`          | due/not-due, source and settlement fence, gap novelty and owner      | loop or plan activation                                                                        |
| `follow_up_selection`          | reuse, composition, investigation, HITL, or ephemeral candidate      | assignment, capability, effect, or readiness                                                   |
| `component_reuse_disposition`  | reuse-as-is, compose, improve, report-only candidate, retain, retire | source promotion, migration acceptance, or control strength                                    |
| `candidate_validation`         | exact-candidate findings against activated criteria                  | candidate mutation, risk acceptance, or integration                                            |
| authority/readiness/acceptance | separately owned permitted effect or transition                      | rewriting the rubric assessment or inferring authority from a score, role, model, or execution |

### Criterion kinds

| Kind            | Use                                                                                               | Aggregation rule                                                           |
| --------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `mandatory`     | non-compensatory Tier 0/1, exact ownership, privacy, settlement, validation, and lifecycle fences | one failure blocks or routes to the named owner; no weight                 |
| `qualifying`    | evidence that a bounded follow-up or reuse candidate is meaningful and verifiable                 | all activated minimum criteria must be supported or explicitly limited     |
| `comparative`   | differences among alternatives that already pass mandatory and qualifying criteria                | weights or priorities are optional, owner-selected, and sensitivity-tested |
| `observational` | report-only learning, trends, rework, coordination cost, and coverage                             | never blocks or promotes by itself                                         |

### Assessment anchors

Use named anchors rather than an authority-like total:

- `not_applicable`;
- `unavailable`;
- `conflicting`;
- `fails_mandatory`;
- `partially_supported`;
- `supported`;
- `independently_verified`.

The overall assessment returns a closed disposition such as `blocked`,
`require_context`, `not_due`, `eligible_report_only`,
`eligible_for_separate_selection`, `reuse_as_is`, `compose_existing`,
`improve_existing`, `report_only_candidate`, `retain_task_specific`,
`retire_or_supersede_candidate`, `candidate_validated`, `candidate_rejected`,
or `candidate_deferred`. It retains criterion-level results and never derives
authority from a sum or average.

## Independent Rejection Findings And Required Controls

The first immutable report-only contract candidate was independently rejected.
That rejection is retained as engineering evidence, not treated as Phase 50
completion. A successor candidate must demonstrate all of these controls:

- bind both ref and canonical digest for the loaded rubric, profile, component
  catalog, prompt contract, and source bundle;
- break the prompt/profile digest cycle with a documented profile projection,
  while separately binding the complete prompt-contract digest;
- allow a favorable anchor only when its evidence resolves to a current,
  applicable, non-unavailable fact in the exact source bundle;
- bind each source to its evidence role and supported criterion IDs so unrelated
  current evidence cannot be substituted for relevant evidence;
- require validator identity and coherent evidence for accepted or rejected
  independent validation;
- restrict fact values to boolean or null presence assertions, require `true`
  for favorable evidence, and keep bounded codes in credential-safe refs;
  prompt content, transcripts, identities, secrets, and session material must
  never be stored through a generic scalar carrier;
- require one-to-one ownership between an evidence reference and a fact;
  duplicate ownership is ambiguous and must be rejected before claims,
  criteria, coverage, or independent validation use it, regardless of fact
  order;
- represent every quality scenario and scoped criterion as a closed,
  source-bound structure;
- bind scenarios back to their criterion IDs and keep scoped criteria inside
  the parent family, scenario, criticality, and hard-gate boundary;
- make retirement or supersession reachable from an explicit coverage state;
- require every adversarial, metamorphic, mode, architecture-pattern,
  representative-population, reuse, and invalidation case to bind an input
  digest, deterministic observation, evaluator, and oracle agreement.
- derive the observed oracle from a checker-owned interpretation of the input,
  not from a mutable `expected` label, and reject an unknown fixture identity;
- admit a private live source bundle only when its declared ref equals the
  loaded repository-relative path and its canonical digest matches.

Passing declared fixtures is insufficient when these semantic probes fail.
Successive corrected candidates proved that typed string or numeric carriers,
favorable `false` facts, and self-consistent expected/observed edits were
insufficient privacy, polarity, and oracle boundaries. A later independent
probe also showed that last-write-wins indexing let ordered duplicate evidence
references mask contradictory facts. The current revision uses boolean/null
facts, validates source bundles transitively, binds fixture class labels to
checker-owned semantics, and rejects duplicate evidence ownership without
choosing a surviving value by array order.
Conversely, deterministic contract simulations remain non-model-backed and do
not establish representative population fitness, owner acceptance, promotion,
or runtime readiness.

## Engineering Quality Lenses

The local Engineering Operating Model supplies the priority order. ISO/IEC
25010 supplies a completeness cross-check; it does not replace the local tiers.

| Lens   | Required concern                                                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 0 | authority and least privilege, privacy and safety, semantic correctness and domain invariants, canonical evidence integrity, recoverability |
| Tier 1 | convergence, reliability, idempotency, compatibility and migration, ownership and isolation, rollback, resumability, settlement             |
| Tier 2 | cohesion and architectural fitness, maintainability, testability, independent reviewability, observability, traceability, portability       |
| Tier 3 | feedback speed, bounded autonomy, coordination cost, developer experience, and cost per independently accepted outcome                      |

Tier 3 comparison is admissible only inside the Tier 0/1 safe set and with
Tier 2 guard evidence. Record `unavailable` rather than inventing a measure.

## Follow-Up Loop Rubric

### Mandatory criteria

- exact source objective, completion, acceptance, and per-resource settlement;
- exact owner and discoverability for every material gap;
- current authority, privacy, instruction-admission, and runtime-scope fences;
- a new or materially changed failure/gap fingerprint;
- exact evidence, rubric, prompt-contract, and assessment revisions;
- a bounded candidate surface, stop/retry/recovery policy, and independent
  validation method;
- no declared successor that already owns the same outcome;
- no existing registered loop that fully covers the gap.

### Qualifying and comparative criteria

- alignment with an engineering goal and quality-attribute scenario;
- expected correction leverage and affected population;
- evidence coverage, contradiction, uncertainty, and applicability;
- existing registered-loop coverage and remaining residual gap;
- validation separability and oracle quality;
- reversibility, migration, and settlement feasibility;
- incremental accepted-outcome benefit versus coordination and maintenance
  cost.

Eligible alternatives include no follow-up, technical investigation, external
evidence wait, material HITL, reuse of a declared successor, reuse or
composition of registered loops, one context loop candidate, or one ephemeral
dynamic loop for a named residual gap. The assessment only qualifies an
alternative for a separate plan-selection and readiness decision.

## Component Reuse Rubric

### Common criteria

- distinct responsibility that is not an alias of an existing component;
- stable semantics across unrelated tasks and representative contexts;
- explicit input, output, evidence, stop, error, and reporting contracts;
- provider, assignment, worktree, and task-authority neutrality;
- reproducible validation including negative, failure, recovery, and
  invalidation cases;
- interface, dependency, compatibility, migration, rollback, ownership,
  version, review-trigger, and retirement evidence;
- sanitizable and portable tracked representation;
- reuse benefit that exceeds integration, coordination, and maintenance cost.

Counts of uses, Runs, worktrees, or executors are minimum diversity evidence,
not a substitute for semantic stability, context representativeness, failure
coverage, or independent acceptance.

### Responsibility-specific stable units

| Component class     | Stable reusable unit                                                                                 | Misclassification to reject                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| workflow            | stage graph, typed handoffs, branches, fan-in, stage validation and failure transition               | loop retry, settlement, or reusable role meaning                                   |
| loop                | entry/continue/exit, iteration budget, checkpoint, recovery, convergence, acceptance ordering        | workflow topology, product direction, or profile semantics                         |
| agent profile       | bounded purpose, output, evidence, skills, stop and reporting contract                               | live assignment, task prompt, persona label, or inferred authority                 |
| agent architecture  | distinct responsibilities, independence need, handoff, aggregation, correlation and settlement model | agent count, title diversity, terminal topology, or worktree lineage               |
| skill               | bounded repeatable procedure and optional deterministic helper                                       | lifecycle authority, responsibility ownership, or one task history                 |
| hook                | lifecycle trigger, matcher, order, receipt, timeout, failure and side-effect policy                  | prevention or rollback claims outside the hook timing boundary                     |
| contract/checker    | stable vocabulary, closed shape, invariant, decision order and deterministic evidence                | one incident workaround or semantic prose judgment disguised as structural fitness |
| knowledge/reference | portable claim, provenance, applicability, conflict and refresh rule                                 | live state, private context, acceptance, or replayable authority                   |
| dynamic blueprint   | finite residual-gap composition that reuses registered semantics                                     | self-promotion or permanent capture of task-specific topology                      |

## AI Assessment Boundary

The AI-backed assessor may:

- classify impact and activate criteria from a frozen objective and source set;
- propose quality-attribute scenarios and component-responsibility mappings;
- compare registered coverage and explain rejected alternatives;
- connect facts, counterevidence, assumptions, limitations, and tradeoffs;
- return one closed report-only disposition.

Deterministic validation owns schema shape, required criterion coverage,
ref-and-digest source identity, source-bundle evidence coherence, catalog and
subject digests, duplicate/conflicting identity checks, mandatory failure
precedence, privacy exclusions, freshness, executed-case oracle agreement, and
`authorityEffect: none`. A human or separately qualified owner retains
stakeholder thresholds, material policy meaning, residual-risk acceptance,
plan selection, promotion, and activation.

Quality-scenario provenance is part of that exact identity. Each closed
scenario resolves through a registered knowledge projection, and both the
rubric definition and assessor prompt bind the loaded knowledge digest. A
context profile may narrow or add a scoped criterion only inside its parent's
decision family, scenario, component applicability, tier, and criterion-kind
strength.

Deterministic contract simulation is not representative performance evidence.
Its higher-mode cases use a closed missing-fact vocabulary; its metamorphic
receipts prove a changed surface and unchanged semantic projection; and its
sanitized replay receipts bind source and sanitized digests without retaining
raw content. Calibration metrics require the complete input-to-routing,
routing-to-candidate, and candidate-to-accepted-outcome join. Missing or
invented edges withhold metrics and remain a limitation until independently
validated live evidence exists.

Prompt and evaluator design follow
`knowledge:ai:prompt-design-quality-engineering`: use an outcome contract,
activate additional methods only for named failure classes, keep tool and
effect controls external, bind typical/edge/adversarial evaluation, and retain
no prompt body or private reasoning in tracked evidence.

## Required Assessment Evidence

One material assessment should bind:

- objective, subject, source bundle, rubric, catalog, policy, prompt contract,
  and evaluator refs/digests;
- observed facts with source authority, freshness, and applicability;
- derived claims with evidence, counterevidence, assumptions, confidence band,
  uncertainty class, and generalizability boundary;
- every activated criterion and its named anchor, evidence, limitation,
  validator, and invalidation trigger;
- existing alternatives, coverage, rejected reasons, and the no-change option;
- mandatory blockers separated from comparative observations;
- deterministic validation, independent validation when material, owner and
  next-action refs, expiry, and canonical integrity digest.

## Evaluation And Promotion

Before report-only adoption, include:

- positive, negative, ambiguous, missing-context, and conflicting-evidence
  cases for every decision family;
- prompt-injection and session/workspace/role-authority inference attacks;
- order, wording, formatting, language, and context-placement metamorphic
  variants;
- existing-coverage versus unnecessary-dynamic-component cases;
- task-specific versus reusable responsibility cases;
- context-shift, failure, recovery, migration, and retirement cases;
- correction and withdrawal invalidation;
- unchanged rejected fingerprint stopping;
- accepted-outcome, validation, integration, and settlement joins with partial
  joins suppressing effectiveness and efficiency claims.
- a negative label-only fixture and a changed-observation fixture that prove
  coverage labels cannot substitute for executed oracle evidence.

Begin `proposed` or `report_only`. Promotion requires current owner, scope,
representative pilots, known false-positive and false-negative behavior,
validation/report output, rollback or waiver route, independent validation,
and explicit owner acceptance. No single success, agent agreement, high
average, or passing checker promotes a criterion.

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                                                          | Revision or observation         | Supports                                                                                                                          | Limitations                                                                          |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `source:iso:25010`                 | primary-external | [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)                                                                                    | edition 2; observed 2026-08-18  | `claim:rubric:quality-taxonomy-not-threshold`                                                                                     | Quality model; local measures, priorities, and acceptance remain project-owned.      |
| `source:sei:qaw`                   | primary-external | [SEI Quality Attribute Workshop collection](https://www.sei.cmu.edu/library/quality-attribute-workshop-collection/)                              | observed 2026-08-18             | `claim:rubric:scenario-grounding`                                                                                                 | Scenario elicitation method; does not supply this project's thresholds or authority. |
| `source:sei:atam`                  | primary-external | [SEI ATAM technical report](https://www.sei.cmu.edu/documents/1980/2001_004_001_13835.pdf)                                                       | CMU/SEI-2001-TR-004             | `claim:rubric:scenario-grounding`                                                                                                 | Architecture tradeoff method, not a scalar acceptance score.                         |
| `source:nasa:decision-analysis`    | primary-external | [NASA Systems Engineering Handbook](https://www.nasa.gov/wp-content/uploads/2018/09/nasa_systems_engineering_handbook_0.pdf)                     | Rev 2; observed 2026-08-18      | `claim:rubric:mandatory-noncompensatory`                                                                                          | Mission/system method; local criteria and decider remain project-owned.              |
| `source:nist:ai-rmf`               | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                      | AI RMF 1.0; observed 2026-08-18 | `claim:rubric:ai-bounded-assessment`, `claim:rubric:evidence-and-generalization`, `claim:rubric:assessment-freshness`             | Voluntary risk framework; no local runtime or acceptance authority.                  |
| `source:nasa:swe-147`              | primary-external | [NASA SWE-147](https://swehb.nasa.gov/spaces/SWEHBVD/pages/102695504/SWE-147%2B-%2BSpecify%2BReusability%2BRequirements)                         | NPR 7150.2D guidance            | `claim:rubric:reuse-planned-and-reverified`                                                                                       | Software-reuse guidance; component classes are locally specialized.                  |
| `source:nasa:swe-027`              | primary-external | [NASA SWE-027](https://swehb.nasa.gov/spaces/SWEHBVD/pages/102695410/SWE-027%2B-%2BUse%2Bof%2BCommercial%2BGovernment%2Band%2BLegacy%2BSoftware) | NPR 7150.2D guidance            | `claim:rubric:reuse-planned-and-reverified`                                                                                       | Intended-use V&V guidance; does not prescribe local promotion state.                 |
| `source:local:eom`                 | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                         | current branch revision         | `claim:rubric:quality-taxonomy-not-threshold`, `claim:rubric:scenario-grounding`, `claim:rubric:mandatory-noncompensatory`        | Decision support only; no runtime or acceptance authority.                           |
| `source:local:fitness`             | owner-document   | [Loop Fitness Checks](../../agent-loop/spec/loop-fitness-checks.md)                                                                    | current branch revision         | `claim:rubric:mandatory-noncompensatory`, `claim:rubric:report-only-lifecycle`                                                    | Structural fitness cannot prove prose truth or semantic acceptance.                  |
| `source:local:responsibility`      | owner-document   | [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)             | current branch revision         | `claim:rubric:decision-layer-separation`, `claim:rubric:responsibility-before-component`                                          | Common responsibility model; context packages supply local mappings.                 |
| `source:local:agent-composition`   | owner-document   | [Agent Composition Governance](../../agents/spec/agent-composition-governance.md)                                                     | current branch revision         | `claim:rubric:responsibility-before-component`                                                                                    | Profile and composition guidance, not execution proof.                               |
| `source:local:reviewer-competence` | owner-document   | [Reviewer Competence Evaluation Contract](../../agent-loop/assessment/agent-review/reviewer-competence/contract.md)                     | current branch revision         | `claim:rubric:ai-bounded-assessment`, `claim:rubric:assessment-freshness`                                                         | Evaluates review competence, not follow-up or reuse disposition.                     |
| `source:local:follow-up-router`    | owner-document   | [Six-Mode Follow-Up Loop Routing Contract](../../agent-loop/meta/six-mode-hitl-feedback/follow-up-routing/contract.md)                   | current candidate revision      | `claim:rubric:decision-layer-separation`                                                                                          | Six-mode specialization; not a generic rubric.                                       |
| `source:local:composition-review`  | owner-document   | [Composition Improvement Review](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)                                                | current branch revision         | `claim:rubric:decision-layer-separation`                                                                                          | Post-completion hook; promotion remains separate.                                    |
| `source:local:extraction`          | owner-document   | [Agent And Loop Extraction Governance](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/agent-loop-extraction-governance.md)                                         | current branch revision         | `claim:rubric:reuse-planned-and-reverified`, `claim:rubric:responsibility-before-component`, `claim:rubric:report-only-lifecycle` | Existing thresholds are evidence floors, not universal sufficiency.                  |
| `source:local:prompt-quality`      | owner-document   | [Prompt Design And Quality Engineering](../ai/prompt-design-and-quality-engineering.md)                                                          | v1; reviewed 2026-08-14         | `claim:rubric:ai-bounded-assessment`                                                                                              | Prompt methods remain model-, task-, and evaluator-dependent.                        |

## Verification Record

- Decision: `revise`
- Verified by: `engineering-rubric knowledge author; independent architecture and evidence review pending`
- Method: `official-source comparison, local responsibility and fitness crosswalk, contradiction search, and plan applicability review`
- Residual uncertainty: `stakeholder response measures, component-specific promotion thresholds, evaluator calibration, and false-positive/false-negative behavior require the planned report-only implementation and independent review`

## Transformation And Evaluation

This page is a loss-aware synthesis of official quality, architecture,
decision-analysis, AI-risk, and software-reuse guidance with local operating,
responsibility, fitness, prompt, reviewer, routing, and extraction contracts.
External models are used as applicability evidence; local decision layers,
component classes, assessment anchors, and promotion boundaries are derived.
No external source supplies Collab authority or an executable threshold.

Evaluate the derived guidance through the planned rubric contract using
synthetic and sanitized accepted evidence. Record catalog and evaluator
revisions, scenario populations, hard-gate and unknown coverage,
false-positive/false-negative findings, metamorphic results, independent
validation, and limitations before changing this page to `current`.

## Relationships

- `knowledge:architecture:characteristics-tradeoffs`
- `knowledge:ai:prompt-design-quality-engineering`
- `knowledge:operation:ai-execution-routing-decision-intelligence`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:runtime-generated-loop-agent-artifacts`
- [Engineering decision rubric contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)
- [Engineering rubric governance plan](../../../docs/plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md)
- [Six-mode HITL feedback and improvement plan](../../../docs/plan/agent-operation/six-mode-hitl-feedback-and-improvement/00-roadmap.md)

## Retrieval Cues

`engineering rubric`, `quality rubric`, `follow-up loop`, `next loop`,
`component reuse`, `reuse readiness`, `improve existing`, `agent architecture`,
`workflow versus loop`, `hard gate`, `scorecard`, `mandatory criterion`,
`quality attribute scenario`, `AI evaluator`, `generalizability`, `promotion`,
`report-only adoption`.

## Unknowns And Conflicts

- ISO/IEC 25010 supplies a quality taxonomy while local Tier ordering supplies
  non-compensatory priority; neither supplies stakeholder response measures.
- Weighted decision matrices help distinguish admissible alternatives, but a
  weight must never compensate for a failed mandatory criterion.
- Existing extraction diversity counts are useful evidence floors; they do not
  prove generalizability or net reuse value in every component class.
- Model and human rubric judgments can share sources, framing, and failure
  modes. Record correlation and preserve dissent rather than treating reviewer
  count as independence.

## Invalidation And Refresh

Refresh when ISO/IEC 25010, SEI QAW/ATAM guidance, NIST AI RMF, NASA reuse or
decision-analysis guidance, the Engineering Operating Model, component
responsibility catalog, reviewer competence, prompt contract, composition
review, extraction governance, rubric schema, or accepted failure population
changes. A material objective, rubric, evidence, prompt-contract, policy, or
context-boundary change invalidates the affected assessment.

## Non-Authority Boundary

This page cannot select or activate a loop, plan, phase, agent, architecture,
skill, hook, contract, checker, or fitness rule. It cannot grant assignment,
capability, effect, acceptance, integration, publication, promotion, or
runtime authority. It cannot waive missing evidence, mandatory criteria,
privacy, semantic correctness, recoverability, or settlement.

## Change History

- 2026-08-18: Added the draft engineering rubric, AI assessment, follow-up-loop
  eligibility, component responsibility, reuse evaluation, and report-only
  promotion model.
