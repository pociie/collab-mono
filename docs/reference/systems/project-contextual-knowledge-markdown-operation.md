# Project Contextual Knowledge Markdown Operation

## Knowledge Identity

- Knowledge ID: `knowledge:system:project-contextual-knowledge-markdown-operation`
- Knowledge type: `system`
- Status: `current`
- Scope: `Collab Markdown publication profile for contextual reusable knowledge, project-purpose Projections, consumer-context boundaries, derived graph readiness, and repository bias assurance`
- Owners: `project knowledge architecture and publication owners`
- Tags: `knowledge, Markdown, context-facet, projection, execution-context, knowledge-graph, bias, coverage, GraphRAG`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on knowledge template, projection contract, graph contract, bias policy, or repository fitness change`
- Content revision: `project-contextual-knowledge-markdown-operation/v1`
- Projection profile ref: `projection-profile:project-contextual-knowledge-markdown/v1`

## Summary

This page applies the reusable contextual-knowledge and repository-bias model
to Collab's two Markdown knowledge stores. `artifacts/knowledge/**` authors
portable semantic anchors and materialization profiles;
`docs/reference/**` selects them for a project purpose and records exact source
revisions, project facets, transformation, evaluation, and runtime boundaries.

## Scope And Applicability

Use this profile for new or materially revised pages whose correct use depends
on domain, time, environment, culture or language, jurisdiction, stakeholder
viewpoint, a typed concept model, or a future graph Projection. Simple pages
may leave individual tables empty only with a reason; they still preserve
unknowns, provenance, and non-authority.

This profile does not migrate every legacy page automatically and does not
embed exact runtime records in Markdown.

## Composition Purpose

- Objective: `make the three knowledge materialization layers and contextual/bias controls visible in Markdown without turning the pages into runtime payloads or graph authority`
- Intended consumers and use: `knowledge authors, project composers, context assemblers, graph-projection producers, retrieval evaluators, and publication validators`
- Target refs and revisions: `artifacts/knowledge and docs/reference templates; knowledge-context, progressive-acquisition, and graph-projection v1 contracts`
- Risk class and failure concerns: `high for cultural, linguistic, legal, safety, security, or decision-critical use; failures include hidden applicability, essentialism, omitted counterevidence, lossy transformation, unsupported graph edges, and ranking feedback bias`
- Context budget: `D0/D1 catalog discovery; D2 selected claims and facets; D3 selected source detail; D4 only for one named task and consumer`
- Work kind and phase: `knowledge authoring/publication; runtime materialization and graph promotion remain separately admitted`
- Required consumer capabilities: `stable-ID resolution, claim/source review, context-facet interpretation, bias-ledger review, projection validation, and safe lexical fallback`

## Projection Binding

- Record kind: `knowledge-projection/v1`
- Projection identity and revision policy: `projection:project-contextual-knowledge-markdown/<purpose>/<revision>; rebuild on source digest, facet, model, bias, objective, or consumer-policy change`
- Authority policy and governing scope: `knowledge repository policy, reference wiki policy, knowledge context contract, and authorityEffect none`
- Source snapshots: `exact artifacts/knowledge pages, project owner documents, selected reference inputs, and contract revisions/digests`
- Phase view: `purpose -> reusable claims -> project facets -> typed relations -> bias controls -> materialization profiles -> evaluation -> recommendation`
- Integrity evidence: `this page is a maintained profile; each instantiated machine Projection carries its own digest`

## Context And Domain Facets

| Facet ID                         | Dimension             | Scheme and value refs                                   | Project scope and combination rule                                           | Valid interval or observed at | Evidence refs                                              | Limitations                                          |
| -------------------------------- | --------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| `facet:collab:domain`            | domain                | `scheme:collab-knowledge-domain/v1`; selected IDs       | use all and only domains required by the competency questions                | selected model revision       | `source:project:contextual-bias`, `source:project:pka`     | the current scheme is not a closed project ontology  |
| `facet:collab:temporal`          | temporal              | `scheme:temporal-applicability/v1`; source intervals    | distinguish observed, valid, reviewed, and synchronized time                 | exact source observation      | `source:project:contextual-bias`                           | Git recency is not semantic freshness                |
| `facet:collab:technical`         | technical-environment | `scheme:collab-technical-environment/v1`; revision refs | combine owner-document constraints with current runtime observations         | runtime observation expiry    | `source:project:contextual-bias`, `source:project:context` | tracked pages cannot prove live provider state       |
| `facet:collab:cultural-language` | cultural-linguistic   | `scheme:cultural-linguistic-context/v1`; sourced values | include only when the use requires it; retain original and translated limits | source/review revision        | `source:project:contextual-bias`                           | no demographic inference or representativeness claim |
| `facet:collab:stakeholder`       | stakeholder-viewpoint | `scheme:stakeholder-viewpoint/v1`; affected/use roles   | preserve differing owner, operator, reviewer, and affected views             | engagement/evidence revision  | `source:project:contextual-bias`                           | unavailable participation remains a named gap        |

## Semantic Model And Typed Relationships

| Concept ID                       | Concept type | Abstraction level | Scheme ref                      | Project role and scope                          | Claim refs                             |
| -------------------------------- | ------------ | ----------------- | ------------------------------- | ----------------------------------------------- | -------------------------------------- |
| `concept:collab:reusable-store`  | artifact     | A1                | `scheme:knowledge-store/v1`     | canonical portable claim store                  | `claim:collab-markdown:store-boundary` |
| `concept:collab:reference-store` | artifact     | A1                | `scheme:knowledge-store/v1`     | maintained project-purpose composition store    | `claim:collab-markdown:store-boundary` |
| `concept:collab:materialization` | pattern      | A3                | `scheme:projection/v1`          | task, consumer, and graph Projection separation | `claim:collab-markdown:three-profiles` |
| `concept:collab:bias-assurance`  | capability   | A4                | `scheme:knowledge-assurance/v1` | stage-specific coverage and bias review         | `claim:collab-markdown:bias-operation` |

| Relation ID                          | Source ref                       | Relation type | Target ref                       | Origin            | Claim/evidence refs                    | Context facet refs      |
| ------------------------------------ | -------------------------------- | ------------- | -------------------------------- | ----------------- | -------------------------------------- | ----------------------- |
| `relation:collab:reference-projects` | `concept:collab:reference-store` | implements    | `concept:collab:materialization` | explicit_authored | `claim:collab-markdown:three-profiles` | project-selected facets |
| `relation:collab:reusable-supports`  | `concept:collab:reusable-store`  | supports      | `concept:collab:reference-store` | explicit_authored | `claim:collab-markdown:store-boundary` | domain facets           |
| `relation:collab:assurance-supports` | `concept:collab:bias-assurance`  | supports      | `concept:collab:materialization` | explicit_authored | `claim:collab-markdown:bias-operation` | all applicable facets   |

## Projection Materialization Profiles

| Profile ID                        | Record kind                     | Project purpose and consumer                                                | Bound inputs and exclusions                                              | Maximum disclosure | Materialization and persistence boundary                      | Refresh, deletion, and fallback                                            | Authority effect |
| --------------------------------- | ------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------- |
| `profile:collab:task-projection`  | `knowledge-projection/v1`       | one task-purpose composition for planners, implementers, or validators      | exact reusable/project claims, owner sources, facets, conflicts, digests | D4                 | machine record outside Markdown; reusable profile may persist | rebuild on purpose/source/model/facet/bias change                          | `none`           |
| `profile:collab:consumer-context` | `execution-context/v1`          | one named consumer with ordered, budgeted, and omission-aware delivery      | one immutable Projection digest and complete claim inventory             | D4                 | runtime-private or sanitized generated evidence               | invalidate on consumer/projection/budget/safety change                     | `none`           |
| `profile:collab:graph-projection` | `knowledge-graph-projection/v1` | deterministic retrieval candidate and GraphRAG-compatible shadow evaluation | stable IDs, explicit relations, claims, sources, facets, exact digests   | D3                 | disposable graph; inferred views remain separately derived    | tombstone and affected-closure rebuild; catalog/lexical or hybrid fallback | `none`           |

## Bias And Coverage Assurance

| Bias ID                           | Bias class                | Stage          | Risk mechanism                                                         | Detection evidence                                                    | Mitigation and counterevidence                                         | Residual limitation                              | Review owner                |
| --------------------------------- | ------------------------- | -------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------ | --------------------------- |
| `bias:collab:manual-index`        | statistical-computational | collection     | manually indexed pages or tags omit relevant knowledge                 | page/index closure plus unmatched query and excluded-candidate review | generate/compare D0 catalog; retain no-match and inaccessible outcomes | semantic relevance still needs review            | catalog reviewer            |
| `bias:collab:project-framing`     | human                     | demand         | current project terminology suppresses external or dissenting models   | alternative scheme, counter-query, changed-question record            | retain reusable and project schemes separately; record rejected models | reviewers may share the same project assumptions | contradiction reviewer      |
| `bias:collab:legacy-exposure`     | systemic                  | retrieval      | legacy/current pages with richer links receive more retrieval exposure | exposure by lifecycle/category and zero-hit query tests               | evaluate low-ranked, draft, stale, and missing-projection populations  | current query corpus is not representative       | retrieval evaluation owner  |
| `bias:collab:graph-amplification` | statistical-computational | transformation | inferred edges or communities amplify frequent concepts                | unsupported-edge, orphan-node, community-loss, source-family checks   | explicit authored precedence; inferred isolation; lexical fallback     | graph runtime has not been evaluated             | graph projection validator  |
| `bias:collab:cultural-scope`      | systemic                  | publication    | a cultural or linguistic observation is generalized project-wide       | scope/facet/source review and qualified dissent                       | source-scoped facets, unknown values, essentialism prohibition         | affected reviewers may be unavailable            | knowledge publication owner |

Mandatory provenance, privacy, counterevidence, cultural
non-essentialism, source/claim closure, and unsupported-edge controls run
before comparative retrieval quality. Failure yields revision or quarantine,
not a lower weighted score.

## Knowledge Claims

| Claim ID                               | Origin  | Epistemic kind | Project roles         | Source authority | Normativity | Lifecycle/freshness | Overrideability | Statement                                                                                                                                                                                                                      | Confidence | Source/input refs                                                                  |
| -------------------------------------- | ------- | -------------- | --------------------- | ---------------- | ----------- | ------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------- |
| `claim:collab-markdown:store-boundary` | source  | fact           | constraint, interface | owner-document   | normative   | current             | prohibited      | `artifacts/knowledge` owns portable claims and profiles; `docs/reference` owns maintained project-purpose composition, while exact runtime and graph records retain separate identities.                                       | high       | `source:project:knowledge-policy`, `source:project:reference-policy`               |
| `claim:collab-markdown:three-profiles` | derived | procedure      | interface, procedure  | owner-document   | normative   | current             | owner-only      | Both Markdown templates can describe knowledge, execution-context, and graph materialization profiles without embedding the exact consumer record or generated graph.                                                          | high       | `source:project:contextual-bias`, `source:project:context`, `source:project:graph` |
| `claim:collab-markdown:faceted-scope`  | derived | procedure      | applicability, risk   | owner-document   | normative   | current             | owner-only      | Domain, time, situation, environment, organization, culture/language, jurisdiction, stakeholder, and historical context are independently sourced facets whose selected combination is purpose-bound.                          | high       | `source:project:contextual-bias`, `source:project:pka`                             |
| `claim:collab-markdown:bias-operation` | derived | procedure      | evidence, risk, rule  | owner-document   | normative   | current             | owner-only      | Repository bias assurance records stage-specific risks, selection/exclusion, counterevidence, transformation loss, retrieval exposure, reviewer correlation, mitigation, and residual limitation without asserting neutrality. | high       | `source:project:contextual-bias`, `source:project:repository-policy`               |

## Sources And Provenance

| Source ID                          | Role               | Revision                                        | Supports                                                  | Limitations                                             |
| ---------------------------------- | ------------------ | ----------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------- |
| `source:project:contextual-bias`   | reusable knowledge | `contextual-knowledge-bias-control/v1`          | all contextual, materialization, and bias-control claims  | accepted with limitations; no live retrieval evaluation |
| `source:project:pka`               | reusable knowledge | `progressive-knowledge-acquisition-modeling/v1` | competency questions, facets, gap and revision operation  | no runtime research adapter                             |
| `source:project:context`           | owner contract     | current branch                                  | task Projection and consumer Execution Context boundaries | machine records are supplied separately                 |
| `source:project:graph`             | candidate contract | `knowledge-graph-projection/v1`                 | deterministic graph lineage, sync, fallback               | no GraphRAG runtime or project graph generator          |
| `source:project:knowledge-policy`  | owner document     | current branch                                  | reusable-store publication and non-authority boundary     | does not operate project composition                    |
| `source:project:reference-policy`  | owner document     | current branch                                  | maintained project-purpose Projection boundary            | legacy migration remains incomplete                     |
| `source:project:repository-policy` | owner document     | current branch                                  | source, conflict, privacy, and publication controls       | does not prove coverage or managed bias                 |

## Reusable Knowledge Inputs

- `knowledge:governance:contextual-knowledge-bias-control`, revision
  `contextual-knowledge-bias-control/v1`: all claims and operating controls.
- `knowledge:operation:progressive-knowledge-acquisition-modeling`, revision
  `progressive-knowledge-acquisition-modeling/v1`: contextual facet, staged
  research, gap, rubric, and graph-readiness claims.
- `knowledge:operation:knowledge-projection-contextualization`: Projection and
  consumer delivery separation.
- `knowledge:governance:repository-policy`: publication and non-authority
  controls.

Excluded: runtime-private contexts, raw external responses, whole-document
copies, inferred demographic data, provider graph configuration, embeddings,
and generated graph/community outputs as canonical sources.

## Selection And Transformation

1. Discover D0/D1 descriptors from both indexes and owner sources.
2. Select claims and project facets against competency questions.
3. Record alternative schemes, excluded candidates, missing viewpoints, and
   bias risks before summarization.
4. Author explicit concepts and typed relations only where supported.
5. Validate the maintained Markdown view.
6. Materialize exact machine records separately with source/output digests.
7. Evaluate transformations and retrieval exposure before promotion.

Any translation, summary, extraction, chunking, graph construction, community
generation, embedding, or compression is lossy unless demonstrated otherwise.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `project knowledge architecture and deterministic documentation validation roles`
- Method: `store-boundary comparison, reusable-knowledge composition, template profile review, context/bias counterexample review, link/index validation, and contract regression checks`
- Residual uncertainty: `legacy pages do not yet carry these sections; no Markdown profile extractor, representative retrieval corpus, affected-stakeholder receipt, or GraphRAG shadow result exists`

## Evaluation And Feedback

Evaluate authoring completeness separately from retrieval quality and bias
assurance. Include exact-ID, domain, temporal, environment, cultural/linguistic,
stakeholder, conflict, stale, historical, zero-hit, low-ranked, graph-edge, and
injection cases. Report exclusions and unavailable evidence rather than
silently treating them as absent.

Feedback produces a reviewed change set against an exact source digest. It
does not allow rankings, usage frequency, model summaries, or graph communities
to rewrite canonical claims.

## Execution-context Boundary

A named consumer may receive an `execution-context/v1` only from one exact
`knowledge-projection/v1`. The tracked page describes maximum disclosure,
eligible claims, protected constraints, required conflicts, and omission
treatment; the exact delivery record, excerpt order, token/byte budget,
compression, runtime handle, and consumer observation stay in the approved
private or generated boundary.

## Relationships

- [Contextual knowledge representation and repository bias control](../../../artifacts/knowledge/governance/contextual-knowledge-and-repository-bias-control.md)
- [Progressive knowledge research and graph readiness](../operations/progressive-knowledge-research-and-graph-readiness.md)
- [Project knowledge context operation](project-knowledge-context-operation.md)
- [Knowledge Context Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)
- [Knowledge Graph Projection Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-graph-projection/contract.md)

## Retrieval Cues

`Markdown knowledge profile`, `context facets`, `domain`, `time`,
`environment`, `culture`, `language`, `stakeholder`, `knowledge projection`,
`execution context`, `knowledge graph projection`, `repository bias`,
`coverage`, `selection`, `counterevidence`, `GraphRAG`, `derived graph`.

## Unknowns And Conflicts

Legacy pages lack the new profile sections, and the current indexes do not
provide all D0 owner/freshness metadata. Requiring every facet on every page
would create empty formalism; authors should include required dimensions and
state why a non-applicable dimension is omitted. More sources do not
automatically reduce bias when they repeat one institution, language, model,
or framing.

## Invalidation And Refresh

Refresh when either Markdown template, the knowledge/reference policy, context
or graph contract, facet scheme, bias rubric, source digest, retrieval corpus,
evaluation result, or material affected-stakeholder evidence changes.

## Non-Authority Boundary

This profile does not accept source truth, approve a context or taxonomy,
infer culture or identity, authorize data collection, publish a change,
materialize an Execution Context, generate or activate a graph, select an MCP
or provider, dispatch an agent, or grant an external effect.

## Change History

- 2026-08-24: Published the project Markdown materialization, context-facet,
  and bias-assurance profile.
