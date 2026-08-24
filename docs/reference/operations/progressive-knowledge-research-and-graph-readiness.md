# Progressive Knowledge Research And Graph Readiness

## Knowledge Identity

- Knowledge ID: `knowledge:operation:progressive-knowledge-research-graph-readiness`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab project operation for requirement-driven research across artifacts/knowledge, docs/reference, external sources, and derived graph projections`
- Owners: `project knowledge publication and knowledge architecture owners`
- Tags: `knowledge-research, competency-question, knowledge-gap, expert-pool, external-evidence, taxonomy, context-facet, GraphRAG`
- Last reviewed: `2026-08-23`
- Review cadence: `90 days or on knowledge, reference, research-loop, graph-projection, rubric, or external-tool policy change`
- Content revision: `progressive-knowledge-research-graph-readiness/v1`
- Projection profile ref: `projection-profile:progressive-knowledge-research/v1`

## Summary

This page specializes the reusable progressive knowledge model for Collab. It
defines where a request is translated into competency questions, how local
knowledge and project references are searched progressively, when a classified
gap permits external research, how an `expert_pool` selects one specialist, how
model revisions are reviewed, and how accepted source identities can be
projected into a disposable graph without replacing canonical Markdown.

## Scope And Applicability

Use the procedure for material research, architecture comparison, reusable
artifact improvement, unfamiliar technology assessment, conflicting evidence,
or future GraphRAG pilots. A one-owner-document lookup may remain a single task.

The procedure does not activate an external search tool, agent runtime,
GraphRAG, graph database, vector store, publication write, or work assignment.
Those decisions remain with their current capability, effect, ownership,
instruction-admission, validation, and settlement owners.

## Composition Purpose

- Objective: `apply requirement-driven progressive knowledge acquisition to the current repository without duplicating canonical knowledge or making generated graph data authoritative`
- Intended consumers and use: `research planners, knowledge curators, architecture workers, context assemblers, evidence validators, and future retrieval-pilot owners`
- Target refs and revisions: `artifacts/knowledge, docs/reference, progressive-knowledge-acquisition/v1, knowledge-graph-projection/v1, and progressive-knowledge-research loop at their selected revisions`
- Risk class and failure concerns: `high when external, cultural, security, legal, time-sensitive, or decision-critical evidence is involved; material failures include false authority, unsupported generalization, stale evidence, false graph edges, and hidden conflicts`
- Context budget: `D0/D1 discovery first; D2 only for selected candidates; D3 only for selected gaps; D4 only for the named consumer; runtime budgets remain caller-owned`
- Work kind and phase: `research/planning first; execution and validation are separately admitted`
- Required consumer capabilities: `knowledge catalog discovery, source evidence review, progressive-acquisition checking, graph-projection checking, and project publication validation`

## Projection Binding

- Record kind: `knowledge-projection/v1`
- Projection identity and revision policy: `projection:progressive-knowledge-research/<purpose>/<revision>; rebuild on requirement, source digest, question, model, rubric, or consumer change`
- Authority policy and governing scope: `knowledge governance, repository policy, project reference policy, external-tool context operation, and authorityEffect none`
- Source snapshots: `current artifacts/knowledge index, docs/reference index, selected owner documents, admitted external source observations, and exact contract digests`
- Phase view: `objective -> competency questions -> selected local claims -> gaps -> selected research evidence -> model revisions -> rubric -> terminal recommendation`
- Integrity evidence: `the machine Projection and research-control records carry their own digests; this page is a reusable human profile and does not assert a runtime digest`

## Knowledge Claims

| Claim ID                           | Origin  | Epistemic kind   | Project roles         | Source authority | Normativity | Lifecycle/freshness | Overrideability | Statement                                                                                                                                                                                            | Confidence | Source/input refs                                                                                                                      |
| ---------------------------------- | ------- | ---------------- | --------------------- | ---------------- | ----------- | ------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `claim:project-pka:owner-boundary` | source  | fact             | constraint, interface | owner-document   | normative   | current             | owner-only      | `artifacts/knowledge` owns portable reusable claims, while `docs/reference` owns maintained project-purpose composition and neither generated graph nor runtime context is a replacement owner.      | high       | `source:project:knowledge-policy`, `source:project:reference-policy`, `knowledge:operation:progressive-knowledge-acquisition-modeling` |
| `claim:project-pka:local-first`    | derived | procedure        | rule, procedure       | owner-document   | advisory    | current             | owner-only      | Resolve local owner sources and D0/D1 catalog descriptors before D2/D3 reads; create a gap instead of inventing missing content.                                                                     | high       | `knowledge:operation:progressive-knowledge-acquisition-modeling`, `source:project:research-contract`                                   |
| `claim:project-pka:external-gate`  | derived | procedure        | constraint, risk      | owner-document   | normative   | current             | owner-only      | External research requires a selected partial, missing, stale, conflicted, blocked, or external-primary gap plus current tool/source policy and bounded budget.                                      | high       | `source:project:research-contract`, `source:project:external-tool-operation`                                                           |
| `claim:project-pka:expert-pool`    | derived | procedure        | interface, evidence   | owner-document   | normative   | current             | owner-only      | One research task activates one selected capability-distinct expert; independent questions use separate expert-pool executions and explicit fan-in.                                                  | high       | `source:project:research-loop`, `source:project:pre-route`                                                                             |
| `claim:project-pka:graph-derived`  | derived | decision-context | constraint, risk      | owner-document   | normative   | current             | owner-only      | The first graph candidate is deterministically projected from explicit IDs, claims, sources, and relationships; inferred edges, communities, summaries, and embeddings remain disposable candidates. | high       | `source:project:graph-contract`, `knowledge:operation:progressive-knowledge-acquisition-modeling`                                      |
| `claim:project-pka:rubric-stop`    | derived | procedure        | rule, evidence        | owner-document   | normative   | current             | owner-only      | Mandatory and qualifying criteria are evaluated before ordinal comparison, and only covered competency questions plus accepted conflict/freshness treatment permit a sufficient recommendation.      | high       | `source:project:research-contract`, `source:project:rubric-contract`                                                                   |

## Sources And Provenance

| Source ID                                | Role                          | Revision       | Supports                                           | Limitations                                |
| ---------------------------------------- | ----------------------------- | -------------- | -------------------------------------------------- | ------------------------------------------ |
| `source:project:knowledge-policy`        | owner document                | current branch | canonical/reusable publication boundary            | does not operate retrieval                 |
| `source:project:reference-policy`        | owner document                | current branch | project-purpose Projection boundary                | does not accept reusable claims            |
| `source:project:research-contract`       | reusable report-only contract | v1 candidate   | domain records, rubric, external gap, expert route | structure does not prove semantic truth    |
| `source:project:research-loop`           | reusable report-only loop     | v1 candidate   | iterative ordering, roles, budgets, settlement     | no runtime activation evidence             |
| `source:project:graph-contract`          | reusable report-only contract | v1 candidate   | graph origin, lineage, query and sync boundary     | no GraphRAG runtime installed or evaluated |
| `source:project:rubric-contract`         | owner contract                | current branch | non-compensatory decision order                    | thresholds remain owner-selected           |
| `source:project:external-tool-operation` | project procedure             | current branch | capability/access/source-gap handling              | tool facts require live reread             |
| `source:project:pre-route`               | framework owner document      | current branch | expert-pool activation evidence                    | pattern selection is not execution         |

## Reusable Knowledge Inputs

- `knowledge:governance:contextual-knowledge-bias-control`, revision
  `contextual-knowledge-bias-control/v1`: Markdown materialization profiles,
  context/domain facet rules, and repository bias assurance selected.
- `knowledge:operation:progressive-knowledge-acquisition-modeling`, revision
  `progressive-knowledge-acquisition-modeling/v1`: all claims selected.
- `knowledge:governance:repository-policy`: storage, source, publication, and
  non-authority claims selected.
- `knowledge:ai:rag-knowledge-system-lifecycle`: retrieval, evaluation,
  security, refresh, deletion, and fallback claims selected.
- `knowledge:operation:knowledge-catalog-corpus-lifecycle`: canonical catalog
  versus disposable corpus boundary selected.
- `knowledge:operation:evidence-cross-validation`: source-family independence
  and conflict preservation selected.

Excluded by default: whole-store content, historical plans as current facts,
runtime-private material, generated artifacts as canonical sources, prompt
bodies, raw external responses, and provider-specific graph configuration.

## Selection And Transformation

1. Normalize the request into objective and competency questions.
2. Search `artifacts/knowledge/index.md`, `docs/reference/index.md`, and owner
   sources at D0/D1.
3. Select D2 claims by applicability, source, freshness, and context facets.
4. Produce an evidence-gap map across questions and required dimensions.
5. Select one gap through the non-compensatory rubric.
6. Route one specialist and collect D3 evidence within a bounded task.
7. Validate and classify accepted, rejected, conflicted, unavailable, or stale
   evidence.
8. Propose claim and model revision; reassess all affected questions.
9. Compose D4 for the named consumer only.
10. Optionally project explicit graph records and retain lexical/hybrid fallback.

Any summarization, normalization, classification, graph projection, community
generation, or context compression is lossy unless proven otherwise and must
retain input/output refs, method revision, assumptions, limitations, and digest.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `project knowledge architecture and deterministic contract validation roles`
- Method: `owner-boundary review, primary-source-backed reusable knowledge selection, contract examples/tests, loop composition checks, and limitation review`
- Residual uncertainty: `no representative live query corpus, external research adapter, GraphRAG runtime, cost/latency result, or independent promotion decision exists`

## Evaluation And Feedback

Before a runtime pilot, define representative questions for exact lookup,
entity-local, bounded multi-hop, corpus-global, exploratory, conflict,
freshness, supersession, cultural/viewpoint applicability, and injection. Compare
catalog/lexical and hybrid baselines against graph candidates using retrieval,
grounding, answer utility, citation, unsupported-edge, orphan-node,
entity-resolution, community-loss, stale-hit, deletion propagation, latency,
token, and cost observations.

Mandatory privacy, authority, provenance, freshness, and unsupported-edge
failures are non-compensatory. Feedback proposes a knowledge/model/graph change
set; it does not mutate canonical pages or activate a provider.

## Execution-context Boundary

A named planner, researcher, curator, or validator may derive
`execution-context/v1` only from the exact accepted Knowledge Projection. The
consumer context may select, order, and compress non-protected claims within its
budget; it must preserve constraints, material conflicts, unknowns, limitations,
and omissions.

Runtime questions, external result bytes, adapter receipts, tool handles,
private instructions, and mutable task status stay in the approved private or
generated execution boundary. They must never be persisted in this page.

## Relationships

- [Project contextual knowledge Markdown operation](../systems/project-contextual-knowledge-markdown-operation.md)
- [Contextual knowledge representation and repository bias control](../../../artifacts/knowledge/governance/contextual-knowledge-and-repository-bias-control.md)
- [Progressive Knowledge Acquisition And Contextual Modeling](../../../artifacts/knowledge/operations/progressive-knowledge-acquisition-and-modeling.md)
- [Progressive Knowledge Acquisition Contract](../../../artifacts/loop-architecture/package/progressive-knowledge-acquisition-contract/README.md)
- [Knowledge Graph Projection Contract](../../../artifacts/loop-architecture/package/knowledge-graph-projection-contract/README.md)
- [Progressive Knowledge Research Loop](../../../artifacts/agent-loop/operation/progressive-knowledge-research/progressive-knowledge-research-governance-structure.md)
- [External tool context operation](external-tool-context-operation.md)
- [Project knowledge context operation](../systems/project-knowledge-context-operation.md)
- [Implementation roadmap](../../plan/knowledge/progressive-knowledge-acquisition/00-roadmap.md)

## Retrieval Cues

`progressive research`, `competency question`, `knowledge demand`, `knowledge
gap`, `external evidence`, `expert pool`, `taxonomy revision`, `context facet`,
`disclosure depth`, `abstraction level`, `GraphRAG`, `knowledge graph`, `living
knowledge`, `research rubric`, `artifacts/knowledge`, `docs/reference`.

## Unknowns And Conflicts

The project has not selected runtime budgets, query thresholds, source-watch
cadence, graph storage, GraphRAG version, embedding, community configuration,
or model-extraction prompts. There is no evidence yet that graph retrieval
outperforms current catalog/lexical paths on the project corpus. Cultural,
linguistic, stakeholder, and situational facets require purpose-specific source
schemes and qualified review before material use.

## Invalidation And Refresh

Refresh when any selected knowledge page, source index, owner policy, research
contract, graph contract, loop manifest, rubric, agent profile, external-tool
operation, GraphRAG documentation, or representative evaluation changes.
Changed requirement, competency question, source digest, model revision, or
consumer invalidates the affected Projection and context.

## Non-Authority Boundary

This page does not authorize research, web access, MCP or CLI use, agent
dispatch, knowledge publication, graph generation, GraphRAG adoption, work
execution, acceptance, integration, or promotion.

## Change History

- 2026-08-23: Published the Collab-specific progressive research, expert-pool,
  external evidence, contextual classification, rubric, and graph-readiness
  operating projection.
