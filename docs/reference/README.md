# Project Reference Wiki

`docs/reference/**` is the source-controlled project-reference adapter for
humans and LLM-backed workers. It preserves project- and work-item-specific
research, source maps, and dated snapshots across issues, sessions, branches,
and worktrees. It is not limited to GitHub issue research, but reusable
cross-loop architecture, DDD, knowledge-validation, Orca, and Git knowledge
belongs in the
[Artifact Knowledge Repository](../../artifacts/knowledge/README.md).

Use the [knowledge index](index.md) to discover pages and the
[knowledge page template](templates/knowledge-page.md) when adding one. The
provider-neutral machine contract for selecting and changing knowledge belongs
separately to
[`artifacts/loop-architecture/package/knowledge-context-contract/`](../../artifacts/loop-architecture/package/knowledge-context-contract/README.md).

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

“Detailed” means reconstructable and source-traceable, as in the issue #63
reference page. It does not mean copying a full transcript, terminal dump, or
every source into one document.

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
2. Bind the selected page revisions or digests into a bounded context packet.
3. Keep mutable observations, drafts, claims, and handoffs in the accepted
   session/private-work boundary until publication.
4. Propose an `add`, `update`, `supersede`, or `archive` knowledge change set
   against an expected base digest.
5. Reconcile overlapping page paths and semantic domains across all relevant
   worktrees; one publication owner holds the shared target claim.
6. Validate sources, sensitive-content boundaries, links, freshness, and
   replacement relationships before atomic publication and commit.
7. Refresh the index and notify affected work items or assignments with
   revision-bound references. A page update does not mutate their scope.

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
- Run `node governance/documentation/reference-knowledge-fitness.mjs` after
  changing this wiki.
