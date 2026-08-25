# Artifact RSI Evaluation Research Evidence

## Purpose

This page records the external constructs used to design the bounded artifact
RSI evaluation contract. It is package-local research evidence, not a
repository Knowledge ID, runtime threshold, owner decision, or proof of
improvement.

## Source-Backed Claims

| Claim ID                                             | Kind               | Claim                                                                                                                                                                                                                                                             | Source refs                                             |
| ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `claim:rsi:evaluation-framework-not-local-threshold` | fact and inference | ISO/IEC 25040 provides an evaluation framework, while ISO/IEC 25023 defines measures but explicitly leaves rated value ranges to system, integrity, and user context. Therefore common RSI may define measurement semantics but not one universal pass threshold. | `source:iso:25040`, `source:iso:25023`                  |
| `claim:rsi:scenario-and-tradeoff`                    | fact               | ATAM evaluates architecture against quality goals through stakeholder scenarios and exposes risks, sensitivity points, and tradeoff points. An RSI design claim therefore needs scenario realization and cannot be inferred from file shape alone.                | `source:sei:atam`                                       |
| `claim:rsi:delivery-throughput-and-instability`      | fact               | DORA's current model separates software-delivery throughput from instability and scopes interpretation to one application or service context. Faster delivery cannot compensate for change failures or rework.                                                    | `source:dora:metrics`                                   |
| `claim:rsi:productivity-multidimensional`            | fact               | The SPACE research rejects individual activity or a single dimension as a complete developer-productivity measure. RSI must keep performance, collaboration, flow, and human impact separately observable and must not rank people.                               | `source:microsoft:space`                                |
| `claim:rsi:slo-action-policy`                        | fact and inference | Google SRE separates SLI, SLO, and error-budget policy. A measured value, objective, and action rule are distinct artifacts; an RSI metric must not silently become authority.                                                                                    | `source:google:sre-slo`, `source:google:error-budget`   |
| `claim:rsi:maintenance-lifecycle`                    | fact               | ISO/IEC/IEEE 14764 describes maintenance activities and disposal within the software lifecycle. RSI completion therefore needs maintenance and retirement/removal evidence rather than only initial implementation quality.                                       | `source:iso:14764`                                      |
| `claim:rsi:uncertainty-and-correlation`              | fact and inference | NIST measurement guidance requires explicit treatment and reporting of measurement uncertainty, including correlated inputs. Point deltas without uncertainty and dependence assumptions cannot support a strong improvement claim.                               | `source:nist:tn1297`, `source:nist:uncertainty-machine` |
| `claim:rsi:context-and-independent-review`           | fact               | NIST AI RMF Measure calls for context-relevant methods, benchmarks, uncertainty, independent review, field feedback, and regular reassessment. Model- or agent-related RSI requires deployment-context and affected-party evidence.                               | `source:nist:ai-rmf`                                    |

## Meaningful Metric Conditions

A metric has decision meaning only when all of the following are explicit:

1. **construct** — the requirement or quality characteristic it represents;
2. **subject and population** — the artifact, consumer, workload, or outcome
   population included and excluded;
3. **measurement unit** — event, request, accepted use, change, scenario,
   consumer, duration, cost, or ratio;
4. **numerator and denominator** — including zero-denominator behavior;
5. **window and revision** — baseline and treatment windows plus exact source,
   workload, evaluator, and environment identities;
6. **direction and role** — primary outcome, guardrail, diagnostic,
   efficiency, or sustainability, with increase/decrease/range/invariant
   semantics;
7. **evidence level and uncertainty** — static, synthetic, shadow,
   representative, or accepted-outcome evidence; sample size, dependence,
   missingness, interval, and known confounders;
8. **decision rule owner** — an objective-bound rule frozen before the
   candidate, separate from measurement and effect authority;
9. **countermetrics** — signals that expose gaming, displaced cost, hidden
   regressions, or population harm; and
10. **claim ceiling** — descriptive, associative, comparative, or causal,
    never stronger than the design and evidence allow.

Without these fields, a number is an observation, not RSI effectiveness
evidence.

## Lifecycle Evaluation Model

| Perspective  | Improvement question                                                                                                       | Evidence examples                                                                                      | Common failure                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| design       | Did the candidate better realize requirements and quality scenarios without adding architectural risk?                     | requirement trace, quality-attribute scenario, correspondence, risk/sensitivity/tradeoff record        | document completeness presented as design fitness |
| development  | Did accepted changes move with less failure and rework under the same product context?                                     | exact change/deploy join, validation result, lead time, change failure, escaped regression             | commit/activity count used as productivity        |
| operation    | Did consumers receive better accepted outcomes within reliability and recovery bounds?                                     | SLI/SLO, error-budget consumption, runtime parity, incident/recovery, settlement                       | offline pass presented as runtime benefit         |
| optimization | Did an eligible treatment improve a primary outcome per cost without protected regression or tail harm?                    | paired workload, canary/experiment, uncertainty, Pareto set, cost/outcome join                         | aggregate score hides guardrail regression        |
| maintenance  | Is the benefit retained while change amplification, stale consumers, migration risk, and support effort remain acceptable? | longitudinal window, semantic closure, migration/rollback, maintenance effort, stale/deprecation watch | short-term gain externalizes later cost           |

## Evaluation Design And Claim Ceiling

| Design                      | Minimum use                                                                | Maximum default claim                                      |
| --------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `static_contract`           | schema, vocabulary, invariant, traceability and scenario coverage          | descriptive                                                |
| `synthetic_replay`          | deterministic positive, negative, edge, adversarial and recovery behavior  | descriptive                                                |
| `shadow_replay`             | same observed workload with no treatment effect on consumers               | comparative                                                |
| `paired_workload`           | baseline and treatment evaluated on the same frozen workload and evaluator | comparative                                                |
| `canary`                    | bounded treatment cohort, predeclared guardrails, stop and rollback        | comparative; causal only with justified assignment/control |
| `randomized_controlled`     | randomized assignment, interference and attrition control                  | causal within the evaluated population                     |
| `observational_time_series` | stable measurement process, intervention point and confounder record       | associative by default                                     |

The contract may lower a claim ceiling when assignment, sample,
representativeness, dependence, missingness, or accepted-outcome joins are
weak. It never raises the ceiling from a favorable effect size.

## Statistical And Algorithmic Boundary

- Deterministic checkers own identities, digests, schemas, numerator/
  denominator arithmetic, zero denominators, direction, rule freezing, and
  decision order.
- State machines own candidate, experiment, stop, rollback, observation, and
  settlement transitions.
- Typed graphs own consumer/dependency closure, reachability, migration
  coverage, and invalidation fan-out.
- Statistical estimators may calculate paired differences, rates, quantiles,
  confidence/credible intervals, and sensitivity; the method and assumptions
  remain explicit.
- Pareto/constrained optimization compares only candidates that passed all
  hard and guardrail conditions.
- Rubrics assess semantic fit, scenario adequacy, evidence limitations, and
  tradeoffs that cannot be reduced to exact arithmetic.
- Owners retain requirement, threshold, risk, acceptance, migration, and
  effect decisions.

## Anti-Gaming And Human Boundary

Do not optimize document count, line count, prompt length, commit count, agent
count, message count, test count, invocation count, acceptance count, or one
aggregate RSI score. Use activity only as diagnostic evidence paired with
outcome, quality, stability, cost, and sustainability measures.

Do not use this system to rank a person, team, agent, model, or provider. User
or team preference may compare already eligible alternatives for an exact
scope, purpose, and impact envelope. It cannot lower protected floors, rewrite
historical outcomes, or become identity-wide preference.

## Source Registry

| Source ID                         | Authority           | Source                                                                                                                                                            | Contract use                                                       |
| --------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `source:iso:25040`                | primary external    | [ISO/IEC 25040:2024](https://www.iso.org/standard/83467.html)                                                                                                     | quality evaluation framework                                       |
| `source:iso:25023`                | primary external    | [ISO/IEC 25023:2016](https://www.iso.org/standard/35747.html)                                                                                                     | quantitative quality-measure semantics and contextual thresholds   |
| `source:sei:atam`                 | primary external    | [SEI Architecture Tradeoff Analysis Method](https://www.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method/)                                           | scenarios, risks, sensitivity and tradeoffs                        |
| `source:dora:metrics`             | primary external    | [DORA software delivery performance metrics](https://dora.dev/guides/dora-metrics/)                                                                               | throughput, instability, application context and improvement cycle |
| `source:microsoft:space`          | original research   | [The SPACE of Developer Productivity](https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/) | multidimensional productivity and activity-proxy limits            |
| `source:google:sre-slo`           | primary operational | [Google SRE Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)                                                                      | SLI/SLO and workload-class semantics                               |
| `source:google:error-budget`      | primary operational | [Google SRE Error Budget Policy](https://sre.google/workbook/error-budget-policy/)                                                                                | separate measurement, objective and action policy                  |
| `source:iso:14764`                | primary external    | [ISO/IEC/IEEE 14764:2022](https://www.iso.org/standard/80710.html)                                                                                                | maintenance and disposal lifecycle                                 |
| `source:nist:tn1297`              | primary external    | [NIST Technical Note 1297](https://www.nist.gov/pml/nist-technical-note-1297)                                                                                     | uncertainty evaluation and reporting                               |
| `source:nist:uncertainty-machine` | primary external    | [NIST Uncertainty Machine](https://uncertainty.nist.gov/)                                                                                                         | correlated inputs and measurement model                            |
| `source:nist:ai-rmf`              | primary external    | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                       | context, uncertainty, independent review and field feedback        |

## Limitations And Refresh

- ISO/IEC 25023 is under revision; re-check its status before a standards-
  conformance claim.
- DORA's metric set changed from four to five; bind the observed source
  revision and do not use historical names without mapping.
- Standards and research do not provide project-specific populations,
  thresholds, risk acceptance, causal assignment, or effect authority.
- The current package example validates mechanism behavior and honestly records
  missing live evidence. It is not a measured RSI outcome.
