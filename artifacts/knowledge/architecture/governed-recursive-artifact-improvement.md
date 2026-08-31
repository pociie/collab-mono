# Governed Recursive Artifact Improvement

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:governed-recursive-artifact-improvement`
- Knowledge type: `source-analysis`
- Status: `draft`
- Scope: `revision-bound improvement of reusable engineering artifacts through create, improve, split, merge, retire, remove, and retain proposals`
- Owners: `loop-architecture owner, artifact owner, and independent engineering validator`
- Tags: `RSI, recursive-improvement, reuse, maintenance, split, merge, retirement, removal, rubric, MAPE-K`
- Last reviewed: `2026-08-24`
- Review cadence: `180 days or on artifact lifecycle, rubric, checker, migration, or effect-authority change`
- Content revision: `governed-recursive-artifact-improvement/v1`
- Reuse role: `source analysis, architecture constraint, and improvement-loop design evidence`

## Summary

Reusable engineering artifacts need a closed improvement loop, but recursive
improvement should describe evidence flow across accepted revisions rather than
an agent's authority to change and approve itself. The suitable project model
is a managed-artifact loop with separate observation, candidate generation,
deterministic validation, independent review, owner decision, effect, and
outcome observation.

## Scope And Applicability

Use this page when designing or reviewing reusable workflow, loop, agent,
architecture, skill, hook, contract/checker, knowledge/reference, or dynamic
blueprint evolution. It supports report-only `create`, `improve`, `split`,
`merge`, `retire`, `remove`, and `retain` candidates.

It does not establish a current repository inventory, causal improvement,
runtime activation, source mutation, promotion, retirement, removal, or
authority. Model weight training and unrestricted autonomous self-modification
are outside scope.

## Knowledge Claims

| Claim ID                                             | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                | Confidence | Source refs                                                         |
| ---------------------------------------------------- | -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------- |
| `claim:artifact-improvement:lifecycle-separation`    | inference      | constraint, procedure | Improvement, retirement, removal, and ordinary operation need separate states and evidence because maintenance guidance distinguishes maintenance and disposal from operation.                                           | high       | `source:iso:14764-2022`, `source:nasa:swe-147`                      |
| `claim:artifact-improvement:planned-reuse`           | source         | rule, evidence        | Reusability must be planned and supported by modularity, documentation, interfaces, validation, versioning, lifecycle, licensing, limitations, and target-context assessment; apparent repetition alone is insufficient. | high       | `source:nasa:swe-147`                                               |
| `claim:artifact-improvement:managed-loop`            | inference      | pattern, procedure    | A monitor-analyze-plan-execute loop sharing revision-bound knowledge is an appropriate control skeleton when managed artifacts remain separate from the report-only improvement controller.                              | medium     | `source:ibm:mape-k`, `source:iso:14764-2022`                        |
| `claim:artifact-improvement:feedback-candidate-only` | inference      | mechanism, limitation | Iterative self-feedback and verbal feedback memory can propose and refine candidates, but same-model feedback does not prove evaluator independence, acceptance, or promotion.                                           | high       | `source:neurips:self-refine`, `source:arxiv:reflexion`              |
| `claim:artifact-improvement:lineage-sandbox`         | inference      | mechanism, risk       | Variant lineage, diversified candidates, sandbox evaluation, and empirical comparison are useful discovery mechanisms; autonomous self-modification and self-promotion remain outside the admitted project boundary.     | medium     | `source:arxiv:darwin-godel-machine`, `source:local:rubric-contract` |
| `claim:artifact-improvement:noncompensatory-rubric`  | inference      | constraint, rule      | Authority, provenance, responsibility, consumer/dependency closure, privacy, licensing, validation, recovery, migration, and role separation are noncompensatory; comparative metrics apply only after those gates pass. | high       | `source:local:rubric-contract`, `source:nasa:swe-147`               |

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                                                        | Revision or observation                 | Supports                                                                                                                                           | Limitations                                                                           |
| ----------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `source:iso:14764-2022`             | primary-external | [ISO/IEC/IEEE 14764:2022](https://www.iso.org/standard/80710.html)                                                             | edition 3; observed 2026-08-24          | `claim:artifact-improvement:lifecycle-separation`, `claim:artifact-improvement:managed-loop`                                                       | Public abstract only; project operation model is an inference.                        |
| `source:nasa:swe-147`               | owner-document   | [NASA SWE-147](https://swehb.nasa.gov/spaces/SWEHBVD/pages/102695504/SWE-147%2B-%2BSpecify%2BReusability%2BRequirements)       | handbook version D; observed 2026-08-24 | `claim:artifact-improvement:lifecycle-separation`, `claim:artifact-improvement:planned-reuse`, `claim:artifact-improvement:noncompensatory-rubric` | NASA-specific requirement; project thresholds require local ownership.                |
| `source:ibm:mape-k`                 | primary-external | [IBM autonomic-computing control-loop report](https://dominoweb.draco.res.ibm.com/reports/h-0219.pdf)                          | H-0219; observed 2026-08-24             | `claim:artifact-improvement:managed-loop`                                                                                                          | Control-loop transfer to artifact governance is an inference.                         |
| `source:neurips:self-refine`        | primary-external | [Self-Refine](https://papers.neurips.cc/paper_files/paper/2023/hash/91edff07232fb1b55a505a9e9f6c0ff3-Abstract-Conference.html) | NeurIPS 2023; observed 2026-08-24       | `claim:artifact-improvement:feedback-candidate-only`                                                                                               | Task results do not establish project acceptance authority.                           |
| `source:arxiv:reflexion`            | primary-external | [Reflexion](https://arxiv.org/abs/2303.11366)                                                                                  | arXiv 2303.11366; observed 2026-08-24   | `claim:artifact-improvement:feedback-candidate-only`                                                                                               | Verbal memory is not a durable governance record without sanitization and provenance. |
| `source:arxiv:darwin-godel-machine` | primary-external | [Darwin Godel Machine](https://arxiv.org/abs/2505.22954)                                                                       | arXiv 2505.22954; observed 2026-08-24   | `claim:artifact-improvement:lineage-sandbox`                                                                                                       | Recent research; no production or project-specific safety claim.                      |
| `source:local:rubric-contract`      | owner-document   | `artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md`                                           | repository revision observed 2026-08-24 | `claim:artifact-improvement:lineage-sandbox`, `claim:artifact-improvement:noncompensatory-rubric`                                                  | Report-only contract; no live calibration or promotion.                               |

## Verification Record

- Decision: `revise`
- Verified by: `pending independent architecture and artifact-lifecycle reviewer`
- Method: `primary-source synthesis, local-contract comparison, deterministic synthetic contract tests, unlabeled Git candidate collection, typed semantic-graph projection, and fail-closed evidence joining`
- Residual uncertainty: `no independently reviewed historical holdout, complete runtime/owner consumer closure, calibrated split/merge judgments, live accepted-outcome join, or independently accepted removal case`

## Relationships

- Implements architecture evidence for
  `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/artifact-recursive-improvement-governance.md`.
- Supplies source claims to
  `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/`.
- Extends `knowledge:architecture:engineering-decision-rubrics-reuse` without
  replacing its generic component rubric.
- Uses `knowledge:source:engineering-loop-algorithms-evaluation` for mechanism
  selection and evaluation boundaries.

## Retrieval Cues

- recursive self-improvement, RSI, recursive artifact improvement;
- create, improve, split, merge, retire, remove, retain;
- artifact reuse, duplication, cohesion, change amplification;
- MAPE-K, lineage, sandbox, self-validation, operation-specific rubric;
- zero active consumers, tombstone, migration, rollback.

## Unknowns And Conflicts

- A current bounded portfolio snapshot and typed graph projection observe entry
  artifacts, literal/static relations and 200 Git commits. Runtime lineage,
  owner attestations and worktree settlement remain incomplete, and the
  historical candidates have no independently reviewed operation labels.
- Historical FP/FN, precision and recall are therefore unavailable. The
  synthetic reviewed fixture tests calculation and safety behavior but cannot
  supply project calibration or candidate-promotion evidence.
- Similarity and graph clustering thresholds for split/merge discovery are not
  calibrated and must remain report-only.
- Same-model feedback may improve candidate quality while increasing correlated
  evaluator error; independent validation remains required.
- The value and operational risk of open-ended variant archives for this
  repository are unknown.
- Workflow coverage is limited to canonical examples referenced by the closed
  workflow-kernel registry, and agent-architecture coverage is limited to
  validated `agent-review-architecture/v1` examples. Runtime records and prose
  mentions remain outside the reusable portfolio unless a responsibility and
  extraction rule admits them.

## Invalidation And Refresh

Refresh when the artifact improvement vocabulary, component classes, generic
rubric, migration contract, checker, accepted outcome model, source standards,
or self-improving-agent evidence changes. A live pilot or material false
positive/negative invalidates the synthetic-only claim boundary and requires a
new review.

## Non-Authority Boundary

This page cannot select an operation, change a source artifact, accept a
candidate, waive a criterion, activate a loop, publish a component, retire or
remove an artifact, or grant decision/effect authority.

## Change History

- 2026-08-24: Added unlabeled historical candidate collection, independent
  label/adjudication rules, typed adapter completeness, temporal/family holdout
  replay, per-operation Wilson intervals, unsafe-admission reporting, and an
  exact evidence-closed candidate boundary.
- 2026-08-24: Added the initial source synthesis, operation vocabulary,
  noncompensatory rubric boundary, lineage/sandbox mechanism, and explicit
  self-promotion exclusions.
