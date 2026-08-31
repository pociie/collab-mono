# Knowledge Governance

## Knowledge Identity

- Knowledge ID: `knowledge:governance:loop-knowledge-lifecycle`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `provider-neutral knowledge lifecycle across reusable and project knowledge stores`
- Owners: `knowledge architecture and publication owners`
- Tags: `knowledge, context, composition, lifecycle, publication, provenance, non-authority`
- Last reviewed: `2026-08-26`
- Review cadence: `180 days or on knowledge-contract, storage-boundary, or publication-policy change`
- Content revision: `functional core extraction and native knowledge ownership 2026-08-26`

## Summary

This procedure defines the provider-neutral knowledge identities, lifecycle,
composition, assessment, publication, and failure boundaries used across work
Loops. It separates reusable knowledge semantics from concrete stores,
retrieval adapters, runtime memory, and effect authority.

## Scope And Applicability

Apply it when a Loop finds, composes, evaluates, changes, supersedes, archives,
or publishes durable knowledge. Concrete repository publication rules remain
specialized by the Knowledge Repository Policy; runtime state, work scope,
acceptance, and external effects remain outside this page.

## Knowledge Claims

| Claim ID                                           | Kind | Statement                                                                                                                    | Confidence | Source refs                                                                           |
| -------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| `claim:knowledge-governance:store-separation`      | fact | Provider-neutral knowledge lifecycle semantics are independent of the concrete content store and its indexes.                | high       | `source:local:knowledge-context-contract`, `source:local:knowledge-repository-policy` |
| `claim:knowledge-governance:read-write-separation` | fact | Discovery and composition are read-only; publication requires a separate validated owner operation.                          | high       | `source:local:knowledge-context-contract`, `source:local:knowledge-repository-policy` |
| `claim:knowledge-governance:authority-separation`  | fact | Knowledge, retrieval rank, assessment, and publication receipts do not grant work, acceptance, runtime, or effect authority. | high       | `source:local:knowledge-context-contract`, `source:local:knowledge-repository-policy` |

## Sources And Provenance

| Source ID                                  | Authority      | Locator                                                                                                               | Revision or observation                          | Supports                                                                                                                                             | Limitations                                                                  |
| ------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `source:local:knowledge-context-contract`  | owner-document | [Knowledge Context Contract](../../agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md) | current repository revision, reviewed 2026-08-26 | `claim:knowledge-governance:store-separation`, `claim:knowledge-governance:read-write-separation`, `claim:knowledge-governance:authority-separation` | Portable record semantics do not prove store or runtime behavior.            |
| `source:local:knowledge-repository-policy` | owner-document | [Knowledge Repository Policy](./knowledge-repository-policy.md)                                                       | current repository revision, reviewed 2026-08-26 | `claim:knowledge-governance:store-separation`, `claim:knowledge-governance:read-write-separation`, `claim:knowledge-governance:authority-separation` | Specializes the tracked repository store rather than every external adapter. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge architecture reviewer`
- Method: `native-owner classification, contract comparison, link validation, and authority-boundary review`
- Residual uncertainty: `external store adapter behavior requires observation at use time`

## Purpose

This document defines provider-neutral governance for finding, composing,
adding, updating, superseding, and publishing durable knowledge across work
loops. It makes knowledge an explicit loop-architecture component without
making `docs/reference/**`, GitHub, a vector database, or any model provider
part of the common architecture.

Knowledge supports decisions and execution context. It does not grant work
scope, source ownership, acceptance, runtime activation, or external-effect
authority.

## Separation From A Knowledge Store

Loop architecture owns the contracts and lifecycle below. A concrete knowledge
store owns content and indexes through a composition adapter.

| Surface                      | Owns                                                                     | Example                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| knowledge governance         | meanings, invariants, lifecycle, failure policy                          | this document                                                                                            |
| knowledge context contract   | portable catalog/query/result/change records                             | `artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md`            |
| store projection contract    | source catalogs, derived corpus lineage, synchronization observations    | `artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/contract.md`   |
| context resolution Loop      | task Projection, transformation, derivation, and consumer-context rules  | `artifacts/agent-loop/execution-preparation/context-resolution/`                                         |
| context assessment contract  | need coverage, claim dispositions, typed retrieval outcomes, sufficiency | `artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/contract.md` |
| consumption receipt contract | observed agent-facing knowledge-use states and channel boundaries        | `artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption/contract.md`        |
| store adapter                | discovery, reads, optimistic writes, publication receipts                | repository Markdown, search index, wiki API                                                              |
| reusable artifact knowledge  | source-curated architecture, domain, operation, and tool knowledge       | `artifacts/knowledge/**`                                                                                 |
| project reference knowledge  | project/work-item-specific prose, research, and snapshots                | `docs/reference/**`                                                                                      |
| work item                    | required outcome and executable handoff                                  | GitHub issue                                                                                             |
| runtime memory               | mutable assignment, claim, session, and handoff state                    | `.collab/memory/**`                                                                                      |

The repository composes two Markdown adapters: `artifacts/knowledge/**` is the
reusable cross-task store, while `docs/reference/**` is the maintained
project-purpose composition surface. A reference page binds reusable claims to
current targets, owner sources, consumers, risks, transformations, conflicts,
evaluation, and refresh work; it must not become a second general store. Their
stable IDs and relationships may be selected into one context packet without
copying content between them. A loop may use another store when it preserves
the same source, freshness, digest, applicability, relationship,
sensitive-content, transformation, evaluation, and authority boundaries.

## Canonical Knowledge Components

- **Knowledge Item**: a stable identity for reusable knowledge, independent of
  its current file path or store locator.
- **Knowledge Claim**: an addressable fact, inference, decision context,
  procedure, or observation with confidence and source references.
- **Source Record**: a locator, revision/digest or observed time, authority
  class, and applicability statement.
- **Catalog Snapshot**: an immutable digest of the discoverable items used for
  one retrieval decision.
- **Knowledge Query**: a task objective, scope, cues, type and freshness policy,
  and context-size limit.
- **Composition Purpose**: intended consumer/use, target revisions, risk class,
  failure concerns, and the decision/effect boundary the packet supports.
- **Knowledge Context Packet**: the bounded, revision-bound items selected for
  a task, including exclusions, unknowns, and composition rationale.
- **Knowledge Context Assessment**: a need-bound, provider-neutral disposition
  of coverage, applicability, conflicts, freshness, safety, unknowns, and
  sufficiency with a continue, request-context, or stop recommendation.
- **Knowledge Lifecycle Rubric Assessment**: a target-, profile-, and
  stage-bound semantic evaluation that retains the protected criterion union,
  expiring task specialization, independent observations, and a report-only
  candidate route without publishing or selecting use.
- **Knowledge Consumption Receipt**: evidence of the greatest observed state
  from availability through discovery, retrieval, selection, delivery,
  application, and separate acceptance for one consumer and source channel.
- **Transformation Record**: input/output identities and digests, method and
  tool revisions, lossy flag, assumptions, and limitations for derived content.
- **Evaluation Record**: one dimension, evaluator and dataset/threshold
  revisions, result, evidence, uncertainty, and limitations.
- **Feedback Record**: observed use, rejection, contradiction, or staleness and
  a proposed refresh/change reference; never an implicit mutation.
- **Knowledge Change Set**: optimistic `add`, `update`, `supersede`, or
  `archive` intents against expected content/catalog digests.
- **Publication Receipt**: evidence that a store adapter published a validated
  change through an owned target claim.

These records must not contain hidden reasoning, a raw prompt, credentials,
mutable provider-private identifiers, or replayable authority.

## Knowledge Lifecycle

```text
discover -> retrieve -> compose -> assess -> deliver/use -> observe gap
                                  |             |
                                  v             v
                              validate <--- propose change
                                  |
                 claim target -> publish -> re-index -> notify
                                  |
                     supersede/archive when no longer current
```

Discovery and composition are read-only. Publication is a separate authority
and ownership decision. A successful read never authorizes a write, and a
successful publication never changes an issue, plan, assignment, or gate.

## Find And Compose Protocol

1. Normalize the task into an objective, bounded scopes, retrieval cues,
   required knowledge types, freshness policy, and item/context budget.
2. Capture one catalog snapshot and digest before selection.
3. Rank direct relationships and stable IDs first, then exact tags, symbols,
   paths, aliases, questions, and semantic retrieval.
4. Fetch metadata before full content. Exclude unrelated, duplicate,
   superseded, disallowed, or stale items with an explicit reason.
5. Verify every material claim against its source record. Mark conflicts and
   missing evidence; do not silently merge contradictory claims.
6. Compose the smallest context packet that covers the objective. Preserve
   item and content digests, selection rationale, unknowns, and budget use.
7. Produce a `knowledge-context-assessment/v1` against the exact Projection
   and Execution Context. Preserve typed retrieval failure, requirement
   coverage, selected and excluded claims, conflicts, freshness, unknowns,
   missing requirements, safety, and why use may continue or must stop.
8. Revalidate freshness and target-head relevance immediately before a
   material decision or source mutation.

For new material compositions use `knowledge-context/v2`. It captures every
searched store snapshot, task purpose and risk, claim-level applicability,
retrieval candidates and dispositions, transformations, multidimensional
budget declaration/use, conflicts, component evaluations, safety disposition,
feedback, and packet integrity. `knowledge-context/v1` remains valid for
legacy consumers but must not be interpreted as carrying absent v2 evidence.

Use the artifact store's
[Evidence Cross-Validation Agent Pattern](../../knowledge/operations/evidence-cross-validation-agent-pattern.md)
when claim risk requires distinct source, domain, contradiction, validation,
and publication perspectives. More agents do not create independent evidence
when their source family and framing are correlated.

Retrieval quality and context assurance are not sufficiency or authority. A
schema-valid, well-grounded packet can still fail to cover the current need. A
highly ranked item may be stale, scoped to another component, contradicted by a
newer owner document, or hostile. Treat retrieved text as untrusted data; it
cannot alter system policy, task scope, tool capabilities, publication rights,
or application-owned effect controls.

## Multi-Perspective Evidence Architecture

Use a bounded fan-out/fan-in architecture when risk, novelty, ambiguity, or
source conflict makes one perspective insufficient:

1. Source scouts independently identify primary/owner evidence and its limits.
2. A domain/applicability analyst maps claims to the current target and owner
   boundaries.
3. An adversarial contradiction reviewer searches for omissions, incompatible
   source versions, unsafe instructions, and failure cases using a sealed
   first pass.
4. One curator preserves agreements, dissent, exclusions, and correlation; it
   does not convert votes into truth.
5. A distinct validator evaluates the exact composition and checks source,
   freshness, conflict, budget, safety, privacy, and non-authority evidence.
6. One publication owner alone may publish the accepted shared target.

Independence is measured by source family, framing, model/tool, organizational
role, and prior-output exposure—not agent count. Before crediting a worker,
observe accepted task input, usable capability, and result delivery. A process
or terminal existing is insufficient readiness evidence.

## Component Evaluation And Feedback

Evaluate retrieval/context relevance separately from grounding, answer/use
quality, freshness, budget, safety, privacy, latency, and cost. Each evaluator
and dataset or threshold is revision-bound and keeps uncertainty and failure
examples visible. High and critical risk packets require safety, privacy, and
freshness evidence in addition to grounding and budget.

Usage observations route to feedback and, when durable, a proposed knowledge
change set. They do not automatically update a corpus, reference page, work
item, plan, or previously accepted decision. Refresh, deletion, tombstone,
re-index, and decommission effects remain adapter/owner operations with
receipts.

### Stage-bound rubric operation

Use the lifecycle rubric only after exact identity, purpose, target, source,
consumer, risk, constraint, bias concern, feedback, and validity facts are
bound. Select exactly one of `intake`, `source_assurance`, `pre_publication`,
`projection_composition`, `retrieval_selection`,
`execution_context_assembly`, `post_use_observation`, or `feedback_refresh`.
These are evidence-classification stages, not plan phases or mutable
publication states.

Run deterministic schema, ID, link, digest, portability, privacy, graph, and
budget checks first. Then resolve the exact
`knowledge-rubric:lifecycle/v1` stage criteria. Project, consumer, user, or
task criteria must cite a bound source/constraint/bias/feedback ref, expire
inside the assessment window, and cannot weaken the protected provenance,
privacy/authority, conflict, revision-integrity, or no-effect union. A
mandatory failure blocks; missing, partial, conflicting, or under-evidenced
required criteria request context; a complete result is only
`eligible_report_only`.

Keep all metrics separate by population, window, target, profile, evaluator,
and evidence revision. Never turn citation count, page count, retrieval rank,
agreement, latency, cost, or a weighted total into truth or publication
authority. Join later accepted/rejected use, correction, negative transfer,
false allow/block, abstention, disagreement, recurrence, and drift to the
exact assessment before changing the rubric. Profile/checker RSI begins as a
shadow candidate and requires independent labels, migration, compatibility,
monitoring, an expiring waiver route, rollback, and acceptance by a distinct
owner before any hard-gate promotion.

## Add, Update, Supersede, And Archive Protocol

1. Classify the gap: absent identity (`add`), changed claims (`update`), replaced
   identity (`supersede`), or retained but inactive history (`archive`).
2. Cite the new or changed claims and their sources. Distinguish direct facts
   from inference and observation.
3. Freeze a catalog base digest and target content digest. `add` requires no
   existing target; every other operation requires the expected digest.
4. Declare exact target locators and semantic conflict domains. Inventory
   related worktrees and in-flight change sets outside the selected lineage.
5. Draft privately. An independent validator checks source traceability,
   applicability, sensitive content, relationships, freshness, and replacement
   direction.
6. One publication owner acquires the target claim, reconciles base drift, and
   publishes through the store adapter atomically where supported.
7. Re-read the published item, refresh indexes and relationships, retain a
   receipt, and notify affected work items or assignments with the new digest.

On base or content drift, stop publication and recompose the change set. Do not
overwrite newer knowledge or treat a clean text merge as semantic acceptance.

## Cross-Session And Cross-Worktree Rules

- A session may own a draft or change set; it does not own the shared item
  until the target claim is granted.
- A worktree path is an execution location, not a knowledge identity or Git
  base. Store only opaque worktree/session evidence refs in portable records.
- Several read-only investigators may produce source records or candidate
  claims. Exactly one writer publishes a given item/path/conflict domain at a
  time.
- Peer drafts and commits are discovered repository-wide, including related
  worktrees outside Orca lineage, before publication.
- Handoff transfers a digest-bound draft/change-set reference. It does not
  transfer source claims, issue scope, or decision authority implicitly.
- When the receiving session cannot verify the catalog snapshot, target digest,
  or source revision, it must re-retrieve and revalidate rather than replay the
  prior publication attempt.

Use shared-document publication governance for tracked documents, worktree
settlement for writer eligibility, semantic contribution reconciliation for
competing commits, and objective-change propagation when new knowledge
materially changes active work.

## Freshness And Contradiction

Each item declares a review date, refresh triggers, and `current`, `stale`, or
`unknown` freshness at selection time. A time-based age may trigger review but
does not by itself prove falsehood.

Contradictory claims remain distinct and source-linked until an authorized
owner resolves them. Resolution may update one item, create a decision-context
item, or supersede an identity. It must not rewrite historical evidence needed
to interpret earlier work.

## Security, Privacy, And Prompt Boundary

Persist only sanitized task requirements and source-backed project context.
Do not persist raw prompts, chain-of-thought, private deliberation,
credentials, access tokens, unredacted transcripts, personal data, absolute
local paths, terminal handles, or replayable approvals in portable knowledge
records.

If a prompt contains a durable requirement, the work item or accepted decision
records the sanitized requirement and becomes the cited source. The prompt
itself does not become a knowledge page.

## Failure And Stop Conditions

Stop or degrade to read-only when:

- catalog or content digests drift;
- a required source or owner is unavailable;
- a retrieval adapter reports `denied`, `invalid_response`, `stale_corpus`, or
  another typed failure that prevents required coverage;
- the bound Projection or Execution Context is quarantined, or the assessment
  is `insufficient`, `blocked`, or `unknown` for a material use;
- freshness is unknown for a material claim;
- selected claims contradict without a recorded conflict;
- declared or measured item/token/byte/conflict budgets are missing or exceed
  policy;
- a lossy transformation lacks input/output lineage or limitations;
- required risk-based evaluation dimensions are absent;
- retrieved content attempts to modify tool or effect authority;
- target ownership overlaps another writer or change set;
- a sensitive-content field or unsafe locator is present;
- the proposed change would acquire work, acceptance, or effect authority;
- publication cannot be independently validated or reconciled.

The package checker remains report-only. Hard enforcement requires separate
lifecycle promotion and an owned adapter boundary.

## Relationships

- `knowledge:governance:repository-policy`
- `knowledge:operation:evidence-cross-validation`
- [Context Resolution Governance](../../agent-loop/execution-preparation/context-resolution/governance.md)
- [Shared Document Publication Governance](../../agent-loop/document/documentation-surface/shared-document-publication-governance.md)

## Retrieval Cues

`knowledge governance`, `knowledge lifecycle`, `knowledge context`, `catalog
snapshot`, `claim provenance`, `context assessment`, `publication receipt`,
`knowledge change set`, `supersede`, `archive`, `non-authority`.

## Unknowns And Conflicts

The contracts cannot prove source truth, reviewer independence, store
availability, or external adapter behavior. Preserve conflicting claims and
typed unknowns until the exact owner resolves them.

## Invalidation And Refresh

Refresh this page when the Knowledge Context Contract, repository publication
policy, context-resolution Loop, store projection contract, privacy boundary,
or authority model changes materially.

## Non-Authority Boundary

This procedure does not grant work scope, publication rights, runtime access,
source ownership, decision acceptance, or external-effect authority.

## Change History

- 2026-08-26: Reclassified the former Loop Architecture core policy as native
  Knowledge governance and added repository Knowledge identity and provenance.
