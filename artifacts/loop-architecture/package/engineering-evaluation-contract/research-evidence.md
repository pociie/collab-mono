# Engineering Evaluation Research Evidence

## Evidence Set

| Construct                           | Primary source                                                                                                                             | Contract consequence                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| goal-driven measurement             | [NASA Goal/Question/Metric](https://ntrs.nasa.gov/api/citations/19920010178/downloads/19920010178.pdf)                                     | bind object, purpose, viewpoint, and environment before deriving questions and metrics                                    |
| reusable quality-evaluation process | [ISO/IEC 25040:2024](https://www.iso.org/standard/83467.html)                                                                              | keep framework semantics separate from replaceable measurement and test media                                             |
| architecture quality scenarios      | [SEI ATAM collection](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)                                   | evaluate business drivers, scenarios, risks, sensitivities, and tradeoffs instead of one architecture score               |
| continuous and independent TEVV     | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                | require representative conditions, uncertainty, independent assessment, production observation, and evaluation of metrics |
| reused-software V&V                 | [NASA SWE-211](https://swehb.nasa.gov/spaces/SWEHBVD/pages/102695542/SWE-211%2B-%2BTest%2BLevels%2Bof%2BNon-Custom%2BDeveloped%2BSoftware) | validate reused artifacts against current project requirements and assigned role; prior use is not sufficient             |
| weak-oracle behavior testing        | [Chen, Cheung, and Yiu, Metamorphic Testing](https://www.cse.ust.hk/faculty/scc/publ/CS98-01-metamorphictesting.pdf)                       | declare relations between source and follow-up cases when direct expected outputs are unavailable                         |
| paired comparison                   | [NIST paired observations](https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm)                                               | compare corresponding baseline/candidate measurements on the same unit rather than unrelated populations                  |
| representative field comparison     | [Google SRE Canarying Releases](https://sre.google/workbook/canarying-releases/)                                                           | preserve representativeness, attribution, stop, rollback, and copied-traffic contamination limits                         |
| model-judge bias                    | [Zheng et al., 2023](https://arxiv.org/abs/2306.05685)                                                                                     | close criteria, blind identity, swap order, calibrate against human holdouts, and retain abstention/disagreement          |

## Project Synthesis

The sources do not define this repository's exact schema, evidence levels, or
dispositions. The project synthesis is:

1. compile `goal -> question -> claim -> claim type` before choosing a method;
2. select the strongest feasible design but publish the weakest supported
   claim;
3. separate exact, transition, graph, behavioral, semantic, stochastic,
   runtime, and causal mechanisms;
4. reduce mandatory and protected evidence non-compensatorily;
5. join asserted value to an accepted outcome and correction window; and
6. treat evaluators, profiles, rubrics, workloads, and metrics as versioned
   reusable artifacts subject to independent calibration and RSI.

## Limitations

- ISO and quality models do not provide project-specific thresholds.
- Metamorphic relations can be wrong and require independent review.
- Paired designs control unit differences but do not automatically control
  carryover, interference, evaluator drift, or environment contamination.
- Canary and observational evidence normally supports comparative or
  associative claims, not causal claims by default.
- Model-judge agreement is not truth, fairness, independence, or acceptance.
- Reuse benefit varies by purpose, environment, consumer, constraints, time,
  and integration cost.

## Refresh Triggers

Refresh this evidence when evaluation profiles, claim ceilings, AI grader
methods, accepted-outcome semantics, component classes, reusable-artifact
adoption policy, or runtime observation adapters materially change.
