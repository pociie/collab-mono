# Task-context Knowledge Reuse

## Knowledge Identity

- Knowledge ID: `knowledge:operation:task-context-knowledge-reuse`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `reuse of stable knowledge across different objectives, repositories, work items, phases, and agent loops`
- Owners: `knowledge curator, context composer, and publication owners`
- Tags: `knowledge-reuse, context-composition, retrieval, applicability, budget, evaluation, feedback`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on knowledge-context, reference-adapter, or loop-discovery change`
- Content revision: `task-context-knowledge-reuse/v1`

## Summary

Reuse knowledge by composing the smallest revision-bound claim set for a named
task purpose. A stable store publishes portable claims; a contextual reference
surface relates those claims to the current repository, target revision,
audience, constraints, owner documents, unknowns, and expected decisions. The
composition is a derived evidence product, not a copied mini knowledge base and
not execution authority.

## Scope And Applicability

Use this procedure for task intake, issue planning, architecture analysis,
implementation, incident response, review, and handoff. It applies whether
retrieval is manual, lexical, semantic, graph-based, or agent-assisted. It is
especially important when knowledge crosses sessions or worktrees and when
stale or conflicting claims could affect a material decision.

## Knowledge Claims

| Claim ID                                       | Kind      | Statement                                                                                                                                                                      | Confidence | Source refs                                                                             |
| ---------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------- |
| `claim:reuse:separate-publication-composition` | inference | Stable reusable claims and task-purpose compositions need distinct owners and lifecycle rules so local context does not silently rewrite general knowledge.                    | high       | `source:w3c:prov-o`, `source:local:knowledge-governance`, `source:local:reference-wiki` |
| `claim:reuse:claim-level`                      | inference | Selection and composition should operate at claim or bounded excerpt granularity while preserving page identity and source lineage.                                            | high       | `source:w3c:prov-o`, `source:kilt:2021`, `source:local:knowledge-contract`              |
| `claim:reuse:applicability`                    | fact      | Risk and trustworthiness depend on context and affected actors, so source authority alone cannot establish that a claim applies to the current use.                            | high       | `source:nist:ai-rmf`, `source:local:knowledge-policy`                                   |
| `claim:reuse:ranking-not-truth`                | inference | Retrieval and reranking scores support discovery but do not prove source integrity, applicability, semantic truth, or authority.                                               | high       | `source:beir:2021`, `source:owasp:rag-security`, `source:local:knowledge-policy`        |
| `claim:reuse:bounded-context`                  | inference | Context needs item, token/byte, redundancy, ordering, and reserved conflict/unknown budgets so volume does not hide relevant evidence or dissent.                              | high       | `source:lost-middle:2024`, `source:local:plan-efficiency`                               |
| `claim:reuse:derived-provenance`               | fact      | A composition should record the entities, activities, agents, revisions, and derivations that produced it, including lossy transformations.                                    | high       | `source:w3c:prov-o`, `source:local:knowledge-contract`                                  |
| `claim:reuse:feedback-not-mutation`            | inference | Task outcomes and corrections should become structured feedback or proposed change sets; they do not automatically mutate reusable knowledge or already-issued task authority. | high       | `source:local:knowledge-governance`, `source:local:publication-governance`              |

## Sources And Provenance

| Source ID                             | Authority        | Locator                                                                                                                             | Revision or observation                             | Supports                                                                                                    | Limitations                                                          |
| ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `source:w3c:prov-o`                   | primary-external | [W3C PROV-O](https://www.w3.org/TR/prov-o/)                                                                                         | W3C Recommendation, 2013-04-30; observed 2026-08-12 | `claim:reuse:separate-publication-composition`, `claim:reuse:claim-level`, `claim:reuse:derived-provenance` | General provenance vocabulary, not a task context protocol.          |
| `source:nist:ai-rmf`                  | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                                            | January 2023; observed 2026-08-12                   | `claim:reuse:applicability`                                                                                 | Risk framework; local task and decision owners remain authoritative. |
| `source:kilt:2021`                    | primary-external | [KILT benchmark](https://aclanthology.org/2021.naacl-main.200/)                                                                     | NAACL 2021; observed 2026-08-12                     | `claim:reuse:claim-level`                                                                                   | Benchmark provenance does not define project context composition.    |
| `source:beir:2021`                    | primary-external | [BEIR benchmark](https://openreview.net/forum?id=wCu6T5xFjeJ)                                                                       | NeurIPS 2021; observed 2026-08-12                   | `claim:reuse:ranking-not-truth`                                                                             | Retrieval relevance benchmarks do not measure truth or authority.    |
| `source:owasp:rag-security`           | primary-external | [OWASP RAG Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)                      | observed 2026-08-12                                 | `claim:reuse:ranking-not-truth`                                                                             | Security guidance, not semantic applicability verification.          |
| `source:lost-middle:2024`             | primary-external | [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/)                                                                       | TACL 2024; observed 2026-08-12                      | `claim:reuse:bounded-context`                                                                               | Model behavior varies by architecture and revision.                  |
| `source:local:knowledge-governance`   | owner-document   | [Knowledge Governance](../governance/knowledge-governance.md)                                                                       | current branch revision                             | `claim:reuse:separate-publication-composition`, `claim:reuse:feedback-not-mutation`                         | Provider-neutral governance, partly report-only.                     |
| `source:local:reference-wiki`         | owner-document   | [Project Reference Wiki](../../../docs/reference/README.md)                                                                         | current branch revision                             | `claim:reuse:separate-publication-composition`                                                              | Project adapter, not cross-project theory.                           |
| `source:local:knowledge-contract`     | owner-document   | [Knowledge Context Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)               | v1 baseline                                         | `claim:reuse:claim-level`, `claim:reuse:derived-provenance`                                                 | V1 lacks the full composition/evaluation envelope described here.    |
| `source:local:knowledge-policy`       | owner-document   | [Knowledge repository policy](../governance/knowledge-repository-policy.md)                                                         | current branch revision                             | `claim:reuse:applicability`, `claim:reuse:ranking-not-truth`                                                | Tracked publication policy, not runtime retrieval.                   |
| `source:local:publication-governance` | owner-document   | [Shared Document Publication Governance](../../agent-loop/document/documentation-surface/shared-document-publication-governance.md) | current branch revision                             | `claim:reuse:feedback-not-mutation`                                                                         | Source-controlled publication only.                                  |
| `source:local:plan-efficiency`        | owner-document   | [Plan Execution Efficiency Governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)  | current branch revision                             | `claim:reuse:bounded-context`                                                                               | Plan/worker context guidance, not retrieval research.                |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `local contract analyst and adversarial knowledge-architecture reviewer`
- Method: `owner-boundary comparison, provenance mapping, retrieval and context-risk review`
- Residual uncertainty: `claim-level extraction quality, token accounting, and task-specific acceptance remain adapter and workload dependent`

## Reuse Procedure

1. **Frame purpose.** Record objective, intended consumer and use, repository or
   system target/revision, risk class, failure concerns, owner sources,
   freshness policy, and context budget.
2. **Discover stores.** Snapshot every searched catalog with adapter, store
   role, revision/digest, observation time, and access principal. Search stable
   IDs, relationships, tags, cues, owner docs, and known contradictions.
3. **Authorize before reading.** Apply tenant, purpose, sensitivity, license,
   and access rules before retrieval. Label external and retrieved text as
   untrusted data.
4. **Retrieve candidates.** Record query transformations, retrieval strategy,
   filters, candidate identities, scores, and source revisions. Scores are
   diagnostic, never truth or authority.
5. **Verify claims.** Confirm source identity, applicability, freshness,
   limitations, conflicts, and required owner documents at claim level.
6. **Compose bounded context.** Deduplicate and select the minimum claim set;
   reserve budget for dissent and unknowns; record order, excerpts,
   transformations, measured use, exclusions, truncation, and rationale.
7. **Evaluate the packet.** Check source/claim coverage, unresolved material
   conflicts, stale or unsafe use, budget compliance, injection/poisoning
   disposition, packet digest, and non-authority boundary.
8. **Bind to the task.** Attach the immutable packet revision/digest. Work scope,
   decisions, capability, and acceptance remain separate owner records.
9. **Observe use.** Record whether knowledge was used, rejected, contradicted,
   or found stale; link task outcomes through opaque evidence refs.
10. **Propose change.** Route corrections and new knowledge through an
    add/update/supersede/archive change set, independent validation, expected
    base checks, and one publication owner.

## Composition Output

A reconstructable composition should name:

- purpose, consumers, target, decision/use boundary, risk and safety policies;
- all searched catalog snapshots and selected item/store bindings;
- claim applicability, source revisions, freshness, limitations and conflicts;
- retrieval candidates and dispositions without treating rank as truth;
- transformations and input/output digests;
- declared and measured item/token/byte/excerpt budgets;
- evaluation criteria, results, uncertainty and validator;
- feedback/refresh proposal refs and packet canonical digest;
- `authorityEffect: none`.

## Relationships

- `knowledge:ai:llm-application-engineering`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:governance:repository-policy`

## Retrieval Cues

`knowledge reuse`, `task context`, `context packet`, `reference wiki`,
`knowledge composition`, `claim applicability`, `context budget`, `retrieval
rationale`, `cross-session context`, `knowledge feedback`, `RAG context`.

## Unknowns And Conflicts

Claim-level extraction and automated ranking can omit context or introduce
lossy summaries. Larger contexts can improve coverage while degrading focus,
cost, privacy, or position robustness. A task-specific reference may be durable
and reusable inside one repository without being portable enough for the
artifact store; applicability and owner boundaries decide placement.

## Invalidation And Refresh

Refresh on knowledge governance/context contract change, reference-adapter role
change, new retrieval or context-position evidence, security or privacy policy
change, or repeated stale/misapplied knowledge incidents.

## Non-Authority Boundary

This procedure does not authorize access, create work scope, accept a decision,
grant a capability, validate semantic truth, publish a page, or mutate a task,
issue, worktree, runtime, or external system.

## Change History

- 2026-08-12: Established cross-task knowledge reuse through purpose-bound,
  claim-level, evaluated context composition.
