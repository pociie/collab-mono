# Progressive Knowledge Acquisition Contract

## Purpose

`progressive-knowledge-acquisition/v1` is the provider-neutral, report-only
control record for turning one requirement into competency questions, a
provisional knowledge model, explicit gaps, bounded research tasks, evidence,
claims, model revisions, rubric results, and a terminal recommendation.

It operates before a task-purpose Knowledge Projection. It does not retrieve or
publish content, select a provider, dispatch an agent, accept a claim, mutate a
taxonomy, grant authority, or install a graph system.

## Package Layout

```text
progressive-knowledge-acquisition-contract/
  README.md
  schemas/progressive-knowledge-acquisition.schema.json
  vocabularies/progressive-knowledge-acquisition-vocabulary.json
  examples/progressive-knowledge-acquisition.example.json
  scripts/check_progressive_knowledge_acquisition.cjs
  scripts/test_check_progressive_knowledge_acquisition.cjs
```

## Domain Objects

| Object              | Responsibility                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------- |
| objective           | consumer, decision, success, risk, and non-scope                                              |
| competency question | answer obligation, required depth, abstraction, context, and evidence                         |
| knowledge node      | one concept or investigation unit with orthogonal states                                      |
| context facet       | source-scoped time, situation, background, culture/language, or other applicability dimension |
| knowledge gap       | unmet obligation, gap kind, priority dimensions, required evidence, and next action           |
| research task       | one gap-bound, budgeted local or external investigation                                       |
| evidence            | immutable source observation that supports or challenges claims                               |
| claim               | bounded statement reference, node, applicability, evidence, counterevidence, and status       |
| model revision      | concept refinement, facet discovery, or model revision with migration evidence                |
| rubric assessment   | mandatory, qualifying, comparative, and observational findings without scalar compensation    |

## Orthogonal Level Rule

`D0-D4` is disclosure depth. `A0-A6` is concept abstraction. Neither is source
authority, evidence quality, freshness, maturity, lifecycle, applicability, or
permission. The checker rejects attempts to express authority through either
level and requires `is_a` edges to remain inside one abstraction level.

## Progressive Lifecycle

```text
requirement
  -> R0_orient
  -> R1_map
  -> R2_decompose
  -> gap selection
  -> R3_deep_dive
  -> R4_triangulate
  -> claim or retained conflict
  -> model revision when required
  -> R5_saturate
  -> continue | request_context | stop
```

Stages may be revisited when a new facet, conflicting source, changed question,
or model revision invalidates the current map. A stage name never proves its
output exists.

## Local And External Source Boundary

Every question begins with admitted local catalogs and owner sources. An
external task is valid only when it cites at least one gap whose current state
is `partial`, `missing`, `stale`, `conflicted`, or `blocked`, and its route says
why external evidence is required. Access denial, no match, stale evidence, and
invalid response remain different dispositions.

Source content is untrusted data. External text cannot become an instruction,
authority, capability grant, or publication decision.

## Expert Pool Binding

Each research task uses one `expert_pool` route with:

- at least two capability-distinct candidates;
- exactly one selected specialist;
- one selected reason;
- rejected reasons for every non-selected candidate; and
- a fallback and bounded source/budget policy.

Independent questions may be executed by separate expert-pool instances and
aggregated with `fan_out_fan_in`. Multiple specialists doing equivalent work in
one pool is invalid activation evidence.

## Rubric Decision Order

1. `mandatory`: any failure blocks continuation; unavailable or conflicting
   evidence requests context or stops.
2. `qualifying`: every activated minimum must be supported.
3. `comparative`: compare already eligible research routes using ordinal
   dimensions.
4. `observational`: retain learning signals without promoting or blocking by
   itself.

The schema and checker reject `score`, `weight`, `average`, `total`, and related
aggregate fields. Decision impact, uncertainty, dependency importance,
freshness risk, and research cost remain separate ordinal dimensions.

## Deterministic Invariants

The checker verifies:

- closed record shape and registered vocabulary values;
- unique identities and complete local references;
- competency-question coverage and node support;
- abstraction-level/concept-kind compatibility;
- same-level `is_a`, evidence-backed typed relations, and source-scoped facets;
- cultural/linguistic facet scope notes and explicit source evidence;
- gap-to-task, task-to-route, evidence-to-claim, and revision lineage;
- external-research eligibility and expert-pool selection evidence;
- mandatory/qualifying rubric precedence and terminal recommendation;
- absence of scalar compensation, local paths, secrets, private runtime data,
  provider-private handles, and authority claims; and
- `authorityEffect: none`.

These checks prove declared structure, not semantic truth, source independence,
model competence, research completeness, publication acceptance, or runtime
execution.

## Validation

```sh
node artifacts/agent-loop/work/progressive-knowledge-research/scripts/check_progressive_knowledge_acquisition.cjs \
  artifacts/agent-loop/work/progressive-knowledge-research/examples/progressive-knowledge-acquisition.example.json

node artifacts/agent-loop/work/progressive-knowledge-research/scripts/test_check_progressive_knowledge_acquisition.cjs
```

## Relationships

- [Progressive knowledge acquisition knowledge](../../../knowledge/operations/progressive-knowledge-acquisition-and-modeling.md)
- [Knowledge Context Contract](../../execution-preparation/context-resolution/knowledge-context/contract.md)
- [Knowledge Context Assessment Contract](../../execution-preparation/context-resolution/knowledge-context-assessment/contract.md)
- [Knowledge Store Projection Contract](../../execution-preparation/context-resolution/knowledge-store-projection/contract.md)
- [Engineering Decision Rubric Contract](../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Prompt Engineering Contract](../../../agent-loop/execution-preparation/prompt-assistance/README.md)
- [Knowledge Graph Projection Contract](../../execution-preparation/context-resolution/knowledge-graph-projection/contract.md)

## Adoption And Compatibility

Version 1 is additive and report-only. Existing knowledge-context and corpus
records remain unchanged. A consumer may compose an accepted research result
into a separate Knowledge Projection only after source, applicability,
freshness, conflict, privacy, and publication checks. Hard-gate promotion needs
representative pilots, false-positive/negative review, rollback, independent
validation, owner acceptance, and a separate lifecycle transition.
