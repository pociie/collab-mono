# Engineering Work And Reusable Artifact Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:engineering-work-reusable-artifact-evaluation`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `goal-driven evaluation methods, work-result assessment, reusable-artifact adoption, rubric calibration, and evaluator RSI`
- Owners: `engineering operating-model, loop-architecture evaluation, evidence, calibration, and independent validation owners`
- Tags: `evaluation, work, reusable-artifact, GQM, rubric, metamorphic-testing, paired-workload, calibration`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on evaluation-method, rubric, AI-judge, RSI, or accepted-outcome contract change`
- Content revision: `engineering-work-reusable-artifact-evaluation/v1-draft`
- Reuse role: `method-selection rationale, algorithm constraints, evidence ceilings, and evaluation limitations`

## Summary

Engineering evaluation should be goal-driven, subject- and revision-bound,
method-aware, and outcome-connected. Work evaluation asks whether a bounded
work object produced the intended, valid, reviewable, recoverable, and useful
result. Reusable-artifact evaluation asks whether a stable artifact is fit for
the current context and produces benefit without unsafe integration,
maintenance burden, or negative transfer. Neither evaluation ranks people nor
grants acceptance or activation.

Use one common evaluation kernel with subject profiles and evidence adapters.
Deterministic checkers own exact facts; state machines own transitions; graph
algorithms own closure; tests and replay own behavior; rubrics own bounded
semantic classification; representative experiments own comparative claims;
separately authorized owners retain decisions and effects.

## Scope And Applicability

Use this page to design or assess:

- one revision-bound request, task, phase, slice, change set, delivery, or
  session;
- one reusable artifact at discovery, pre-adoption, shadow, post-adoption, or
  periodic review;
- the method needed for an exact, transition, behavioral, interoperability,
  semantic, stochastic, runtime, or causal claim; and
- calibration and RSI of a rubric, workload, adapter, checker, model grader,
  metric, or evaluator.

Prerequisites are a bounded objective, exact subject identity and digest,
intended consumer, purpose, environment, constraints, population, exclusions,
owners, and evidence ceiling. Exclude individual productivity ranking, live
authority, task execution, acceptance, adoption, promotion, migration,
retirement, removal, and effect activation. Those remain separately governed.

## Context And Domain Facets

| Facet ID                       | Dimension             | Scheme and value refs                                                                      | Scope and combination rule                                                                          | Valid interval or observed at | Evidence refs                                              | Limitations                                                |
| ------------------------------ | --------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| `facet:evaluation:domain`      | domain                | `scheme:engineering-evaluation`; `value:work-or-reusable-artifact`                         | Combine only with the exact subject profile; do not transfer results across subject families.       | observed 2026-08-24           | `source:local:evaluation-contract`                         | Component-specific profiles may add protected criteria.    |
| `facet:evaluation:temporal`    | temporal              | `scheme:evaluation-stage`; `value:pre-to-periodic`                                         | Activate only criteria declared for the current stage and invalidate on revision change.            | current branch revision       | `source:nist:ai-rmf`, `source:local:evaluation-contract`   | A post-realization result is not post-acceptance evidence. |
| `facet:evaluation:environment` | technical-environment | `scheme:evidence-environment`; `value:static-synthetic-shadow-field`                       | Claim ceiling is the weakest supported by the actual environment and design.                        | observed 2026-08-24           | `source:google:canary`, `source:local:evaluation-contract` | Synthetic success cannot establish runtime effectiveness.  |
| `facet:evaluation:stakeholder` | stakeholder-viewpoint | `scheme:evaluation-role`; `value:objective-evidence-validation-decision-acceptance-effect` | Preserve role-specific claims and keep material roles distinct.                                     | current branch revision       | `source:nist:ai-rmf`, `source:local:eom`                   | Multiple labels do not prove independence.                 |
| `facet:evaluation:cultural`    | cultural-linguistic   | `scheme:context-facet`; `value:unknown-unless-declared`                                    | Preserve unknown; add only source-scoped task evidence when meaning or accessibility depends on it. | not inferred                  | `source:local:knowledge-bias`                              | Identity or location cannot be used as a cultural proxy.   |

## Semantic Model And Typed Relationships

| Concept ID                                     | Concept type | Abstraction level | Scheme ref                                     | Scope note                                                                                   | Claim refs                                                                          |
| ---------------------------------------------- | ------------ | ----------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `concept:engineering-evaluation-kernel`        | pattern      | A3                | `scheme:engineering-evaluation/v1`             | Shared goal-question-claim and non-compensatory evaluation flow; not acceptance authority.   | `claim:evaluation:gqm`, `claim:evaluation:noncompensatory-project-synthesis`        |
| `concept:claim-method-selector`                | mechanism    | A2                | `scheme:evaluation-method/v1`                  | Selects a method and evidence ceiling from one declared claim type.                          | `claim:evaluation:metamorphic-oracle`, `claim:evaluation:paired-comparison`         |
| `concept:work-evaluation-profile`              | artifact     | A1                | `scheme:engineering-evaluation-profile/v1`     | Stage-activated work-result questions; never individual productivity.                        | `claim:evaluation:gqm`, `claim:evaluation:scenario-tradeoff`                        |
| `concept:reusable-artifact-evaluation-profile` | artifact     | A1                | `scheme:engineering-evaluation-profile/v1`     | Context, interoperability, negative-transfer, outcome, and maintenance questions.            | `claim:evaluation:reuse-vv`, `claim:evaluation:paired-comparison`                   |
| `concept:evaluator-calibration`                | mechanism    | A2                | `scheme:engineering-evaluation-calibration/v1` | False-allow, false-block, abstention, disagreement, and chance-corrected agreement evidence. | `claim:evaluation:continuous-independent-tevv`, `claim:evaluation:model-judge-bias` |

| Relation ID                                   | Source ref                                     | Relation type | Target ref                              | Origin            | Claim/evidence refs                                                                 | Context facet refs                                        |
| --------------------------------------------- | ---------------------------------------------- | ------------- | --------------------------------------- | ----------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `relation:kernel:uses-selector`               | `concept:engineering-evaluation-kernel`        | uses          | `concept:claim-method-selector`         | explicit_authored | `claim:evaluation:gqm`, `claim:evaluation:metamorphic-oracle`                       | `facet:evaluation:environment`                            |
| `relation:work-profile:implements-kernel`     | `concept:work-evaluation-profile`              | implements    | `concept:engineering-evaluation-kernel` | explicit_authored | `claim:evaluation:scenario-tradeoff`                                                | `facet:evaluation:domain`, `facet:evaluation:temporal`    |
| `relation:artifact-profile:implements-kernel` | `concept:reusable-artifact-evaluation-profile` | implements    | `concept:engineering-evaluation-kernel` | explicit_authored | `claim:evaluation:reuse-vv`                                                         | `facet:evaluation:domain`, `facet:evaluation:environment` |
| `relation:calibration:supports-kernel`        | `concept:evaluator-calibration`                | supports      | `concept:engineering-evaluation-kernel` | explicit_authored | `claim:evaluation:continuous-independent-tevv`, `claim:evaluation:model-judge-bias` | `facet:evaluation:stakeholder`                            |

These are typed implementation, use, and support relations. They are not
`is_a` relations and do not transfer authority or acceptance.

## Projection Materialization Profiles

| Profile ID                     | Record kind                     | Purpose and eligible consumer                                                         | Canonical inputs and selection rule                                                                                          | Maximum disclosure | Materialization and persistence boundary                             | Refresh, deletion, and fallback                                                       | Authority effect |
| ------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------- |
| `profile:evaluation:knowledge` | `knowledge-projection/v1`       | Evaluation planner, profile owner, or independent validator.                          | Select accepted claims, source refs, context facets, limitations, and typed relations by exact evaluation question.          | D3                 | Durable projection profile; each record is derived and digest-bound. | Rebuild on page, source, profile, or method-catalog revision; fall back to this page. | `none`           |
| `profile:evaluation:execution` | `execution-context/v1`          | One named evaluator working on one exact subject and stage.                           | Materialize only the admitted questions, method constraints, evidence gaps, and role boundaries required by the frozen plan. | D4                 | Consumer-specific ephemeral record outside reusable knowledge.       | Delete at task boundary; invalidate on subject, plan, evaluator, or context change.   | `none`           |
| `profile:evaluation:graph`     | `knowledge-graph-projection/v1` | Search and typed traversal across goals, methods, profiles, sources, and calibration. | Derive only explicit IDs and relations from exact page and catalog digests.                                                  | D2                 | Disposable search graph; never canonical evidence or runtime state.  | Rebuild on any input digest change; fall back to Markdown and profile catalogs.       | `none`           |

## Bias And Coverage Assurance

| Bias ID                               | Bias class                | Stage          | Risk mechanism                                                                              | Detection evidence                                                    | Mitigation and counterevidence                                                        | Residual limitation                                               | Review owner                  |
| ------------------------------------- | ------------------------- | -------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------- |
| `bias:evaluation:metric-availability` | systemic                  | demand         | Available activity metrics displace harder stakeholder-outcome questions.                   | goal-question-to-metric trace and unanswered-question inventory       | compile questions before metrics; retain unavailable outcomes and countercriteria     | some material outcomes may remain unmeasurable                    | objective and evidence owners |
| `bias:evaluation:method-confirmation` | human                     | evaluation     | Evaluator selects a method or rubric that favors the candidate.                             | frozen plan, alternative-method review, and rejected-evidence log     | pre-freeze claim type and method; require independent validation and dissent          | evaluator and validator may share assumptions or sources          | independent validation owner  |
| `bias:evaluation:model-position`      | statistical-computational | evaluation     | Candidate order, verbosity, identity, or self-enhancement changes model-grader results.     | order-swapped holdout disagreement and false-allow/false-block report | blind identity, swap order, human holdout, abstention, evaluator revision             | mitigations do not prove fairness or correctness                  | calibration owner             |
| `bias:evaluation:reuse-survivorship`  | systemic                  | collection     | Visible successful adoptions suppress failed, abandoned, corrected, or retired reuse cases. | adoption, rollback, correction, retirement, and missing-join coverage | include negative-transfer and correction cohorts; treat unjoined cases as unavailable | historical labels and complete outcomes are currently unavailable | artifact RSI evidence owner   |
| `bias:evaluation:cultural-inference`  | human                     | classification | Identity or location is used to infer culture, language, or stakeholder preference.         | facet provenance and unknown-value review                             | source-scope contextual claims; prohibit essentialism; affected-viewpoint review      | affected-viewpoint evidence may be unavailable                    | knowledge bias review owner   |

Do not claim a bias-free evaluator. Mandatory provenance, protected outcomes,
privacy, cultural non-essentialism, counterevidence, and role-separation
failures cannot be compensated by document count, confidence, agreement,
activity, reuse count, or an aggregate score.

## Knowledge Claims

| Claim ID                                             | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                      | Confidence | Source refs                                                                            |
| ---------------------------------------------------- | -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------- |
| `claim:evaluation:gqm`                               | fact           | procedure, rule       | Measurement begins from an object, focus, viewpoint, purpose, and environment, then derives questions and metrics.                                                             | high       | `source:nasa:gqm`                                                                      |
| `claim:evaluation:framework-method-separation`       | inference      | interface, rule       | A common quality-evaluation framework should remain separate from replaceable test media and project-owned result-use policy.                                                  | high       | `source:iso:25040`, `source:local:eom`                                                 |
| `claim:evaluation:scenario-tradeoff`                 | fact           | procedure, evidence   | Architecture evaluation uses business drivers and quality scenarios to expose risks, sensitivities, and tradeoffs.                                                             | high       | `source:sei:atam`                                                                      |
| `claim:evaluation:continuous-independent-tevv`       | fact           | constraint, procedure | AI TEVV should document qualitative or quantitative methods, uncertainty, representative conditions, independent assessment, production monitoring, and evaluation of metrics. | high       | `source:nist:ai-rmf`                                                                   |
| `claim:evaluation:reuse-vv`                          | fact           | constraint, procedure | Reused and non-custom software should be verified and validated against current project requirements with rigor appropriate to its designated role.                            | high       | `source:nasa:swe-211`                                                                  |
| `claim:evaluation:metamorphic-oracle`                | fact           | mechanism, evidence   | Metamorphic testing derives follow-up cases from declared relations when a direct oracle is difficult.                                                                         | high       | `source:chen:metamorphic`                                                              |
| `claim:evaluation:paired-comparison`                 | fact           | mechanism, evidence   | Paired observations compare corresponding measurements from the same units and analyze their differences.                                                                      | high       | `source:nist:paired`                                                                   |
| `claim:evaluation:representative-attributable`       | fact           | mechanism, limitation | Canary evidence should be representative and attributable; synthetic and copied traffic have different state and contamination limitations.                                    | high       | `source:google:canary`                                                                 |
| `claim:evaluation:model-judge-bias`                  | fact           | risk, constraint      | Model judges can exhibit position, verbosity, self-enhancement, and reasoning biases; mitigations reduce some errors but do not guarantee correctness.                         | high       | `source:zheng:llm-judge`                                                               |
| `claim:evaluation:noncompensatory-project-synthesis` | inference      | decision, rule        | Mandatory and protected evidence must precede qualifying, outcome, sustainability, and comparative evidence without a total score.                                             | high       | `source:local:eom`, `source:local:rubric-contract`, `source:local:evaluation-contract` |

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                                                    | Revision or observation               | Supports                                                                                             | Limitations                                                                    |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `source:nasa:gqm`                  | primary-external | [NASA Goal/Question/Metric](https://ntrs.nasa.gov/api/citations/19920010178/downloads/19920010178.pdf)                                     | observed 2026-08-24                   | `claim:evaluation:gqm`                                                                               | Measurement method; it does not define local criteria or authority.            |
| `source:iso:25040`                 | primary-external | [ISO/IEC 25040:2024](https://www.iso.org/standard/83467.html)                                                                              | edition 2024; observed 2026-08-24     | `claim:evaluation:framework-method-separation`                                                       | Framework summary; project thresholds and acceptance remain local.             |
| `source:sei:atam`                  | primary-external | [SEI ATAM collection](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)                                   | observed 2026-08-24                   | `claim:evaluation:scenario-tradeoff`                                                                 | Architecture tradeoff method, not a scalar acceptance score.                   |
| `source:nist:ai-rmf`               | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                | AI RMF 1.0; observed 2026-08-24       | `claim:evaluation:continuous-independent-tevv`, `claim:evaluation:noncompensatory-project-synthesis` | Voluntary risk framework; no repository authority.                             |
| `source:nasa:swe-211`              | primary-external | [NASA SWE-211](https://swehb.nasa.gov/spaces/SWEHBVD/pages/102695542/SWE-211%2B-%2BTest%2BLevels%2Bof%2BNon-Custom%2BDeveloped%2BSoftware) | observed 2026-08-24                   | `claim:evaluation:reuse-vv`                                                                          | Reuse guidance; local artifact classes and adoption stages are derived.        |
| `source:chen:metamorphic`          | primary-external | [Chen, Cheung, and Yiu, 1998](https://www.cse.ust.hk/faculty/scc/publ/CS98-01-metamorphictesting.pdf)                                      | technical report HKUST-CS98-01        | `claim:evaluation:metamorphic-oracle`                                                                | Declared relations can themselves be incomplete or wrong.                      |
| `source:nist:paired`               | primary-external | [NIST paired observations](https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm)                                               | observed 2026-08-24                   | `claim:evaluation:paired-comparison`                                                                 | Pairing does not automatically control interference or evaluator drift.        |
| `source:google:canary`             | primary-external | [Google SRE Canarying Releases](https://sre.google/workbook/canarying-releases/)                                                           | observed 2026-08-24                   | `claim:evaluation:representative-attributable`                                                       | Operational practice; local stop and rollback policy remains owner-controlled. |
| `source:zheng:llm-judge`           | primary-external | [Zheng et al., 2023](https://arxiv.org/abs/2306.05685)                                                                                     | arXiv:2306.05685; observed 2026-08-24 | `claim:evaluation:model-judge-bias`                                                                  | Studied settings do not cover every model, task, language, or rubric.          |
| `source:local:eom`                 | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                   | current branch revision               | `claim:evaluation:framework-method-separation`, `claim:evaluation:noncompensatory-project-synthesis` | Decision support only.                                                         |
| `source:local:rubric-contract`     | owner-document   | [Engineering Rubric Operation Contract](../../agent-loop/assessment/engineering-evaluation/rubric-operation/contract.md)                   | current branch revision               | `claim:evaluation:noncompensatory-project-synthesis`                                                 | Rubric operation does not prove an evaluated outcome.                          |
| `source:local:evaluation-contract` | owner-document   | [Engineering Evaluation Contract](../../agent-loop/assessment/engineering-evaluation/contract.md)                                          | v1 draft; 2026-08-24                  | `claim:evaluation:noncompensatory-project-synthesis`                                                 | Passing fixtures prove contract coherence only.                                |
| `source:local:knowledge-bias`      | owner-document   | [Contextual Knowledge And Repository Bias Control](../governance/contextual-knowledge-and-repository-bias-control.md)                      | current branch revision               | contextual facets and non-inference boundary                                                         | No claim of a bias-free repository.                                            |

## Verification Record

- Decision: `revise`
- Verified by: `engineering-evaluation knowledge author; independent architecture and evidence review pending`
- Method: `primary-source comparison, local contract crosswalk, contradiction review, deterministic contract and adversarial test verification`
- Residual uncertainty: `representative historical labels, shadow cohorts, runtime outcomes, correction windows, and owner-selected thresholds remain unavailable`

## Transformation And Evaluation

This page is a loss-aware synthesis of primary evaluation, testing, software
reuse, canary, AI-risk, and model-judge sources with local engineering,
rubric, knowledge-bias, and evaluation contracts. The sources do not define
the local schemas, E0-E5 levels, profiles, or dispositions; those are project
inferences and remain report-only.

### Goal-question-claim compiler

```text
beneficiary + objective + exact subject + viewpoint + environment
  -> material uncertainty
  -> answerable question
  -> falsifiable claim and counterevidence
  -> claim type
  -> compatible method and oracle
  -> metric only when population and unit answer the question
```

An available metric is not evidence of relevance. Unmeasurable material
questions remain explicit limitations.

### Claim-method selector

Use deterministic checks for exact invariants, state traces for lifecycle,
graph closure for typed dependency questions, property/metamorphic tests for
deterministic behavior or weak direct oracles, contract scenarios for
interoperability, rubrics for semantic qualities, representative repeated
benchmarks for stochastic behavior, paired or shadow designs for comparison,
canaries for bounded field evidence, and authorized controlled assignment only
for causal claims. Several weak sources do not sum into a stronger design.

### Non-compensatory reducer

Mandatory exact binding and protected guardrails precede qualifying criteria,
independent review, accepted outcomes, sustainability, and comparative
efficiency. Failure blocks; missing or conflicting required evidence returns
context. No total score is emitted.

### Model-assisted calibration

Evaluate both candidate orders, hide provider and author identity where
possible, preserve inconsistent results as abstention or disagreement, and
calibrate on a frozen human-labeled holdout. Track false allow, false block,
abstention, and chance-corrected agreement. One model judge cannot be sole
Tier 0/1 or self-promotion evidence.

### Reuse negative transfer

Negative transfer occurs when reuse regresses a protected outcome relative to
a frozen current or bespoke baseline under a comparable workload. Count only
cases with complete subject, baseline, workload, evaluator, environment, and
outcome joins. Unjoined cases are unavailable, not successes.

## Relationships

- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:architecture:governed-recursive-artifact-improvement`
- `knowledge:governance:contextual-knowledge-bias-control`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- [Engineering Evaluation Governance](../../agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md)
- [Engineering Evaluation Operation](../../agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance-structure.md)
- [Artifact RSI Evaluation Contract](../../agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/contract.md)

## Retrieval Cues

`work evaluation`, `task result quality`, `reusable artifact evaluation`,
`artifact adoption`, `negative transfer`, `GQM`, `claim method selector`,
`metamorphic test`, `paired workload`, `shadow evaluation`, `canary`,
`model grader`, `rubric calibration`, `false allow`, `false block`,
`accepted outcome`, `evaluator RSI`.

## Unknowns And Conflicts

- Generic quality frameworks do not supply local thresholds or stakeholder
  priorities.
- Agreement does not prove truth, independence, fairness, or causality.
- Paired and before/after comparisons remain vulnerable to interference,
  carryover, population drift, and environment drift.
- A model-judge mitigation may introduce another framing or language bias.
- Reuse value is context-specific and cannot be inferred from adoption count.
- Schemas and passing fixtures prove mechanism coherence only.

## Invalidation And Refresh

Invalidate an assessment when its objective, subject digest, profile, method,
workload, population, evaluator, evidence, policy, accepted outcome, or material
context changes. Refresh this page when the method catalog, evidence-level
meaning, AI-judge evidence, component classes, accepted-outcome model, reuse
policy, or runtime observation adapter materially changes. The knowledge and
independent-validation owners review stale content.

## Non-Authority Boundary

This page cannot select a six-mode route, execute work, rank a person or team,
accept a result, adopt an artifact, promote a checker or rubric, authorize an
experiment, migrate consumers, retire or remove an artifact, accept risk, or
activate an effect. It cannot convert unavailable evidence into success.

## Change History

- 2026-08-24: Added the draft shared work and reusable-artifact evaluation
  model, primary-source evidence, context facets, method selector,
  non-compensatory reducer, negative-transfer rule, and evaluator RSI boundary.
