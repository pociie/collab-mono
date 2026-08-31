# Engineering Loop Algorithms And Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:source:engineering-loop-algorithms-evaluation`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `algorithm and mechanism introduction, reusable-artifact retrieval, bounded selection, stateful loop control, external-effect recovery, and evaluation`
- Owners: `loop-architecture, knowledge, and engineering assurance owners`
- Tags: `algorithm, mechanism, rubric, retrieval, BM25, RRF, MMR, set-cover, state-machine, idempotency, TEVV`
- Last reviewed: `2026-08-24`
- Review cadence: `180 days or on algorithm, catalog, evaluation-corpus, risk-policy, or runtime-adapter change`
- Content revision: `engineering-loop-algorithms-evaluation/v1`
- Reuse role: `source analysis and mechanism-selection evidence`

## Summary

An engineering loop needs an algorithm when repeated inputs must be transformed
under explicit invariants, budgets, dependencies, failure semantics, or
reproducibility requirements. It needs a rubric before the algorithm when the
system must first decide whether a checklist, exact method, deterministic
heuristic, model-assisted method, recovery protocol, or human-owned judgment is
appropriate.

The safe composition is noncompensatory: hard admission and authority gates
precede ranking; lifecycle control is separated from candidate selection;
heuristics and learned methods begin in shadow evaluation; and retrieval scores
remain discovery evidence rather than truth or acceptance.

## Scope And Applicability

Use this analysis for loop coordination, reusable-artifact discovery, context
selection, memory lifecycle, tool/MCP effects, knowledge acquisition, and
plan-realization checks. It supports a bounded deterministic baseline and an
evaluation design. It does not establish live corpus quality, provider
capability, runtime activation, human consensus, authorization, or acceptance.

The implementation in this repository currently applies the assessment rubric
and a reusable-artifact discovery baseline. Other rows in the mechanism map are
requirements and candidates, not claims that a runtime adapter already exists.

## Context And Domain Facets

| Facet ID                                | Dimension             | Scheme and value refs                                          | Scope and combination rule                                                                                     | Valid interval or observed at | Evidence refs                                           | Limitations                                            |
| --------------------------------------- | --------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------- | ------------------------------------------------------ |
| `facet:algorithm:repository-revision`   | temporal              | `scheme:time:repository-revision`; `2026-08-24`                | Applies only with the exact catalog and source digests; combines conjunctively with the environment facet.     | observed 2026-08-24           | `source:local:engineering-rubric`                       | Later repository state may invalidate results.         |
| `facet:algorithm:reference-environment` | technical-environment | `scheme:environment:reference`; `markdown-json-python-offline` | Markdown artifacts, closed JSON records, deterministic Python reference implementations, and offline fixtures. | current bounded baseline      | `source:acm:algorithm-engineering`                      | Does not represent a live service or provider adapter. |
| `facet:algorithm:language-coverage`     | cultural-linguistic   | `scheme:language:query`; `ko-en-limited`                       | Korean and English token characters are accepted; no claim of equal corpus/query performance.                  | observed 2026-08-24           | `source:beir:2021`                                      | No multilingual judged cohort.                         |
| `facet:algorithm:authority-context`     | organizational        | `scheme:authority:effect`; `none`                              | Applies only as report-only evidence; never composes into effect authority.                                    | invariant                     | `source:nist:ai-rmf`, `source:local:engineering-rubric` | An external owner decision is still required.          |

Organizational authority, culture, language, jurisdiction, and stakeholder
preference remain explicit inputs or `unknown`; the ranker must not infer them
from paths, identity, locale, or popularity.

## Semantic Model And Typed Relationships

| Concept ID                              | Concept type | Abstraction level | Scheme ref                       | Scope note                                               | Claim refs                                                       |
| --------------------------------------- | ------------ | ----------------- | -------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- |
| `concept:algorithm-introduction-rubric` | pattern      | A3                | `scheme:mechanism-assessment/v1` | Noncompensatory design-time assessment pattern.          | `claim:algorithm:introduction-gates`                             |
| `concept:reusable-artifact-discovery`   | mechanism    | A2                | `scheme:artifact-discovery/v1`   | Bounded metadata selection; not context materialization. | `claim:retrieval:hard-filter-first`, `claim:selection:set-cover` |
| `concept:bm25`                          | mechanism    | A2                | `scheme:information-retrieval`   | Lexical relevance baseline.                              | `claim:retrieval:bm25-baseline`                                  |
| `concept:rrf`                           | mechanism    | A2                | `scheme:rank-fusion`             | Position-based fusion of independent rankings.           | `claim:retrieval:rank-fusion`                                    |
| `concept:greedy-set-cover`              | mechanism    | A2                | `scheme:combinatorial-selection` | Deterministic required-capability coverage heuristic.    | `claim:selection:set-cover`                                      |
| `concept:mmr`                           | mechanism    | A2                | `scheme:diversity-reranking`     | Optional relevance/diversity fill after coverage.        | `claim:selection:mmr`                                            |

| Relation ID                          | Source ref                            | Relation type | Target ref                            | Origin            | Claim/evidence refs                 | Context facet refs                      |
| ------------------------------------ | ------------------------------------- | ------------- | ------------------------------------- | ----------------- | ----------------------------------- | --------------------------------------- |
| `relation:discovery:uses-bm25`       | `concept:reusable-artifact-discovery` | uses          | `concept:bm25`                        | explicit_authored | `claim:retrieval:bm25-baseline`     | `facet:algorithm:reference-environment` |
| `relation:discovery:uses-rrf`        | `concept:reusable-artifact-discovery` | uses          | `concept:rrf`                         | explicit_authored | `claim:retrieval:rank-fusion`       | `facet:algorithm:reference-environment` |
| `relation:discovery:uses-cover`      | `concept:reusable-artifact-discovery` | uses          | `concept:greedy-set-cover`            | explicit_authored | `claim:selection:set-cover`         | `facet:algorithm:repository-revision`   |
| `relation:discovery:uses-mmr`        | `concept:reusable-artifact-discovery` | uses          | `concept:mmr`                         | explicit_authored | `claim:selection:mmr`               | `facet:algorithm:repository-revision`   |
| `relation:discovery:depends-catalog` | `concept:reusable-artifact-discovery` | depends_on    | `artifact:catalog:reusable-artifacts` | explicit_authored | `claim:retrieval:hard-filter-first` | `facet:algorithm:repository-revision`   |

These are typed `uses` and `depends_on` relationships, not `is_a`
relationships and not evidence of runtime authority.

## Projection Materialization Profiles

| Profile ID                               | Record kind                     | Purpose and eligible consumer                            | Canonical inputs and selection rule                                                         | Maximum disclosure | Materialization and persistence boundary                          | Refresh, deletion, and fallback                                                   | Authority effect |
| ---------------------------------------- | ------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------- |
| `profile:algorithm:knowledge-projection` | `knowledge-projection/v1`       | Design-time mechanism assessment and research consumers. | Select accepted claims, applicability, limitations, and source refs by competency question. | D3                 | Durable profile; projection instance is derived and digest-bound. | Refresh on page/source/catalog change; fall back to source page.                  | `none`           |
| `profile:algorithm:execution-context`    | `execution-context/v1`          | One named worker and bounded functional requirement.     | Materialize the smallest admitted claims plus missing capability and limitation evidence.   | D4                 | Consumer-specific ephemeral record outside the reusable store.    | Delete at task boundary; fail closed to D1 metadata when admission is unresolved. | `none`           |
| `profile:algorithm:knowledge-graph`      | `knowledge-graph-projection/v1` | Search and typed relationship traversal.                 | Derive only explicit claim/source/mechanism/dependency identifiers from exact digests.      | D2                 | Disposable graph, not canonical knowledge.                        | Delete and regenerate on any input digest change.                                 | `none`           |

## Bias And Coverage Assurance

| Bias ID                            | Bias class                | Stage      | Risk mechanism                                                            | Detection evidence                                         | Mitigation and counterevidence                                                       | Residual limitation                                       | Review owner                  |
| ---------------------------------- | ------------------------- | ---------- | ------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------- | ----------------------------- |
| `bias:retrieval:catalog-selection` | systemic                  | collection | The curated catalog omits unknown or unregistered artifacts.              | capability gap and rejected/absent coverage report         | explicit abstention, gap preservation, catalog review, external research handoff     | Unknown artifacts remain undiscoverable until registered. | `owner:loop-architecture`     |
| `bias:retrieval:language`          | statistical-computational | retrieval  | Lexical token overlap differs by language and terminology.                | per-language query judgments and zero-result review        | aliases, multilingual fixtures, shadow semantic candidate, retained lexical baseline | Current cohort is too small for parity claims.            | `owner:knowledge`             |
| `bias:retrieval:ranking-exposure`  | statistical-computational | retrieval  | Ranking repeatedly exposes popular or richly described entries.           | rank/exposure distribution and known-relevance judgments   | hard filters, capability coverage, diversity, negative cases, no feedback promotion  | Metadata quality still affects exposure.                  | `owner:loop-architecture`     |
| `bias:evaluation:local-judgment`   | human                     | evaluation | Repository authors define the relevance set and may encode local framing. | independent disagreement record and source-family coverage | separate safety metrics, independent review before promotion, retained unknowns      | No independent judgment cohort yet.                       | `owner:engineering-assurance` |

Retrieval can reproduce catalog, terminology, language, temporal, popularity,
and source-availability bias. A high rank must not suppress missing viewpoints,
counterevidence, an unregistered capability, or a hard status/risk exclusion.
Controls are closed eligibility filters, source and catalog revisions,
capability coverage, explicit abstention, representative/edge/negative/
adversarial cases, known-relevance judgments, and retained limitations.

This source set emphasizes information retrieval, combinatorial selection,
software testing, AI risk evaluation, and distributed-effect reliability. It
does not prove equal performance across languages, organizations, domains, or
live repositories. Repository-specific evaluation judgments may encode local
framing and require independent review before promotion.

## Knowledge Claims

| Claim ID                                | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                     | Confidence | Source refs                                                                                                        |
| --------------------------------------- | -------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `claim:algorithm:introduction-gates`    | inference      | constraint, procedure | Authority separation, typed inputs, invariants, failure states, privacy, observability, and conditional recovery are mandatory gates; a weighted score must not compensate for their failure.                                 | high       | `source:nist:ai-rmf`, `source:nist:ai-tevv`, `source:acm:algorithm-engineering`, `source:local:engineering-rubric` |
| `claim:retrieval:hard-filter-first`     | inference      | rule, risk            | Status, kind, risk support, provenance, and instruction admission must be resolved before relevance ranking so an ineligible high-scoring candidate cannot be selected.                                                       | high       | `source:nist:ai-rmf`, `source:beir:2021`, `source:local:knowledge-policy`                                          |
| `claim:retrieval:bm25-baseline`         | source         | procedure             | BM25 is a transparent lexical retrieval baseline; heterogeneous retrieval quality requires evaluation across representative query families rather than one collection or average alone.                                       | high       | `source:robertson:bm25`, `source:beir:2021`                                                                        |
| `claim:retrieval:rank-fusion`           | source         | mechanism             | Reciprocal-rank fusion combines independent ranked lists without treating their raw score scales as commensurate and provides a deterministic ensemble baseline.                                                              | high       | `source:cormack:rrf`                                                                                               |
| `claim:selection:set-cover`             | inference      | mechanism, limitation | Required capability coverage under item/dependency cost is a weighted set-cover instance; deterministic greedy benefit-per-cost is a bounded heuristic and must report uncovered requirements instead of claiming optimality. | high       | `source:chvatal:set-cover`                                                                                         |
| `claim:selection:mmr`                   | source         | mechanism, tradeoff   | MMR-style selection can balance relevance and novelty for optional context fill, but it must run only after hard admission and required-capability coverage.                                                                  | high       | `source:carbonell:mmr`                                                                                             |
| `claim:evaluation:property-metamorphic` | inference      | procedure, evidence   | Deterministic replay, permutation invariance, dependency closure, budget bounds, and fail-closed behavior are executable properties; generated and metamorphic cases complement but do not replace representative examples.   | high       | `source:claessen-hughes:quickcheck`, `source:acm:algorithm-engineering`                                            |
| `claim:evaluation:separate-metrics`     | inference      | rule, risk            | Correctness, eligible recall, unsafe selection, dependency closure, latency, cost, robustness, and external validity require separate evidence; a scalar total can hide a safety failure.                                     | high       | `source:nist:ai-tevv`, `source:beir:2021`, `source:acm:algorithm-engineering`                                      |
| `claim:effect:idempotent-recovery`      | source         | rule, risk            | Retrying external effects safely requires operation-specific idempotency identity, uncertain-outcome handling, bounded retry, and reread/reconciliation rather than assuming that transport failure means no effect.          | high       | `source:aws:idempotent-api`, `source:local:tool-adapter`                                                           |

## Functional Requirement And Mechanism Map

| Requirement area             | Invariant or failure to expose                                               | Baseline mechanism                                                                                                          | Evaluation evidence                                                                                          | Current state                                                        |
| ---------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| workflow/coordination        | legal transitions, dependency order, quorum/dissent, timeout, settlement     | deterministic state machine plus domain-specific graph or consensus rule; human decision for authority-bearing disagreement | transition coverage, deadlock/livelock, duplicate event, dissent preservation, settlement completeness       | assessment example; runtime algorithm remains domain-owned           |
| reusable-artifact discovery  | eligibility, required capability, dependency closure, budget, stable tie     | hard filters + BM25 + RRF + weighted greedy set-cover + MMR optional fill + abstention                                      | eligible recall, required-capability recall, precision, unsafe selection, closure, determinism, latency/cost | reference implementation and offline evaluation added                |
| execution-context selection  | purpose, disclosure, token budget, instruction/privacy admission, freshness  | constrained selection over admitted claims; deterministic materialization and provenance                                    | required claim recall, prohibited disclosure, stale inclusion, token budget, citation faithfulness           | discovery output only; materializer intentionally absent             |
| memory lifecycle             | namespace, TTL/freshness, deduplication, contradiction, compaction, recovery | state machine + content/digest identity + retention/eviction policy + reconciliation                                        | recovery replay, stale/duplicate/conflict fixtures, information-loss audit, privacy deletion                 | assessment example; workspace-memory contract remains authority      |
| tool/MCP operation           | capability admission, idempotency, uncertain outcome, receipt, retry budget  | effect state machine + idempotency key + bounded backoff + reread/reconcile                                                 | duplicate request, timeout-before/after-effect, provider substitution, receipt completeness                  | assessment example and tool-adapter contract; no provider activation |
| knowledge acquisition        | competency-question coverage, gap priority, evidence conflict, saturation    | progressive foraging/sensemaking state machine + gap prioritization heuristic                                               | coverage/gap accuracy, source-family diversity, contradiction retention, marginal information gain           | existing progressive-knowledge contract                              |
| plan-realization conformance | declared output to observed output mapping, digest and acceptance boundaries | deterministic bipartite matching or rule-based conformance report before heuristic suggestions                              | false match/miss, renamed/moved output, extra output, stale plan, authority separation                       | outside this bounded implementation; preserve concurrent work        |

## Evaluation Rubric

Do not calculate a global weighted total. Apply gates in this order:

1. **Admission:** owner, purpose, authority/effect boundary, typed input,
   provenance, privacy, and fail-closed unknowns are explicit.
2. **Mechanism necessity:** repetition, scale, statefulness, concurrency,
   constraint complexity, semantic uncertainty, error impact, audit need, drift,
   and latency are classified.
3. **Mechanism fit:** exact feasibility, objective definition, control/selection
   separation, recovery semantics, abstention, and deterministic tie rules are
   recorded.
4. **Oracle:** representative, edge, negative, and adversarial fixtures define
   expected outputs or properties; unsafe selection and authority drift are
   zero-tolerance gates.
5. **Comparative evidence:** recall/precision, coverage, latency, cost,
   robustness, and operator burden remain separate; heuristics/models run in
   shadow before any activation proposal.
6. **Promotion:** independent review, rollback, drift monitoring, a named owner,
   and a separate activation decision are required.

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                                                                                                                                              | Revision or observation                 | Supports                                                    | Limitations                                                         |
| ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `source:nist:ai-rmf`                | primary-external | [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)                                                                                                                           | observed 2026-08-24                     | risk, governance, measurement, lifecycle                    | Voluntary framework; does not choose a local algorithm.             |
| `source:nist:ai-tevv`               | primary-external | [NIST AI Test, Evaluation, Validation and Verification](https://www.nist.gov/ai-test-evaluation-validation-and-verification-tevv)                                                                                    | observed 2026-08-24                     | evaluation separation and trustworthy measurement           | AI-wide guidance, not a repository acceptance threshold.            |
| `source:acm:algorithm-engineering`  | primary-external | [Methodology of Algorithm Engineering](https://doi.org/10.1145/3769071)                                                                                                                                              | ACM Computing Surveys 2025              | correctness, experimental design, validity, reproducibility | General methodology; local fixtures remain limited.                 |
| `source:robertson:bm25`             | primary-external | [The Probabilistic Relevance Framework: BM25 and Beyond](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf)                                                                                   | Foundations and Trends in IR 2009       | lexical ranking baseline                                    | BM25 does not establish semantics or truth.                         |
| `source:beir:2021`                  | primary-external | [BEIR: A Heterogeneous Benchmark for Zero-shot Evaluation of Information Retrieval Models](https://datasets-benchmarks-proceedings.neurips.cc/paper/2021/hash/65b9eea6e1cc6bb9f0cd2a47751a186f-Abstract-round2.html) | NeurIPS Datasets and Benchmarks 2021    | heterogeneous retrieval evaluation                          | Public tasks differ from this repository catalog.                   |
| `source:cormack:rrf`                | primary-external | [Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods](https://research.google/pubs/reciprocal-rank-fusion-outperforms-condorcet-and-individual-rank-learning-methods/)                 | SIGIR 2009                              | rank fusion                                                 | Evidence is not a universal superiority guarantee.                  |
| `source:chvatal:set-cover`          | primary-external | [A Greedy Heuristic for the Set-Covering Problem](https://pubsonline.informs.org/doi/10.1287/moor.4.3.233)                                                                                                           | Mathematics of Operations Research 1979 | greedy set-cover approximation                              | Local dependencies and weights require project-specific evaluation. |
| `source:carbonell:mmr`              | primary-external | [The Use of MMR, Diversity-Based Reranking for Reordering Documents and Producing Summaries](https://aclanthology.org/X98-1025/)                                                                                     | SIGIR workshop 1998                     | relevance/diversity tradeoff                                | Similarity representation controls behavior and bias.               |
| `source:claessen-hughes:quickcheck` | primary-external | [QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs](https://dblp.org/rec/conf/icfp/ClaessenH00)                                                                                                  | ICFP 2000 metadata observed 2026-08-24  | property and generated tests                                | Generated tests are not formal proof.                               |
| `source:aws:idempotent-api`         | primary-external | [Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)                                                                                        | observed 2026-08-24                     | idempotency token and retry semantics                       | AWS design guidance; each provider effect needs local evidence.     |
| `source:local:engineering-rubric`   | owner-document   | [Engineering Decision Rubric Contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                                                                                               | current branch revision                 | local noncompensatory rubric boundary                       | Does not itself activate a mechanism.                               |
| `source:local:knowledge-policy`     | owner-document   | [Knowledge Repository Policy](../governance/knowledge-repository-policy.md)                                                                                                                                          | current branch revision                 | provenance, bias, publication, authority                    | Repository policy, not retrieval quality evidence.                  |
| `source:local:tool-adapter`         | owner-document   | [Tool Adapter Contract](../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)                                                                                                                             | current branch revision                 | local tool effect boundary                                  | Provider-neutral; live capability must be reread.                   |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `implementation owner against primary research, standards, source metadata, repository contracts, and executable fixtures`
- Method: `claim-to-source mapping, noncompensatory authority review, deterministic unit/property/metamorphic testing, and offline judged-query evaluation`
- Residual uncertainty: `small repository-specific relevance set, no multilingual cohort, no historical live-query distribution, no semantic/model shadow candidate, and no independent promotion review`

## Transformation And Evaluation

The applied discovery baseline transforms a revision-bound curated catalog and
request into a report using
`hard-filter-bm25-rrf-greedy-cover-mmr-dependency-closure/v1`. It records input
and output digests and is lossy because it selects metadata and source refs,
not artifact bodies. The initial evaluation includes representative, edge,
negative, and adversarial requests. It measures micro retrieval metrics,
required-capability recall, unsafe selection, dependency closure, and
deterministic replay separately. These fixtures are regression evidence only;
they are not promotion evidence.

## Relationships

- [Algorithm Mechanism Assessment Contract](../../agent-loop/assessment/engineering-evaluation/algorithm-mechanism-assessment/contract.md)
- [Reusable Artifact Discovery Contract](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/contract.md)
- `knowledge:source:responsibility-domain-tool-boundary-algorithm-evaluation`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:progressive-knowledge-acquisition-modeling`

## Retrieval Cues

`where algorithm needed`, `functional requirement mechanism rubric`, `artifact
discovery algorithm`, `BM25 RRF set cover MMR`, `memory lifecycle algorithm`,
`consensus workflow state machine`, `MCP idempotency retry`, `evaluation oracle
shadow`, `context selection budget`, `safe abstention`.

## Unknowns And Conflicts

- Greedy set-cover is reproducible but not necessarily optimal; exact search may
  be preferable for small catalogs when a complete objective is available.
- Lexical retrieval is transparent but language and vocabulary sensitive;
  semantic retrieval may improve recall while adding model, drift, latency,
  privacy, and evaluation obligations.
- The fixture judgment set currently treats dependency artifacts differently
  from topical relevance; dependency precision should be reported separately
  before promotion.
- Consensus algorithms depend on membership, authority, failure, timing, and
  adversary assumptions that no generic workflow score can infer.

## Invalidation And Refresh

Refresh when the catalog/schema, capability vocabulary, ranking parameters,
tokenizer, risk classes, dependency semantics, evaluation judgments, source
revisions, tool-effect policy, context contract, or activation policy changes.
Quarantine stale evaluation results when their catalog or request digest no
longer matches.

## Non-Authority Boundary

This analysis and its algorithms cannot admit instructions, load prompt
context, execute a skill, connect an MCP server, mutate an external system,
authorize a retry, choose an authority-bearing consensus outcome, approve a
plan, accept a result, or promote a mechanism.

## Change History

- 2026-08-24: Added source-backed algorithm-introduction rubric, functional
  requirement map, reusable-artifact retrieval composition, evaluation design,
  bias controls, abstention, and promotion boundaries.
