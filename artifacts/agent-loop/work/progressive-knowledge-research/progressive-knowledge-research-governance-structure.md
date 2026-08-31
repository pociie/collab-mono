# Progressive Knowledge Research Loop Governance Structure

## Purpose

This package defines a reusable, report-only loop that converts one bounded
requirement into an evolving knowledge demand, discovers local coverage,
creates explicit knowledge gaps, routes one specialist per gap, collects and
validates evidence, revises the model, and settles when competency questions or
bounded stop conditions are satisfied.

It separates research planning, retrieval, evidence validation, model revision,
project-purpose projection, and independent acceptance. No output grants work,
tool, publication, decision, or graph authority.

## Artifact Layout

```text
artifacts/agent-loop/work/progressive-knowledge-research/
  loop.yaml
  progressive-knowledge-research-governance-structure.md
  skill/progressive-knowledge-research-loop-operation/
    SKILL.md
    references/research-control-protocol.md
```

Runtime research packets, source receipts, queries, and mutable status belong
in the caller's approved runtime or generated-artifact boundary, not this
reusable package.

## Entry Contract

The loop requires:

- requirement, consumer, decision, success criteria, risk, and non-scope;
- current source catalog and owner-source routes;
- exact progressive-acquisition vocabulary and rubric profile;
- maximum research rounds, sources, documents, tokens, model revisions, and
  external-tool attempts;
- output destinations and independent validator;
- authority effect fixed to `none`.

Stop before research when the requirement, source boundary, privacy policy,
budget owner, or publication owner is unresolved.

## Operating Sequence

```text
intake
  -> demand planning
  -> D0/D1 local discovery
  -> D2 coverage map
  -> gap classification
  -> gap-specific expert_pool route
  -> local or external evidence collection
  -> evidence validation
  -> D3 claim/model update candidate
  -> rubric and competency-question reassessment
  -> D4 Knowledge Projection candidate or next selected gap
  -> settlement
```

Exploration (`R0-R1`) discovers the useful classification and questions.
Focused collection (`R3-R4`) resolves only selected gaps. The loop returns to
mapping when evidence causes concept refinement, facet discovery, or model
revision.

## Role Separation

| Role                 | Reusable binding                 | Owns                                                       | Must not own                                 |
| -------------------- | -------------------------------- | ---------------------------------------------------------- | -------------------------------------------- |
| orchestrator         | loop/framework binding           | ordering, budgets, route records, reassessment, settlement | specialist evidence or semantic acceptance   |
| demand planner       | `knowledge-demand-planner`       | goal, competency questions, demands, gap candidates        | external retrieval or publication            |
| context curator      | `context-curator`                | smallest local discovery/context boundary                  | source mutation or materialization authority |
| model curator        | `knowledge-model-curator`        | taxonomy, facets, typed relations, revision candidate      | silent rewrite or truth acceptance           |
| external scout       | `external-evidence-scout`        | one selected external evidence task                        | gap selection, publication, or effects       |
| evidence reviewer    | `source-evidence-reviewer`       | source/revision/applicability/conflict validation          | evidence repair or acceptance authority      |
| projection curator   | `knowledge-projection-curator`   | D4 task-purpose projection binding                         | claim truth or owner-source edits            |
| independent verifier | `independent-knowledge-verifier` | exact candidate and correlation review                     | candidate mutation or promotion              |

The same runtime agent may not satisfy author and independent-validator roles
for one candidate. Agent count alone does not prove source or framing
independence.

## Guaranteed And Discovered References

Guaranteed local references are this loop manifest and operation skill, the
progressive-acquisition and graph-projection contracts, the common
responsibility catalog, the project authority map, and the source-managed agent
profiles named by the manifest.

Discovered evidence is the active requirement, consumer and decision, local
catalog snapshots, owner-source revisions, current competency-question
coverage, gaps, external sources, tool capability and access, evidence and
counterevidence, context facets, model revisions, rubric observations,
validator relationships, runtime budgets, and publication state. Package
existence, profile registration, or a passing checker cannot supply these facts.

## Expert Pool Policy

Each `ResearchTask` activates an `expert_pool` only when:

- at least two capability-distinct candidates exist;
- the route selects exactly one specialist;
- the selected reason matches the gap and required evidence kind;
- every rejected candidate retains a reason;
- the fallback, source scope, budget, and stop conditions are bound.

Examples of capability candidates include local owner-source analysis, primary
external research, taxonomy/facet revision, implementation/tool evidence, and
security or counterevidence review. They are candidate capabilities, not a
static requirement to create five agents.

When questions are independent, a separately admitted `fan_out_fan_in` may run
multiple expert-pool instances. Fan-in classifies accepted, rejected, deferred,
and unresolved packets. One expert pool never counts multiple equivalent
specialists as activation or corroboration.

## Rubric And Reassessment

Apply criteria in this order:

1. mandatory source, privacy, authority, provenance, conflict, and question
   coverage;
2. qualifying abstraction, context, evidence-class, counterexample, and
   independent-validation coverage;
3. comparative ordinal decision impact, uncertainty, dependency importance,
   freshness risk, directness, cost, and latency;
4. observational query/model revisions, source diversity, retrieval quality,
   unsupported edges, tokens, time, and cost.

Do not calculate a priority total. Select the smallest research task that
closes the highest ordered unmet obligation. Cost breaks ties only after
mandatory and qualifying requirements remain satisfied.

## External Research Boundary

External research is eligible only for a selected gap with partial, missing,
stale, conflicted, blocked, or explicitly external-primary evidence. The scout
prefers owner documents, standards, official documentation, and original
research, then records counterevidence and source-family correlation.

External CLI, MCP, API, or web adapters require their own current capability,
access, target, and effect decisions. This loop never infers tool availability
or permission from a profile or source link.

## Graph Projection Boundary

After evidence and claim validation, the loop may propose a deterministic
`knowledge-graph-projection/v1` record. Graph generation is a successor stage,
not evidence that research is sufficient. Model-inferred nodes, edges,
communities, reports, or embeddings remain candidate derived views and cannot
overwrite explicit authored material.

## Continue, Stop, And Recovery

Continue only when:

- at least one selected gap is eligible;
- its evidence fingerprint or source revision is new;
- the route and budget remain valid; and
- no mandatory stop applies.

Settle `sufficient` when every required competency question is covered, no
mandatory or qualifying gap remains, material conflicts are resolved or
explicitly accepted by their owner, and the independent validator binds the
exact candidate.

Settle `insufficient`, `blocked`, or `unknown` on exhausted budget, unavailable
required source, access denial, unresolved material conflict, unsafe content,
owner ambiguity, unchanged repeated failure, or an invalidated model/source
revision. Preserve the exact resume condition.

## Governance And Guardrails

Governance owners decide question materiality, source applicability, threshold,
claim acceptance, publication, and promotion. Deterministic guardrails verify
shape, vocabulary, references, level separation, relation typing,
gap/task/evidence lineage, route evidence, privacy, budget, and none-effect
outputs. Neither side compensates for the other.

Model-backed stages require a `prompt-engineering-contract/v1` binding before
runtime instruction materialization. The contract stores refs, methods,
budgets, evaluation, and stop controls—not prompt bodies or private reasoning.

## Validation

```sh
python3 artifacts/agent-loop/spec/scripts/check_loop_package.py \
  artifacts/agent-loop/work/progressive-knowledge-research
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py \
  artifacts/agent-loop/work/progressive-knowledge-research

node artifacts/agents/spec/scripts/check_agent_composition.cjs
node artifacts/agent-loop/work/progressive-knowledge-research/scripts/test_check_progressive_knowledge_acquisition.cjs
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-graph-projection/scripts/test_check_knowledge_graph_projection.cjs
```

Passing checks prove report-only structure, not research execution, source
truth, runtime GraphRAG behavior, publication, or acceptance.

## Completion Criteria

The package is reusable when its manifest resolves all registered profiles,
the operation skill can produce the domain records without conversation
history, expert-pool activation evidence is explicit, external research remains
gap-bound, graph output remains derived, focused checks pass, and no mutable or
sensitive content is tracked.
