# Project Reference Wiki

`docs/reference/**` is the source-controlled publication surface for maintained
project-purpose Knowledge Projections used by humans and LLM-backed workers. It
turns reusable knowledge into a durable, project- and purpose-bound view by
relating claims to current owner documents,
target revisions, consumers, constraints, risks, unresolved questions, and
validation work. It preserves that view across issues, sessions, branches, and
worktrees. It is not limited to GitHub issue research, but reusable cross-loop
architecture, DDD, knowledge-validation, Orca, and Git knowledge belongs in the
[Artifact Knowledge Repository](../../artifacts/knowledge/README.md).

Use the [knowledge index](index.md) to discover pages and the
[knowledge page template](templates/knowledge-page.md) when adding one. The
provider-neutral machine contract for selecting and changing knowledge belongs
separately to
[`artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/`](../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md).

## What Belongs Here

Reference pages may preserve:

- domain concepts, terminology, invariants, and system models;
- component or integration behavior that spans several owning documents;
- decision context and the alternatives or constraints behind a decision;
- reusable procedures, troubleshooting knowledge, and source maps;
- standards comparisons, research conclusions, and evidence inventories;
- work-item research and dated snapshots such as issue triage baselines;
- explicit unknowns, contradictions, applicability limits, and refresh rules.

Prefer an `artifacts/knowledge/**` stable ID when the same theory, procedure, or
tool capability should be reused across unrelated project contexts. Prefer a
page here when the content is specific to this repository, module, issue, PR,
or observed project state. Link the two rather than copying shared claims.

A reference page is a maintained Projection publication, not a transient RAG
response or consumer Execution Context.
It must state its composition purpose, reusable inputs and revisions, selection
and transformation choices, applicability boundaries, unresolved conflicts,
evaluation, refresh triggers, and owner sources. If those bindings disappear,
the page belongs in `artifacts/knowledge/**` or an owner document instead.

Repository architecture, module, operation, and plan documents remain
authoritative for the responsibilities they own. A reference page connects and
explains those sources; it does not silently replace them.

## Knowledge Types And Layout

```text
docs/reference/
  README.md
  index.md
  templates/
    knowledge-page.md
  concepts/       shared vocabulary and mental models
  systems/        cross-component behavior and source maps
  decisions/      durable decision context, not decision authority
  operations/     reusable diagnostic and operating knowledge
  sources/        source or standards research
  work-items/     issue/PR research and dated backlog snapshots
```

Create a category only when its first durable page exists. `work-items/` is one
knowledge type, not the default home for every page. Prefer a stable topic path
over a session, branch, worker, or date in the path; use a date when the page is
intentionally a time-bound snapshot.

## Knowledge Page Contract

Every page except this routing README and `index.md` follows the template and
records:

- a stable knowledge ID, type, lifecycle status, owners, tags, and review date;
- a concise summary and explicit scope/applicability;
- independently addressable claims that distinguish fact, inference,
  decision context, procedure, and observation;
- authoritative sources with revision/digest or observed date where possible;
- relationships to other knowledge, owner documents, issues, PRs, and plans;
- retrieval cues a fresh worker can search without knowing the original chat;
- unknowns, contradictions, invalidation conditions, and refresh ownership;
- a non-authority boundary and append-only change summary.
- a Projection identity/revision profile and an explicit Execution Context
  boundary when the page is a maintained task-purpose composition.
- context and domain facets with source, scope, validity, combination rules,
  and limitations when applicability depends on time, situation, environment,
  organization, culture/language, jurisdiction, stakeholder viewpoint, or
  historical background;
- explicit concepts and typed relations when the page is intended for graph
  projection, plus materialization profiles for `knowledge-projection/v1`,
  `execution-context/v1`, and `knowledge-graph-projection/v1`;
- a stage-specific bias and coverage ledger when selection, classification,
  transformation, retrieval, publication, or feedback can systematically hide
  relevant evidence or viewpoints.

System, decision-context, source-analysis, and work-item pages additionally
record their composition purpose, intended consumers/use, target revisions,
artifact-knowledge inputs, excluded candidates or claims, lossy
transformations, context budget, risk class, evaluation, and feedback route.
Older pages may add these fields when next materially updated; the operating
guide is the canonical project example.

## Store And Composition Boundary

| Surface                | Publishes                                                                 | Must not become                                                       |
| ---------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `artifacts/knowledge`  | portable theory, patterns, procedures, source analysis, and stable claims | project status, task scope, or copied local compositions              |
| `docs/reference`       | project-purpose selections, relationships, source maps, and dated views   | a second general knowledge store or executable authority              |
| owner documents        | current architecture, module, operation, and acceptance rules             | hidden evidence embedded only in a reference page                     |
| loop context packet    | bounded machine-readable selection and evaluation evidence                | durable prose ownership or a grant of work/tool/publication authority |
| runtime/work item/plan | mutable execution state, objective, assignment, and accepted transitions  | reusable knowledge publication without the knowledge publication flow |

The normal flow is `discover stores -> bind purpose -> verify applicability ->
compose claims -> assess need coverage -> use -> observe -> propose refresh`.
Context never
flows backward into the reusable store without a reviewed knowledge change set.

“Detailed” means reconstructable and source-traceable, as in the issue #63
reference page. It does not mean copying a full transcript, terminal dump, or
every source into one document.

## Projection And Execution-context Operation

```text
owner sources + reusable knowledge snapshots
                    │
                    ▼
        knowledge-projection/v1
 task semantics · roles · authority · derivation · phase view
                    │
          ┌─────────┴─────────┐
          ▼                   ▼
 maintained docs/reference   execution-context/v1
 publication when reusable   consumer/order/budget/compression
          │                   │
          └─────────┬─────────┘
                    ▼
             use evidence / feedback
```

Before material use, bind the Projection and Execution Context to a
`knowledge-context-assessment/v1`. That assessment records required coverage,
selected and excluded claims, typed retrieval outcomes, conflicts, freshness,
unknowns, missing requirements, safety, and whether the consumer should
continue, request context, or stop. It remains report-only and cannot accept a
phase or grant execution authority.

When agent consumption itself must be audited, use an
`agent-knowledge-consumption-receipt/v1` and keep `available`, `discovered`,
`retrieved`, `selected`, `delivered`, `applied`, and separately `accepted` as
distinct observed states. Filesystem presence or a search hit is never evidence
of later consumption.

Create a `knowledge-projection/v1` when role assignment, scoped authority,
normalization, derivation, phase-specific meaning, conflict preservation, or
reuse across consumers matters. Publish its maintained human view here only
when the same project-purpose composition is expected to survive more than one
task/session or is an owned operating profile. The page records the Projection
profile and source revisions; each machine Projection record still carries its
own exact revision and digest.

Create `execution-context/v1` only for a named consumer and immutable Projection
record. It selects and orders claims, declares measured budgets, records
compression, and treats every omitted claim, conflict, and unknown. It remains
private/runtime or generated evidence unless a separate owner explicitly
selects a durable publication. A reference page MUST NOT embed raw excerpts,
prompts, tool payloads, or mutable runtime identifiers merely to preserve that
delivery.

`knowledge-context/v1` and `knowledge-context/v2` remain supported combined
packets. Do not infer the sibling Projection/delivery guarantees from them.

## Stage-bound Rubric Operation

Use the
[project lifecycle rubric operation](operations/knowledge-reference-lifecycle-rubric-operation.md)
when a material reference Projection, retrieval selection, Execution Context,
or feedback decision needs multidimensional semantic judgment. Bind exactly
one lifecycle stage and the exact target/profile/catalog revisions:

| Stage                        | Reference-wiki use                                                  |
| ---------------------------- | ------------------------------------------------------------------- |
| `intake`                     | distinguish reusable knowledge from a project-purpose Projection    |
| `source_assurance`           | assess claim/source/counterevidence and context-facet coverage      |
| `pre_publication`            | assess the exact maintained page after deterministic checks         |
| `projection_composition`     | assess selection, derivation, conflicts, transformations, omissions |
| `retrieval_selection`        | assess required coverage, negative evidence, freshness and safety   |
| `execution_context_assembly` | assess named-consumer fit, compression, budget and omissions        |
| `post_use_observation`       | observe application, acceptance, correction and negative transfer   |
| `feedback_refresh`           | propose refresh/change/quarantine/no-change to the owning flow      |

Do not add a rubric for facts already decidable by schema, link, digest,
index, privacy-pattern, graph-closure, or budget-arithmetic checks. Protected
provenance, authority/privacy, conflict, revision-integrity and no-effect
criteria cannot be traded away by a score or task preference. An assessment
only emits a report-only route; the context assessment owns sufficiency, and
the publication owner owns publication.

## Claim And Source Discipline

Classify important statements explicitly:

| Claim kind         | Meaning                                                         |
| ------------------ | --------------------------------------------------------------- |
| `fact`             | directly supported by a named source and observed revision      |
| `inference`        | reasoned conclusion whose supporting facts and uncertainty show |
| `decision-context` | accepted or proposed rationale; the decision owner stays named  |
| `procedure`        | reproducible steps with prerequisites and validation            |
| `observation`      | dated state that may become stale                               |

Unknown is not false and missing evidence is not permission. Prefer primary
repository sources and authoritative external sources. Record conflicts
instead of blending incompatible claims into false certainty.

## Cross-Session And Cross-Worktree Operation

The tracked page is the durable shared projection. Sessions and worktrees do
not edit it merely because they discovered information.

1. Discover the index and retrieve only the pages relevant to the task.
2. Bind the selected page revisions or digests into a
   `knowledge-projection/v1`, or use a legacy combined packet explicitly.
3. Derive a consumer `execution-context/v1` when delivery order, compression,
   omission, or budget differs. Keep it and other mutable observations, drafts,
   claims, and handoffs in the accepted session/private-work boundary until an
   owner selects publication.
4. Propose an `add`, `update`, `supersede`, or `archive` knowledge change set
   against an expected base digest.
5. Reconcile overlapping page paths and semantic domains across all relevant
   worktrees; one publication owner holds the shared target claim.
6. Validate sources, sensitive-content boundaries, links, freshness, and
   replacement relationships before atomic publication and commit.
7. Refresh the index and notify affected work items or assignments with
   revision-bound references. A page update does not mutate their scope.

For material or adversarial contexts, use read-only evidence scouts for source,
domain/applicability, and contradiction perspectives; then fan in through one
curator, one independent validator, and one publication owner. Record reviewer
correlation and sealed dissent. Agent or model count by itself does not make
evidence independent, and runtime/tool readiness must be observed before a
dispatch is credited.

Peer worktree output remains read-only evidence until its handoff, ownership,
and shared-document publication are accepted. Use opaque session/worktree refs
in change evidence; never commit mutable terminal handles or absolute local
paths.

## Safety And Authority Boundary

Reference knowledge does not own executable scope, priority, assignment, live
status, acceptance, runtime activation, or external-effect authority. Those
belong respectively to work items and selected plans, Orca runtime records,
Git/validation evidence, and explicit decision receipts.

Never store credentials, private reasoning, raw prompts, unredacted tool
output, personal data, replayable authority, or provider-private runtime values
here. Preserve a sanitized requirement or execution brief in the issue and
cite it as a source when prompt-derived context must remain durable.

## Maintenance

- Update an existing page when the knowledge identity is unchanged.
- Add a new page when scope, owner, lifecycle, or refresh policy differs.
- Mark replaced pages `superseded` and link both directions; do not erase
  historical context needed to interpret old issues or commits.
- Mark time-bound observations clearly and exclude stale pages from strict
  context composition unless the task explicitly needs historical evidence.
- On material completion feedback, bind the exact work/result context and use
  `post_use_observation` or `feedback_refresh`. Keep accepted/rejected use,
  corrections, representation gaps, negative transfer, recurrence and drift
  visible. Route a candidate through the knowledge change/publication flow;
  never mutate a reference page or reusable source from feedback alone.
- Run `node governance/documentation/reference-knowledge-fitness.mjs` after
  changing this wiki.
