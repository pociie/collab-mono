# RAG Knowledge System Lifecycle

## Knowledge Identity

- Knowledge ID: `knowledge:ai:rag-knowledge-system-lifecycle`
- Knowledge type: `system`
- Status: `current`
- Scope: `provider-neutral lifecycle for retrieval-augmented knowledge systems`
- Owners: `knowledge system, retrieval, security, and evaluation owners`
- Tags: `RAG, retrieval, ingestion, provenance, reranking, grounding, evaluation, refresh, deletion`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on corpus, retrieval, evaluation, security, or lifecycle-contract change`
- Content revision: `rag-knowledge-system-lifecycle/v1`

## Summary

RAG is a lifecycle that connects explicit non-parametric knowledge to a
generator. It is not equivalent to embeddings, a vector database, or citations.
A reliable system governs source acquisition, parsing and transformations,
indexing, authorization, retrieval and reranking, bounded composition,
generation, validation, evaluation, feedback, refresh, deletion, and
decommissioning as separately observable stages.

## Scope And Applicability

Use this page for RAG, search-assisted generation, knowledge assistants, and
agent context assembly. The pattern supports lexical, sparse, dense, hybrid,
graph, or other retrievers. It deliberately does not select a universal chunk
size, embedding, top K, reranker, metric, or storage product.

## Knowledge Claims

| Claim ID                           | Kind      | Statement                                                                                                                                                                                                               | Confidence | Source refs                                                                               |
| ---------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| `claim:rag:separate-memory`        | fact      | Foundational RAG combines parametric generation with explicit non-parametric memory and retrieval, making corpus and retrieval identity part of the output's evidence.                                                  | high       | `source:rag:lewis-2020`, `source:kilt:2021`                                               |
| `claim:rag:not-vector-only`        | inference | Production RAG must keep corpus, transformation, retrieval, composition, generation, and evaluation contracts separate; vector similarity alone is neither provenance nor truth.                                        | high       | `source:rag:lewis-2020`, `source:w3c:prov-o`, `source:beir:2021`                          |
| `claim:rag:retrieval-tradeoff`     | fact      | Dense retrieval can outperform lexical baselines on some supervised QA benchmarks, while broad zero-shot benchmarks show strong lexical baselines and accuracy/cost tradeoffs for late interaction and reranking.       | high       | `source:dpr:2020`, `source:beir:2021`, `source:colbert:2020`                              |
| `claim:rag:evaluate-components`    | fact      | RAG evaluation benefits from separating retrieval/context relevance, answer faithfulness or grounding, and answer relevance/quality rather than using one end-to-end score.                                             | high       | `source:ragas:2024`, `source:ares:2024`, `source:kilt:2021`                               |
| `claim:rag:human-calibration`      | inference | Automated model-based evaluation is useful for iteration but should record judge revision, uncertainty, and human calibration because judge and dataset error can change acceptance.                                    | high       | `source:ragas:2024`, `source:ares:2024`, `source:nist:ai-600-1`                           |
| `claim:rag:untrusted-corpus`       | fact      | RAG adds attack surfaces for poisoned documents, indirect instructions, hidden content, cross-tenant leakage, access-control errors, and embedding disclosure.                                                          | high       | `source:owasp:rag-security`, `source:owasp:vector-embedding`, `source:nist:ai-100-2e2025` |
| `claim:rag:lifecycle-after-answer` | fact      | Post-deployment monitoring, user feedback, change management, dataset rectification/deletion, incident response, and decommissioning are part of generative AI risk management.                                         | high       | `source:nist:ai-600-1`, `source:local:knowledge-policy`                                   |
| `claim:rag:no-universal-stack`     | inference | No reviewed primary source establishes one universally optimal retrieval stack or lifecycle parameter set; selection must be revision-bound and evaluated on the target corpus, task, risk, latency, and cost envelope. | high       | `source:dpr:2020`, `source:beir:2021`, `source:ragas:2024`, `source:ares:2024`            |

## Sources And Provenance

| Source ID                       | Authority        | Locator                                                                                                                                                      | Revision or observation                             | Supports                                                                                       | Limitations                                                                              |
| ------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `source:rag:lewis-2020`         | primary-external | [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://papers.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html) | NeurIPS 2020; observed 2026-08-12                   | `claim:rag:separate-memory`, `claim:rag:not-vector-only`                                       | Fixed Wikipedia dense-index research setting; not a production lifecycle specification.  |
| `source:kilt:2021`              | primary-external | [KILT benchmark](https://aclanthology.org/2021.naacl-main.200/)                                                                                              | NAACL 2021; observed 2026-08-12                     | `claim:rag:separate-memory`, `claim:rag:evaluate-components`                                   | Shared Wikipedia snapshot and benchmark tasks do not represent every corpus or use case. |
| `source:w3c:prov-o`             | primary-external | [W3C PROV-O](https://www.w3.org/TR/prov-o/)                                                                                                                  | W3C Recommendation, 2013-04-30; observed 2026-08-12 | `claim:rag:not-vector-only`                                                                    | Provenance vocabulary, not retrieval quality or truth scoring.                           |
| `source:dpr:2020`               | primary-external | [Dense Passage Retrieval](https://aclanthology.org/2020.emnlp-main.550/)                                                                                     | EMNLP 2020; observed 2026-08-12                     | `claim:rag:retrieval-tradeoff`, `claim:rag:no-universal-stack`                                 | Supervised open-domain QA setting.                                                       |
| `source:beir:2021`              | primary-external | [BEIR zero-shot retrieval benchmark](https://openreview.net/forum?id=wCu6T5xFjeJ)                                                                            | NeurIPS 2021; observed 2026-08-12                   | `claim:rag:not-vector-only`, `claim:rag:retrieval-tradeoff`, `claim:rag:no-universal-stack`    | Benchmark averages hide local domain, freshness, and infrastructure constraints.         |
| `source:colbert:2020`           | primary-external | [ColBERT](https://arxiv.org/abs/2004.12832)                                                                                                                  | SIGIR 2020; observed 2026-08-12                     | `claim:rag:retrieval-tradeoff`                                                                 | One late-interaction design and evaluation period.                                       |
| `source:ragas:2024`             | primary-external | [RAGAS](https://aclanthology.org/2024.eacl-demo.16/)                                                                                                         | EACL 2024; observed 2026-08-12                      | `claim:rag:evaluate-components`, `claim:rag:human-calibration`, `claim:rag:no-universal-stack` | Automated reference-free metrics do not establish universal correctness.                 |
| `source:ares:2024`              | primary-external | [ARES](https://aclanthology.org/2024.naacl-long.20/)                                                                                                         | NAACL 2024; observed 2026-08-12                     | `claim:rag:evaluate-components`, `claim:rag:human-calibration`, `claim:rag:no-universal-stack` | Synthetic data and judge calibration assumptions remain workload-sensitive.              |
| `source:owasp:rag-security`     | primary-external | [OWASP RAG Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)                                               | observed 2026-08-12                                 | `claim:rag:untrusted-corpus`                                                                   | Community control guidance; cannot prove attack elimination.                             |
| `source:owasp:vector-embedding` | primary-external | [OWASP Vector and Embedding Weaknesses](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/)                                          | 2025 edition; observed 2026-08-12                   | `claim:rag:untrusted-corpus`                                                                   | Risk taxonomy, not a product-specific test suite.                                        |
| `source:nist:ai-100-2e2025`     | primary-external | [NIST adversarial machine learning taxonomy](https://doi.org/10.6028/NIST.AI.100-2e2025)                                                                     | March 2025; observed 2026-08-12                     | `claim:rag:untrusted-corpus`                                                                   | Does not prescribe this repository's architecture.                                       |
| `source:nist:ai-600-1`          | primary-external | [NIST AI RMF Generative AI Profile](https://doi.org/10.6028/NIST.AI.600-1)                                                                                   | July 2024; observed 2026-08-12                      | `claim:rag:human-calibration`, `claim:rag:lifecycle-after-answer`                              | Voluntary risk guidance; retention/legal decisions remain local.                         |
| `source:local:knowledge-policy` | owner-document   | [Knowledge repository policy](../governance/knowledge-repository-policy.md)                                                                                  | current branch revision                             | `claim:rag:lifecycle-after-answer`                                                             | Tracked knowledge storage boundary, not a production index implementation.               |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `RAG evidence scout, local contract analyst, and adversarial reviewer`
- Method: `primary-paper comparison, component evaluation review, security counterexample review, local policy reconciliation`
- Residual uncertainty: `the target corpus, workload, relevance judgments, threat model, latency/cost budget, and legal lifecycle policy are not selected`

## Lifecycle And Required Evidence

| Stage                        | Required questions                                                                                                   | Durable evidence                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| objective and risk           | Who uses the result, for what decision, with what failure impact and authority boundary?                             | objective, consumer, target revision, risk class, owner, non-authority rule                |
| acquisition                  | Which source, principal, tenant, license/use, revision, and trust zone are allowed?                                  | authenticated locator, source revision/digest, access and purpose policy, observation time |
| transformation               | How were bytes parsed, OCRed, normalized, redacted, split, enriched, summarized, or embedded?                        | input/output digests, ordered activity refs, tool versions, assumptions, lossy flag        |
| indexing and synchronization | Which corpus snapshot is queryable and how are additions, updates, deletions, duplicates, and tombstones propagated? | corpus/index digests, synchronization mode, watermark, deletion/reindex receipts           |
| retrieval and reranking      | Which query, filters, strategy, candidates, scores, top K, reranker, and exclusions were used?                       | policy and revision refs, candidate disposition, latency/cost, limitations                 |
| context composition          | Which claim-level excerpts fit the token/byte/item budget and why were others excluded?                              | selected/excluded IDs, order, measured budget, truncation/deduplication, conflict reserve  |
| generation and validation    | Which model/prompt/schema/policy generated the proposal, and which deterministic/domain/safety checks accepted it?   | version digests, citations, validation receipts, limitations, authority effect `none`      |
| evaluation                   | Did retrieval, grounding, answer quality, safety, privacy, latency, and cost pass independent thresholds?            | dataset and evaluator revisions, results, uncertainty, calibration, failure examples       |
| feedback and refresh         | What observations change a claim, corpus, policy, or evaluation?                                                     | feedback disposition, refresh decision, changed-source digest, proposed change set         |
| deletion and decommission    | Which derivatives must be tombstoned, rebuilt, expired, retained under hold, or retired?                             | per-surface receipts, residual copies, decision owner, decommission state                  |

## Security And Isolation

Treat source bytes and retrieved text as data, never privileged instructions.
Enforce source authentication where possible, tenant/purpose/ACL filtering
before retrieval and again before composition, hidden-content and poisoning
review, least-privilege tool separation, output validation, privacy-safe
telemetry, and human approval for high-impact effects. A clean citation or high
similarity score does not prove source integrity.

## Evaluation Model

Keep retrieval, grounding, generation, and system outcomes distinct. Useful
measure families include Recall/Precision or nDCG at K, context relevance,
claim support/faithfulness, answer correctness or utility, citation coverage,
abstention/calibration, injection and leakage attack success, stale-hit rate,
latency, cost, and deletion propagation. Bind thresholds to a named owner and
do not let aggregate quality compensate for a critical safety or authority
failure.

## Relationships

- `knowledge:ai:llm-application-engineering`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:governance:repository-policy`

## Retrieval Cues

`RAG`, `retrieval augmented generation`, `knowledge base`, `vector search`,
`hybrid retrieval`, `reranking`, `chunking`, `grounding`, `RAG evaluation`,
`corpus refresh`, `RAG poisoning`, `embedding security`, `deletion propagation`.

## Unknowns And Conflicts

Dense, lexical, hybrid, and late-interaction results differ by corpus and cost
envelope. Automated evaluation improves iteration speed while creating judge,
calibration, and contamination risk. Deletion in Git, caches, indexes, backups,
and third-party systems has different guarantees and requires an owner policy.

## Invalidation And Refresh

Refresh on material retrieval/evaluation research, NIST or OWASP revision,
local knowledge-context schema change, corpus/index/security architecture
change, deletion or privacy-policy change, or measured drift in quality or
attack resistance.

## Non-Authority Boundary

This page does not select a corpus, retriever, model, vector database, chunking
policy, metric threshold, retention rule, or tool permission. It does not prove
that retrieved content is true or authorize generation to create effects.

## Change History

- 2026-08-12: Established the provider-neutral RAG knowledge-system lifecycle,
  evidence model, security boundary, and component evaluation model.
