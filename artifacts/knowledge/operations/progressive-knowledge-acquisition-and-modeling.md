# Progressive Knowledge Acquisition And Contextual Modeling

## Knowledge Identity

- Knowledge ID: `knowledge:operation:progressive-knowledge-acquisition-modeling`
- Knowledge type: `system`
- Status: `current`
- Scope: `requirement-driven progressive research, evolving knowledge models, gap planning, contextual facets, and graph-ready knowledge operation`
- Owners: `knowledge architecture, evidence curation, research planning, and publication owners`
- Tags: `knowledge-acquisition, research-loop, competency-question, taxonomy, facet, gap, rubric, expert-pool, context, GraphRAG`
- Last reviewed: `2026-08-23`
- Review cadence: `180 days or on knowledge, ontology, retrieval, graph-projection, rubric, or research-loop contract change`
- Content revision: `progressive-knowledge-acquisition-modeling/v1`
- Reuse role: `portable domain model, research-control procedure, contextual classification guidance, and graph-readiness claims`

## Summary

Progressive knowledge acquisition begins with a requirement and an explicit set
of questions the resulting knowledge must answer. It explores broadly enough to
form a provisional model, maps current coverage and gaps, selects the next
bounded research task, evaluates evidence, and revises the questions or model
until a rubric-backed stop condition is reached.

The operating model keeps several dimensions independent. Disclosure depth says
how much material is exposed to a consumer. Abstraction level says whether a
concept is an instance, implementation, mechanism, pattern, capability,
principle, or meta-model. Source authority, evidence strength, freshness,
applicability, lifecycle, and temporal or social context remain separate. A
high-level synthesis is not thereby more authoritative than a source claim.

## Scope And Applicability

Use this page when a request cannot be answered by one known owner document or
one bounded lookup, when the question or classification may evolve during
research, when knowledge gaps must generate follow-up work, or when reusable
knowledge must later support graph retrieval.

It does not prescribe one universal taxonomy, research-priority formula,
ontology language, graph database, embedding model, GraphRAG implementation,
agent count, or acceptance threshold. The A0-A6 abstraction scale below is a
local engineering convention informed by DDD and knowledge-organization
practice; it is not a standard defined by DDD.

## Knowledge Claims

| Claim ID                              | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                                                                                                         | Confidence | Source refs                                                                         |
| ------------------------------------- | -------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| `claim:pka:demand-first`              | inference      | rule, procedure       | Research should begin with the decision and competency questions the knowledge must support, then collect evidence required by those questions rather than indiscriminately accumulating documents.                                                               | high       | `source:gqm:basili`, `source:ontology:competency-questions`                         |
| `claim:pka:exploration-formulation`   | fact           | procedure             | Complex information seeking distinguishes broad exploration from focus formulation and focused collection; uncertainty and conflicting information during exploration are expected inputs to model revision.                                                      | high       | `source:kuhlthau:isp`                                                               |
| `claim:pka:evolving-query`            | fact           | rule, interface       | In berrypicking search, encountered information can change the information need and search strategy, so query revision and knowledge-model revision must be retained separately.                                                                                  | high       | `source:bates:berrypicking`                                                         |
| `claim:pka:evolving-classification`   | fact           | procedure             | Systematic mapping can build and update a classification scheme by extracting and clustering concepts from candidate material rather than freezing every category before search.                                                                                  | high       | `source:petersen:mapping`                                                           |
| `claim:pka:foraging-sensemaking`      | inference      | procedure, interface  | A research harness should keep candidate collection, evidence extraction, schema construction, hypothesis or claim testing, and return-to-search transitions observable as distinct activities.                                                                   | medium     | `source:pirolli-card:sensemaking`, `source:bates:berrypicking`                      |
| `claim:pka:gap-first-class`           | inference      | interface, evidence   | A gap needs its own identity, question, coverage/evidence/freshness state, decision relevance, required evidence, dependencies, and next action so it can generate a bounded research task without being confused with absent documents.                          | high       | `source:campbell:egm`, `source:voi:ispor`, `source:ontology:competency-questions`   |
| `claim:pka:priority-noncompensatory`  | inference      | rule, risk            | Research priority should apply mandatory evidence and safety gates before ordinal comparison of decision impact, uncertainty, dependency importance, freshness risk, and research cost; a favorable aggregate must not conceal a critical gap.                    | high       | `source:voi:ispor`, `source:local:rubric-contract`                                  |
| `claim:pka:orthogonal-levels`         | inference      | interface, rule       | Disclosure depth, concept abstraction, authority, evidence strength, freshness, applicability, and context are orthogonal dimensions; folder depth, detail, rank, or maturity cannot substitute for any other dimension.                                          | high       | `source:ddd:reference`, `source:skos:reference`, `source:owl:primer`                |
| `claim:pka:typed-graph`               | fact           | interface, constraint | Knowledge organization distinguishes hierarchical and associative relations, while ontology models can add typed object properties; therefore kind, composition, realization, dependency, association, and provenance must not share one untyped parent relation. | high       | `source:skos:reference`, `source:owl:primer`, `source:prov-o:w3c`                   |
| `claim:pka:context-facets`            | inference      | interface, risk       | Time, situation, organization, culture or language, jurisdiction, stakeholder viewpoint, technical environment, and historical background should be source-scoped context facets rather than inferred universal properties or taxonomy children.                  | high       | `source:owl-time:w3c`, `source:nist:ai-rmf`, `source:prov-o:w3c`                    |
| `claim:pka:local-first-external-gap`  | inference      | procedure, constraint | Search the canonical local catalog and owner sources first; use external research only when a required need remains partial, missing, stale, conflicted, or explicitly requires primary external evidence.                                                        | high       | `source:local:knowledge-policy`, `source:active-retrieval:flare`, `source:ircot`    |
| `claim:pka:adaptive-retrieval`        | fact           | procedure, risk       | Iterative retrieval research shows that later retrieval needs can depend on earlier reasoning or generation, but model decisions remain candidates that require bounded budgets, source checks, and independent evidence validation.                              | high       | `source:ircot`, `source:active-retrieval:flare`                                     |
| `claim:pka:living-mode`               | fact           | procedure, risk       | Continually changing, high-priority questions with likely decision-relevant new evidence can use a living mode only when surveillance frequency, update triggers, methods, and downstream change communication are explicit.                                      | high       | `source:cochrane:living`                                                            |
| `claim:pka:graph-derived`             | fact           | interface, constraint | GraphRAG derives TextUnits, entities, relationships, optional claims, communities, summaries, and embeddings from source documents; these generated structures require source lineage and remain a retrieval projection rather than canonical knowledge.          | high       | `source:graphrag:dataflow`, `source:graphrag:query`, `source:prov-o:w3c`            |
| `claim:pka:deterministic-graph-first` | inference      | decision, risk        | For this repository, explicit authored claims and typed relations should be projected deterministically before optional LLM graph extraction; provider-specific communities and summaries can then be evaluated as disposable derived views.                      | high       | `source:graphrag:byog`, `source:graphrag:dataflow`, `source:local:knowledge-policy` |

## Sources And Provenance

| Source ID                              | Authority        | Locator                                                                                                                                                                                                                                                                                                     | Revision or observation                                      | Supports                                                                       | Limitations                                                                                          |
| -------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `source:gqm:basili`                    | primary-external | [Software Modeling and Measurement: The Goal/Question/Metric Paradigm](https://drum.lib.umd.edu/items/8119803a-362b-42ec-b6ce-2311713e7236)                                                                                                                                                                 | University of Maryland CS-TR-2956, 1992; observed 2026-08-23 | `claim:pka:demand-first`                                                       | Measurement method; the research-domain mapping is a local adaptation.                               |
| `source:ontology:competency-questions` | primary-external | [The Design and Evaluation of Ontologies for Enterprise Engineering](https://eil.utoronto.ca/wp-content/uploads/enterprise-modelling/papers/gruninger-onto-ecai94.pdf)                                                                                                                                      | Grüninger and Fox, 1994; observed 2026-08-23                 | `claim:pka:demand-first`, `claim:pka:gap-first-class`                          | First-order enterprise ontology setting, not a research runtime contract.                            |
| `source:kuhlthau:isp`                  | primary-external | [Information Search Process summary](https://www.ala.org/aasl/sites/ala.org.aasl/files/content/aaslpubsandjournals/slr/edchoice/SLMQ_InformationSearchProcess_InfoPower.pdf)                                                                                                                                | author model summary; observed 2026-08-23                    | `claim:pka:exploration-formulation`                                            | Human search behavior model; agent state transitions are a local engineering interpretation.         |
| `source:bates:berrypicking`            | primary-external | [The Design of Browsing and Berrypicking Techniques](https://pages.gseis.ucla.edu/faculty/bates/berrypicking.html)                                                                                                                                                                                          | Bates, 1989; observed 2026-08-23                             | `claim:pka:evolving-query`, `claim:pka:foraging-sensemaking`                   | Predates modern retrieval systems; used for evolving information needs.                              |
| `source:pirolli-card:sensemaking`      | primary-external | [The Sensemaking Process and Leverage Points for Analyst Technology](https://www.eecs.berkeley.edu/Pubs/TechRpts/2005/EECS-2005-23.pdf)                                                                                                                                                                     | Pirolli and Card, 2005; observed 2026-08-23                  | `claim:pka:foraging-sensemaking`                                               | Cognitive task-analysis model; local record names do not claim exact implementation equivalence.     |
| `source:petersen:mapping`              | primary-external | [Systematic Mapping Studies in Software Engineering](https://www.cse.chalmers.se/~feldt/publications/petersen_ease08_sysmap_studies_in_se.pdf)                                                                                                                                                              | EASE 2008; observed 2026-08-23                               | `claim:pka:evolving-classification`                                            | Literature mapping method; not a semantic truth or taxonomy standard.                                |
| `source:campbell:egm`                  | primary-external | [Guidance for producing a Campbell evidence and gap map](https://doi.org/10.1002/cl2.1125)                                                                                                                                                                                                                  | Campbell Systematic Reviews 2020; observed 2026-08-23        | `claim:pka:gap-first-class`                                                    | Evidence-synthesis setting; matrix axes and filters require project adaptation.                      |
| `source:voi:ispor`                     | primary-external | [Value of Information Analysis for Research Decisions](https://www.ispor.org/publications/journals/value-in-health/abstract/Volume-23--Issue-2/Value-of-Information-Analysis-for-Research-Decisions-An-Introduction-Report-1-of-the-ISPOR-Value-of-Information-Analysis-Emerging-Good-Practices-Task-Force) | ISPOR Task Force, 2020; observed 2026-08-23                  | `claim:pka:gap-first-class`, `claim:pka:priority-noncompensatory`              | Quantitative healthcare VOI; this page adopts only the decision-under-uncertainty principle.         |
| `source:ddd:reference`                 | primary-external | [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)                                                                                                                                                                                       | Eric Evans, March 2015; observed 2026-08-23                  | `claim:pka:orthogonal-levels`                                                  | Does not define the local A0-A6 abstraction scale.                                                   |
| `source:skos:reference`                | primary-external | [SKOS Reference](https://www.w3.org/TR/skos-reference/)                                                                                                                                                                                                                                                     | W3C Recommendation, 2009; observed 2026-08-23                | `claim:pka:orthogonal-levels`, `claim:pka:typed-graph`                         | Semi-formal knowledge organization; not all domain semantics or constraints.                         |
| `source:owl:primer`                    | primary-external | [OWL 2 Primer](https://www.w3.org/TR/owl2-primer/)                                                                                                                                                                                                                                                          | W3C Recommendation, 2012; observed 2026-08-23                | `claim:pka:orthogonal-levels`, `claim:pka:typed-graph`                         | Ontology language guidance; this repository does not adopt OWL as a storage requirement.             |
| `source:owl-time:w3c`                  | primary-external | [Time Ontology in OWL](https://www.w3.org/TR/owl-time/)                                                                                                                                                                                                                                                     | W3C/OGC specification; observed 2026-08-23                   | `claim:pka:context-facets`                                                     | Temporal vocabulary only; does not define social or organizational context.                          |
| `source:prov-o:w3c`                    | primary-external | [PROV-O](https://www.w3.org/TR/prov-o/)                                                                                                                                                                                                                                                                     | W3C Recommendation, 2013; observed 2026-08-23                | `claim:pka:typed-graph`, `claim:pka:context-facets`, `claim:pka:graph-derived` | Represents provenance, not truth, relevance, or authorization.                                       |
| `source:nist:ai-rmf`                   | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                                                                                                                                                                                                                    | NIST AI 100-1, 2023; observed 2026-08-23                     | `claim:pka:context-facets`                                                     | Voluntary risk framework; cultural and contextual treatment remains source- and use-specific.        |
| `source:ircot`                         | primary-external | [Interleaving Retrieval with Chain-of-Thought Reasoning](https://aclanthology.org/2023.acl-long.557/)                                                                                                                                                                                                       | ACL 2023; observed 2026-08-23                                | `claim:pka:local-first-external-gap`, `claim:pka:adaptive-retrieval`           | Multi-step QA research; does not provide authority, source lifecycle, or publication governance.     |
| `source:active-retrieval:flare`        | primary-external | [Active Retrieval Augmented Generation](https://aclanthology.org/2023.emnlp-main.495/)                                                                                                                                                                                                                      | EMNLP 2023; observed 2026-08-23                              | `claim:pka:local-first-external-gap`, `claim:pka:adaptive-retrieval`           | Selected long-form tasks and models; runtime benefit is not universal.                               |
| `source:cochrane:living`               | primary-external | [Cochrane Handbook Chapter 22](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-22)                                                                                                                                                                                          | current handbook observed 2026-08-23                         | `claim:pka:living-mode`                                                        | Health evidence synthesis; living-operation criteria are adapted, not copied as a software standard. |
| `source:graphrag:dataflow`             | primary-external | [GraphRAG indexing dataflow](https://microsoft.github.io/graphrag/index/default_dataflow/)                                                                                                                                                                                                                  | Microsoft GraphRAG documentation observed 2026-08-23         | `claim:pka:graph-derived`, `claim:pka:deterministic-graph-first`               | Version-sensitive product documentation; generated extraction can be noisy.                          |
| `source:graphrag:query`                | primary-external | [GraphRAG query overview](https://microsoft.github.io/graphrag/query/overview/)                                                                                                                                                                                                                             | Microsoft GraphRAG documentation observed 2026-08-23         | `claim:pka:graph-derived`                                                      | Query modes have workload, model, latency, and cost dependencies.                                    |
| `source:graphrag:byog`                 | primary-external | [GraphRAG Bring Your Own Graph](https://microsoft.github.io/graphrag/index/byog/)                                                                                                                                                                                                                           | Microsoft GraphRAG documentation observed 2026-08-23         | `claim:pka:deterministic-graph-first`                                          | Compatibility guidance, not a commitment to adopt the product.                                       |
| `source:local:knowledge-policy`        | owner-document   | [Knowledge repository policy](../governance/knowledge-repository-policy.md)                                                                                                                                                                                                                                 | current branch revision                                      | `claim:pka:local-first-external-gap`, `claim:pka:deterministic-graph-first`    | Owns tracked publication boundaries, not external research truth.                                    |
| `source:local:rubric-contract`         | owner-document   | [Engineering decision rubric contract](../../loop-architecture/package/engineering-decision-rubric-contract/README.md)                                                                                                                                                                                      | current branch revision                                      | `claim:pka:priority-noncompensatory`                                           | Report-only decision support; does not select research or acceptance.                                |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge architecture and primary-source applicability review roles`
- Method: `original or official source comparison, local owner-contract reconciliation, counter-interpretation review, and deterministic contract fixtures`
- Residual uncertainty: `the representative query population, stakeholder context schemes, external-search adapters, GraphRAG version, cost envelope, and promotion thresholds remain unselected`

## Requirement-driven Domain Model

```text
Requirement
  -> ResearchGoal
  -> CompetencyQuestion
  -> KnowledgeDemand
  -> provisional KnowledgeModel
  -> KnowledgeNode and KnowledgeGap
  -> ResearchTask
  -> Evidence
  -> Claim
  -> KnowledgeModelRevision
  -> DecisionProjection or next Gap
```

| Object                   | Owns                                                                   | Must not own                                  |
| ------------------------ | ---------------------------------------------------------------------- | --------------------------------------------- |
| `ResearchGoal`           | consumer, decision, success criteria, risk, non-scope                  | solution acceptance or work authority         |
| `CompetencyQuestion`     | answerable knowledge obligation and required evidence                  | an assumed answer                             |
| `KnowledgeDemand`        | required concepts, relations, facets, depth, freshness, source classes | retrieved content                             |
| `KnowledgeNode`          | one concept or addressable investigation unit                          | a whole document by default                   |
| `KnowledgeGap`           | missing/partial/conflicted/stale obligation and next-action basis      | an inferred failure from document count alone |
| `ResearchTask`           | query scope, inclusion/exclusion, source route, depth, budget, stop    | canonical knowledge truth or publication      |
| `Evidence`               | immutable source observation and claim support/challenge               | claim acceptance by itself                    |
| `Claim`                  | bounded statement, applicability, evidence and counterevidence         | source authority expansion                    |
| `KnowledgeModelRevision` | refinement, new facet, or model revision with evidence                 | silent taxonomy rewrite                       |

## Orthogonal Knowledge Dimensions

### Disclosure Depth

| Level | Meaning                                             | Typical use                    |
| ----- | --------------------------------------------------- | ------------------------------ |
| `D0`  | identity, tags, owner, freshness, route metadata    | discovery                      |
| `D1`  | summary, scope, key questions                       | candidate selection            |
| `D2`  | claims, sources, relations, conflicts, unknowns     | normal research and design     |
| `D3`  | source detail, method, counterevidence, limitations | high-risk or disputed research |
| `D4`  | task synthesis, decision packet, project projection | execution-context composition  |

### Concept Abstraction

| Level | Concept kind                          | Example                                    |
| ----- | ------------------------------------- | ------------------------------------------ |
| `A0`  | instance or configuration             | one workflow run configuration             |
| `A1`  | tool, component, or concrete artifact | a graph retrieval implementation           |
| `A2`  | mechanism or algorithm                | weighted aggregation or Leiden clustering  |
| `A3`  | pattern or method                     | expert pool or evidence-gap mapping        |
| `A4`  | function or capability                | collective decision or knowledge retrieval |
| `A5`  | principle or concern                  | authority separation or provenance         |
| `A6`  | meta-model or paradigm                | progressive knowledge acquisition model    |

This scale expresses abstraction, not `is_a` ancestry, evidence quality,
maturity, or disclosure. Cross-level links use `realizes`, `implements`,
`supports`, `uses`, or `depends_on`.

### Context Facets

| Facet                   | Minimum binding                                                    | Guardrail                                                             |
| ----------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| temporal                | instant/interval, valid-as-of or observed-at, temporal scheme      | do not turn observation time into universal validity                  |
| situational             | scenario, trigger, operating condition                             | distinguish example from applicability rule                           |
| organizational          | team, ownership, process or incentive context                      | current assignment is not durable ownership                           |
| cultural-linguistic     | language, terminology scheme, self-described practice or viewpoint | no population essentialism or unsupported generalization              |
| jurisdictional          | jurisdiction and governing revision                                | recheck time-sensitive law or policy                                  |
| stakeholder-viewpoint   | stakeholder/concern/viewpoint refs                                 | perspective does not become source authority                          |
| technical-environmental | platform, version, topology, data, workload                        | implementation result does not generalize without matching conditions |
| historical-background   | prior model, event, supersession, rationale                        | history does not become current instruction                           |

Every material facet records `schemeRef`, `valueRef`, source refs, scope note,
confidence, and optional valid interval. Unknown facet values remain unknown.

## Classification And Revision Rules

Use three complementary structures:

- taxonomy for `is_a` kinds at one abstraction level;
- facets for independent characteristics or ordinal dimensions;
- typed graph relations for composition, realization, dependency, association,
  provenance, applicability, contradiction, and supersession.

Classify model change as:

1. `concept_refinement`: split or specialize an existing concept;
2. `facet_discovery`: add a new independent classification dimension;
3. `model_revision`: replace an invalid concept boundary or relation.

Every revision names its prior model version, evidence, changed competency
questions, migration mapping, invalidation conditions, and unresolved impact.

## Progressive Research Stages

| Stage            | Objective                                     | Typical output                     | Promotion trigger                                                             |
| ---------------- | --------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------- |
| `R0_orient`      | learn request language and known owners       | initial concepts and source routes | material vocabulary is identified                                             |
| `R1_map`         | build provisional taxonomy, facets, relations | knowledge map v1                   | selected questions can be placed or exposed as gaps                           |
| `R2_decompose`   | evaluate CQ-by-node/facet coverage            | evidence-gap map                   | high-priority gaps are classified                                             |
| `R3_deep_dive`   | resolve one selected gap                      | evidence package and claims        | minimum primary/owner evidence is present                                     |
| `R4_triangulate` | challenge conflict and applicability          | corroboration or retained conflict | independent validation closes or blocks the gap                               |
| `R5_saturate`    | evaluate marginal information value           | stop/continue recommendation       | no mandatory gap remains and new evidence would not change the decision/model |

The stages are revisitable. A D3 source discovery can revise an A4 concept; a
model revision can return the work to R1 or R2 without discarding accepted
evidence.

## Knowledge And Gap States

Do not collapse all state into `known/unknown`.

- discovery: `unexplored`, `discovered`, `mapped`;
- coverage: `unexplored`, `partial`, `covered`, `blocked`;
- evidence: `unavailable`, `low_evidence`, `supported`, `corroborated`,
  `conflicted`;
- freshness: `current`, `review_due`, `stale`, `superseded`, `unknown`;
- scope: `direct`, `supporting`, `adjacent`, `out_of_scope`;
- lifecycle: `candidate`, `accepted`, `deprecated`, `archived`.

A gap is eligible for an external task when a required CQ is partial or missing,
freshness is insufficient, primary evidence is required but absent, or material
sources conflict. Access denial, unavailable sources, and no match remain
different outcomes.

## Research Rubric

### Mandatory

- exact requirement, consumer, decision, risk, success criteria, and non-scope;
- every required competency question has one coverage disposition;
- source identity, authority, revision/date, access/use, and claim linkage;
- conflict, unknown, counterevidence, applicability, and freshness treatment;
- privacy, instruction-as-data, authority-effect `none`, and publication owner;
- gap-to-task and evidence-to-claim provenance;
- explicit model revision rather than silent reclassification.

### Qualifying

- required abstraction levels and context facets are covered;
- material claims use an owner or primary source unless unavailability is
  retained as a limitation;
- selected specialist capability matches the research task;
- representative examples and counterexamples are present;
- independent validation is bound to the exact candidate.

### Comparative

- decision impact, uncertainty, dependency importance, freshness risk;
- directness, coverage gain, source independence, redundancy;
- research cost, latency, transformation loss, portability, maintenance.

These are ordinal comparisons among candidates that already pass mandatory and
qualifying criteria. Do not multiply, average, weight, or total them.

### Observational

- question and model revisions, stage transitions, local/external routes;
- selected/rejected source and specialist counts;
- gap age, reopen rate, stale hit, unsupported edge, orphan node;
- retrieval Recall/Precision/nDCG, citation coverage, groundedness;
- context tokens/bytes, latency, cost, deletion and supersession propagation.

Observations support improvement but never compensate for failed gates.

## Local-first And External Research Route

1. Resolve owner documents, `artifacts/knowledge/index.md`, relevant
   `docs/reference/**`, and known source catalogs at D0.
2. Select D1 descriptors that match the competency questions and context
   facets.
3. Read D2 claims and relationships only for selected candidates.
4. Create a typed gap instead of guessing when coverage is partial, missing,
   stale, conflicted, or access-blocked.
5. Route one gap-specific task through an `expert_pool` with at least two
   capability-distinct candidates and exactly one selected specialist.
6. Escalate to external sources only when the route requires them. Prefer owner
   documents, standards, official documentation, and original research.
7. Open D3 material only for the selected gap, then triangulate and publish an
   accepted claim or retained limitation.
8. Compose D4 only for the named project purpose and consumer.

For multiple independent gaps, operate multiple expert-pool instances and
fan-in accepted, rejected, deferred, and unresolved packets. Specialist names
or agent counts do not prove an expert pool or independent evidence.

## Graph-ready Projection

The canonical page model maps to a derived graph as follows:

| Canonical element                                  | Derived graph role         |
| -------------------------------------------------- | -------------------------- |
| knowledge or owner page                            | document/source node       |
| Claim ID or stable bounded section                 | TextUnit/claim node        |
| knowledge, concept, source, gap, task, evidence ID | typed entity node          |
| typed relation                                     | evidence-backed edge       |
| temporal context or observation                    | time-bound facet/covariate |
| generated thematic cluster                         | derived community          |
| cluster synthesis                                  | derived community report   |

Track each graph item origin as `explicit_authored`, `deterministic_derived`, or
`model_inferred`. Explicit claims and edges are never overwritten by generated
ones. The graph and any vector or community index are digest-bound, disposable
projections with lexical and catalog fallbacks.

## Transformation And Evaluation

The page synthesizes research models across information seeking, evidence
mapping, ontology engineering, DDD, knowledge organization, active retrieval,
living reviews, and GraphRAG. The synthesis is lossy: it adopts their operating
principles but not their complete human-subject, healthcare, formal-logic, or
provider-specific procedures.

Evaluate a future implementation on a representative question corpus covering
known-ID lookup, local entity, multi-hop relation, global theme, conflict,
freshness, supersession, cultural/viewpoint applicability, and security. Keep
retrieval quality, graph quality, grounding, answer utility, safety, latency,
cost, and lifecycle propagation distinct.

## Relationships

- `knowledge:governance:contextual-knowledge-bias-control`
- `knowledge:governance:repository-policy`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:operation:knowledge-catalog-corpus-lifecycle`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- [Progressive Knowledge Acquisition Contract](../../loop-architecture/package/progressive-knowledge-acquisition-contract/README.md)
- [Knowledge Graph Projection Contract](../../loop-architecture/package/knowledge-graph-projection-contract/README.md)
- [Progressive Knowledge Research Loop](../../agent-loop/operation/progressive-knowledge-research/progressive-knowledge-research-governance-structure.md)

## Retrieval Cues

`requirement driven research`, `progressive knowledge acquisition`, `knowledge
demand`, `competency question`, `knowledge gap`, `evolving taxonomy`, `facet
discovery`, `model revision`, `abstraction level`, `disclosure depth`, `context
facet`, `expert pool research`, `external evidence`, `living knowledge`,
`GraphRAG readiness`, `evidence gap map`, `research saturation`.

## Unknowns And Conflicts

There is no single reviewed standard that unifies evolving queries, competency
questions, gap priority, ontology revision, contextual facets, agent routing,
and GraphRAG lifecycle. The combined domain model is therefore a local
engineering synthesis. Quantitative value-of-information analysis can be useful
when decision utilities are valid, but this repository defaults to a
non-compensatory ordinal rubric. Graph extraction can increase discovery while
introducing entity-resolution, false-edge, summarization, staleness, cost, and
prompt/model-version risks.

## Invalidation And Refresh

Refresh when the local progressive-acquisition, rubric, context, corpus, graph,
agent-pattern, or prompt contract changes; when DDD/SKOS/OWL/PROV/OWL-Time
interpretation changes; when active-retrieval or evidence-synthesis guidance
materially changes; or when a GraphRAG pilot exposes incompatible identities,
query behavior, security, deletion, cost, or quality.

Living mode is selected only for a high-priority question with likely frequent
decision-relevant change. Its watch sources, cadence, trigger, owner, affected
claims, and downstream notification path must be explicit.

## Non-Authority Boundary

This page does not accept a requirement, select a taxonomy, declare a cultural
fact, authorize external search, dispatch an agent, publish a knowledge change,
choose a graph provider, accept a GraphRAG result, or grant tool or execution
authority.

## Change History

- 2026-08-23: Added the requirement-driven domain model, orthogonal disclosure
  and abstraction levels, contextual facets, gap/task lifecycle, research
  rubric, expert-pool route, external-research boundary, living mode, and
  GraphRAG-ready projection guidance.
