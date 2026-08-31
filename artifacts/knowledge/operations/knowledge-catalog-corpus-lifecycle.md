# Knowledge Catalog And Retrieval Corpus Lifecycle

## Knowledge Identity

- Knowledge ID: `knowledge:operation:knowledge-catalog-corpus-lifecycle`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `provider-neutral operation of durable knowledge stores, catalogs, derived retrieval corpora, and consumer context`
- Owners: `unassigned; required capability roles are knowledge curator, corpus operator, context composer, and independent validator`
- Tags: `knowledge-catalog, corpus, RAG, retrieval, provenance, freshness, tombstone, evaluation, agent-context`
- Last reviewed: `2026-08-20`
- Review cadence: `90 days or on store, catalog, corpus, retrieval, or knowledge-context contract change`
- Content revision: `knowledge-catalog-corpus-lifecycle/v1-draft`
- Reuse role: `portable source-classification, corpus-admission, synchronization, evaluation, and consumer-boundary procedure`

## Summary

Operate durable knowledge and retrieval artifacts as different products. Owner
sources and reusable knowledge retain claim identity and authority metadata; a
catalog makes them discoverable; a retrieval corpus is a reproducible,
replaceable projection; and a task context selects applicable evidence for one
consumer. A vector index, graph store, manifest, or model response is never the
canonical knowledge source merely because it is searchable.

## Scope And Applicability

Apply this procedure to manual, lexical, sparse, dense, hybrid, graph, and
agent-assisted retrieval. It covers source classification, catalog snapshots,
corpus admission, transformation, synchronization, deletion, evaluation,
privacy, and agent delivery. It does not select a database, embedding model,
retrieval provider, endpoint, workspace name, or production topology.

The procedure assumes that owner documents, reusable claims, project
projections, historical plans, generated evidence, and runtime-private state
can coexist in one filesystem. Their proximity does not make their authority,
lifecycle, or admissibility equivalent.

## Knowledge Claims

| Claim ID                                    | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                             | Confidence | Source refs                                                                                    |
| ------------------------------------------- | -------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| `claim:corpus:four-products`                | inference      | interface, rule       | Canonical sources, discovery catalogs, derived retrieval corpora, and task execution contexts require distinct identities, revisions, owners, and refresh rules.                                                      | high       | `source:w3c:prov-o`, `source:local:knowledge-governance`, `source:local:context-contract`      |
| `claim:corpus:explicit-admission`           | inference      | procedure, constraint | Corpus membership must follow an explicit source-class policy; directory proximity or file extension is insufficient to admit owner documents, reusable knowledge, historical plans, or generated data.               | high       | `source:local:knowledge-policy`, `source:local:reference-wiki`, `source:local:plan-governance` |
| `claim:corpus:mechanism-metadata`           | inference      | interface, constraint | Provider identity, query dialect, endpoint, storage workspace, embedding model, and index parameters are mechanism metadata; consumers should receive provider-neutral evidence and limitation semantics.             | high       | `source:local:module-model`, `source:local:context-contract`, `source:local:rag-lifecycle`     |
| `claim:corpus:freshness-two-axis`           | inference      | procedure, risk       | Freshness requires both source-revision validity and projection/index synchronization; rebuilding an index cannot validate the truth or applicability of its sources.                                                 | high       | `source:local:knowledge-policy`, `source:local:rag-lifecycle`                                  |
| `claim:corpus:deletion-propagates`          | inference      | procedure, risk       | Supersession, revocation, deletion, sensitivity reclassification, and access changes need traceable tombstone or rebuild propagation through catalogs, corpora, caches, and derived contexts.                         | high       | `source:w3c:prov-o`, `source:owasp:rag-security`, `source:local:knowledge-governance`          |
| `claim:corpus:evaluate-separately`          | fact           | procedure, evidence   | Retrieval, grounding, answer or use quality, freshness, safety, privacy, latency, and cost are distinct evaluation dimensions and should not be collapsed into one relevance score.                                   | high       | `source:local:rag-lifecycle`, `source:local:context-contract`                                  |
| `claim:corpus:agent-filesystem-boundary`    | inference      | constraint, risk      | Agent instruction discovery, tracked knowledge retrieval, worktree-local files, and runtime memory are separate input channels; portability requires explicit inclusion and source namespace handling.                | high       | `source:openai:agents-md`, `source:openai:worktrees`, `source:local:workspace-memory`          |
| `claim:corpus:assurance-not-sufficiency`    | inference      | constraint, decision  | A schema-valid and assured Projection may still be insufficient for a declared need; semantic coverage and continue/stop reasoning require a separate assessment bound to the exact Projection and Execution Context. | high       | `source:local:context-assessment`, `source:local:context-contract`                             |
| `claim:corpus:consumption-state-separation` | inference      | interface, evidence   | Knowledge availability, discovery, retrieval, selection, delivery, application, and acceptance are different observations; a file, search result, or delivered prompt cannot prove a later state.                     | high       | `source:local:consumption-contract`, `source:local:contextualization-governance`               |

## Sources And Provenance

Local sources changed by candidate v2 bind the exact entry digest in
`../../../docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v2.sha256`.
The aggregate digest is recorded in the candidate metadata outside the review
subject so the subject does not contain a circular self-attestation.
Unchanged local sources bind the full base commit
`3654f42ee903f703cd3b08aa76855ce5a88cd6c9`.

| Source ID                                   | Authority        | Locator                                                                                                                                     | Revision or observation                                                                                      | Supports                                                                                                 | Limitations                                                                |
| ------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `source:w3c:prov-o`                         | primary-external | [W3C PROV-O](https://www.w3.org/TR/prov-o/)                                                                                                 | W3C Recommendation, 2013-04-30; observed 2026-08-20                                                          | `claim:corpus:four-products`, `claim:corpus:deletion-propagates`                                         | General provenance vocabulary, not a corpus operations contract.           |
| `source:owasp:rag-security`                 | primary-external | [OWASP RAG Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)                              | observed 2026-08-20                                                                                          | `claim:corpus:deletion-propagates`                                                                       | Security guidance; local retention and access owners remain authoritative. |
| `source:openai:agents-md`                   | primary-external | [OpenAI Codex AGENTS.md guidance](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                                             | observed 2026-08-20                                                                                          | `claim:corpus:agent-filesystem-boundary`                                                                 | Codex-specific instruction discovery, not general RAG behavior.            |
| `source:openai:worktrees`                   | primary-external | [OpenAI Codex worktree guidance](https://learn.chatgpt.com/docs/environments/git-worktrees)                                                 | observed 2026-08-20                                                                                          | `claim:corpus:agent-filesystem-boundary`                                                                 | Codex-managed worktrees; other runtimes may copy files differently.        |
| `source:local:knowledge-governance`         | owner-document   | [Knowledge Governance](../governance/knowledge-governance.md)                                                                               | candidate-v2 SHA-256 `4b182353e2cd22394fc6154899e68be652337479f25843815f3c47d7df062f75`                      | `claim:corpus:four-products`, `claim:corpus:deletion-propagates`                                         | Provider-neutral and partly report-only.                                   |
| `source:local:knowledge-policy`             | owner-document   | [Knowledge repository policy](../governance/knowledge-repository-policy.md)                                                                 | base commit `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`                                                       | `claim:corpus:explicit-admission`, `claim:corpus:freshness-two-axis`                                     | Publication policy, not a runtime index implementation.                    |
| `source:local:reference-wiki`               | owner-document   | [Project Reference Wiki](../../../docs/reference/README.md)                                                                                 | candidate-v2 SHA-256 `a6bf1325b3f463b9b208e94cc9d86a06f50e8ed9adaba380a94e94c3d6598266`                      | `claim:corpus:explicit-admission`                                                                        | Collab-mono project projection policy.                                     |
| `source:local:plan-governance`              | owner-document   | [Plan Execution Efficiency Governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)          | base commit `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`                                                       | `claim:corpus:explicit-admission`                                                                        | Planning/execution boundary, not knowledge semantics.                      |
| `source:local:module-model`                 | owner-document   | [Module Operating Model](../../../docs/architecture/module-operating-model.md)                                                              | base commit `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`                                                       | `claim:corpus:mechanism-metadata`                                                                        | Project architecture policy.                                               |
| `source:local:context-contract`             | owner-document   | [Knowledge Context Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)                       | candidate-v2 SHA-256 `e2c01a1d15fd0bb825586340ff970aebca88662dbcc0261491882608700057bb`                      | `claim:corpus:four-products`, `claim:corpus:mechanism-metadata`, `claim:corpus:evaluate-separately`      | Represents evidence; it does not operate a store or retriever.             |
| `source:local:rag-lifecycle`                | owner-document   | [RAG knowledge system lifecycle](../ai/rag-knowledge-system-lifecycle.md)                                                                   | base commit `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`; content revision `rag-knowledge-system-lifecycle/v1` | `claim:corpus:mechanism-metadata`, `claim:corpus:freshness-two-axis`, `claim:corpus:evaluate-separately` | Portable lifecycle model; no project corpus is selected.                   |
| `source:local:workspace-memory`             | owner-document   | [Working Memory Governance](../../agent-loop/execution-preparation/working-memory/governance.md)                                            | current native Loop revision                                                                                 | `claim:corpus:agent-filesystem-boundary`                                                                 | Applies to `.collab/memory`; not a tracked knowledge publication contract. |
| `source:local:context-assessment`           | owner-document   | [Knowledge Context Assessment Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/contract.md) | candidate-v2 SHA-256 `f1a95605197753544c809bf493d8a565d8bd6e391bfe6037d1a93bfa0e8a09b5`                      | `claim:corpus:assurance-not-sufficiency`                                                                 | Report-only structural and decision consistency; not semantic truth.       |
| `source:local:consumption-contract`         | owner-document   | [Agent Knowledge Consumption Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-consumption/contract.md)         | candidate-v2 SHA-256 `f86eccd8a483e429afcb93f91ec4048fd99b3a19cf951ceccd74ea66f6f65ab3`                      | `claim:corpus:consumption-state-separation`                                                              | Portable synthetic receipt contract; no live-agent inspection.             |
| `source:local:contextualization-governance` | owner-document   | [Context Resolution Governance](../../agent-loop/execution-preparation/context-resolution/governance.md)                                    | candidate-v2 SHA-256 `fc9cd2f2d9c894e940116b97acd6d0222f6fbba39602ab0bf63091d8b9e35dbc`                      | `claim:corpus:consumption-state-separation`                                                              | Common non-authoritative contextualization rules.                          |

## Verification Record

- Decision: `revise`
- Verified by: `candidate author only; independent knowledge and architecture review pending`
- Method: `owner-boundary comparison, repository implementation inspection, and primary-source reconciliation`
- Residual uncertainty: `production corpus policy, deletion mechanics, access-control enforcement, retrieval thresholds, and provider-specific mappings remain unselected`

## Transformation And Evaluation

A corpus build records source catalog revision, admitted source IDs and
revisions, excluded candidates and reasons, transformation tool revision,
chunking or graph extraction parameters, input and output digests, lossy flags,
access policy, generation time, and tombstone state. A retriever records corpus
revision, query transformation, filters, candidates, scores, dispositions, and
the context Projection it informed.

Evaluation keeps at least these independent views:

- source and claim coverage, including authoritative exclusions;
- retrieval recall/precision or ranked utility against a versioned task set;
- applicability, conflict, and freshness treatment;
- grounded use and unsupported-claim rate;
- injection, poisoning, access, privacy, and deletion behavior;
- context budget, latency, and cost;
- agent consumption across instruction, tracked-file, worktree, and runtime
  memory channels.

No single metric grants acceptance. Thresholds, datasets, evaluator revisions,
candidate digests, and residual uncertainty belong in the evaluation record.

## Operating Procedure

1. Classify every source by owner, authority, lifecycle, sensitivity, purpose,
   and whether it is canonical, reusable, projected, historical, generated, or
   runtime-private.
2. Snapshot the canonical and reusable catalogs by stable ID and immutable
   revision or digest.
3. Freeze a corpus-admission profile with includes, excludes, precedence,
   conflict preservation, freshness, access, and deletion rules.
4. Build a derived corpus in an artifact/runtime-owned location. Never write
   generated index state into an owner document or active plan directory.
5. Validate transformation integrity and preserve lineage from each chunk,
   entity, or graph edge back to its source claim and revision.
6. Evaluate retrieval with representative and adversarial task sets before the
   corpus informs a material decision.
7. Compose a provider-neutral Projection that states selected and excluded
   claims, applicability, conflicts, freshness, and unknowns.
8. Assess the exact Projection and Execution Context against the declared need;
   record coverage, typed retrieval outcome, sufficiency, and continue/request-
   context/stop rationale without granting authority.
9. Deliver only the consumer-bounded Execution Context and record consumption
   states only when their distinct evidence exists. Keep provider
   identifiers, endpoint details, credentials, workspace names, and mutable
   handles in adapter or runtime-private metadata.
10. Observe use, rejection, stale evidence, and incidents. Propose knowledge
    changes separately from corpus rebuilds.
11. On supersession, deletion, or access change, propagate a tombstone or
    rebuild, invalidate affected contexts, and retain an auditable receipt.

## Relationships

- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:operation:agentic-workspace-runtime-memory`
- `knowledge:governance:repository-policy`
- `knowledge:system:project-knowledge-repository-gates`
- `knowledge:system:project-knowledge-agent-consumption`

## Retrieval Cues

`knowledge catalog`, `RAG corpus`, `retrieval index`, `manifest freshness`,
`corpus admission`, `plan history exclusion`, `tombstone`, `source revision`,
`provider-neutral evidence`, `agent filesystem context`, `Codex AGENTS`,
`Orca worktree knowledge`, `context sufficient`, `continue or stop`.

## Unknowns And Conflicts

Different retrieval mechanisms require different transformation and evaluation
details, but mechanism variance does not remove the common provenance and
consumer contracts. Full rebuild and incremental tombstone strategies have
different cost and consistency properties. Files visible in one agent
worktree may be absent in another when ignored/local inputs are not explicitly
copied. These choices remain deployment- and task-specific.

## Invalidation And Refresh

Refresh on source taxonomy, knowledge/reference policy, plan lifecycle,
worktree file-copy behavior, instruction discovery, corpus builder, retrieval
provider, context contract, privacy/access, or deletion policy change. Mark the
procedure stale after a repeated corpus-source inversion, unexplained retrieval
regression, or failure to trace a returned item to an admitted source revision.

## Non-Authority Boundary

This procedure does not select a provider, approve corpus access, authorize a
query or effect, establish semantic truth, accept a plan phase, publish a
knowledge page, mutate runtime state, or permit private memory to enter a
tracked or shared corpus.

## Change History

- 2026-08-20: Added a draft provider-neutral lifecycle for catalogs, derived
  corpora, agent filesystem channels, synchronization, deletion, and evaluation.
- 2026-08-20: Separated Projection assurance from need sufficiency and added
  explicit agent-consumption state evidence.
