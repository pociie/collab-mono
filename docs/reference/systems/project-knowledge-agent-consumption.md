# Project Knowledge Agent Consumption

## Knowledge Identity

- Knowledge ID: `knowledge:system:project-knowledge-agent-consumption`
- Knowledge type: `system`
- Status: `draft`
- Scope: `synthetic Collab-mono agent consumption across instruction, tracked knowledge, project Projections, plan history, local worktree files, memory, and derived corpora`
- Owners: `unassigned; required capability roles are agent workflow, knowledge context, and privacy owners`
- Tags: `agent-context, Codex, Orca, AGENTS, worktree, memory, corpus, consumption-receipt`
- Last reviewed: `2026-08-20`
- Review cadence: `90 days or on agent instruction, worktree, memory, or knowledge-context contract change`
- Content revision: `project-knowledge-agent-consumption/v1-draft`
- Projection profile ref: `projection-profile:collab-mono:knowledge-agent-consumption/v1`

## Summary

Agent knowledge consumption is a sequence of distinguishable states:
availability, discovery, retrieval, selection, delivery, application, and
acceptance. File presence or searchability proves none of the later states.
Each input channel retains its own authority, portability, freshness, and
privacy boundary.

## Scope And Applicability

Use this matrix for non-runtime planning and validation of Codex-, Orca-, or
other worker-oriented context. It is synthetic and source-backed; it does not
observe live prompts, mutate memory, dispatch workers, or prove production
consumption.

## Composition Purpose

- Objective: `define portable consumption evidence and prevent channel conflation before a future runtime refactor`
- Intended consumers and use: `agent workflow designers, context composers, privacy reviewers, and future runtime-plan authors`
- Target refs and revisions: `current AGENTS routing, project knowledge contracts, workspace-memory governance, and dated retrieval baseline`
- Risk class and failure concerns: `high; prompt/private data retention, stale plan authority, path leakage, and false use/acceptance claims`
- Context budget: `channel identity, source/projection/context digest, state, omission/freshness, consumer, and sanitized evidence refs`
- Work kind and phase: `planning and validation only`
- Required consumer capabilities: `instruction resolution, tracked-file discovery, Projection validation, privacy review, and receipt verification`

## Projection Binding

- Record kind: `knowledge-projection/v1` with a consumer-specific
  `execution-context/v1` and optional `knowledge-context-assessment/v1`.
- Projection identity and revision policy:
  `projection:collab-mono:agent-consumption:<consumer-and-source-revision>`.
- Authority policy and governing scope: root/nested instructions, owner
  documents, knowledge governance, workspace memory, and selected work item.
- Source snapshots: exact instruction, Git tree, knowledge catalog, reference
  catalog, selected-plan, and synthetic corpus revisions.
- Phase view: availability through acceptance remains a monotonic evidence
  sequence, not one boolean.
- Integrity evidence: machine records bind exact source, Projection, and context
  digests; this page is the durable profile.

## Knowledge Claims

| Claim ID                                     | Origin  | Epistemic kind | Project roles         | Source authority       | Normativity | Lifecycle/freshness | Overrideability | Statement                                                                                                                                                                                           | Confidence | Source/input refs                                                               |
| -------------------------------------------- | ------- | -------------- | --------------------- | ---------------------- | ----------- | ------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| `claim:agent-consumption:state-separation`   | derived | inference      | rule, risk            | not-applicable-derived | advisory    | draft/current       | owner-only      | `available != discovered != retrieved != selected != delivered != applied != accepted`; every later state needs distinct evidence.                                                                  | high       | `source:knowledge-governance`, `source:retrieval-baseline`                      |
| `claim:agent-consumption:channel-separation` | source  | fact           | constraint, interface | owner-document         | normative   | draft/current       | prohibited      | Instruction files, tracked owner sources, reusable knowledge, reference Projections, plan history, local files, runtime memory, and derived corpora are distinct channels.                          | high       | `source:agent-workflow`, `source:workspace-memory`, `source:retrieval-baseline` |
| `claim:agent-consumption:portable-receipt`   | source  | fact           | interface, evidence   | owner-contract         | informative | draft/current       | allowed         | A portable receipt binds consumer, channel namespace, exact source/Projection/context revisions, terminal consumption state, omissions, freshness, and sanitized evidence without private locators. | high       | `source:consumption-contract`                                                   |
| `claim:agent-consumption:no-authority`       | source  | fact           | constraint            | owner-document         | normative   | draft/current       | prohibited      | Discovery or application of a claim cannot grant work, tool, publication, phase, acceptance, or effect authority.                                                                                   | high       | `source:knowledge-governance`, `source:agent-workflow`                          |

## Sources And Provenance

| Source ID                     | Authority           | Locator                                                                                                                                          | Revision or observation | Supports                                 | Limitations                                           |
| ----------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | ---------------------------------------- | ----------------------------------------------------- |
| `source:agent-workflow`       | owner-document      | [Agent Workflow](../../operations/agent-workflow.md)                                                                                             | current candidate       | instruction and plan routing             | Operational policy, not runtime consumption proof.    |
| `source:knowledge-governance` | owner-document      | [Knowledge Governance](../../../artifacts/knowledge/governance/knowledge-governance.md)                                                          | current candidate       | channel and authority separation         | Provider-neutral.                                     |
| `source:context-contract`     | owner-contract      | [Knowledge Context Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)               | current candidate       | Projection and Execution Context binding | Does not deliver context.                             |
| `source:workspace-memory`     | owner-document      | [Working Memory Governance](../../../artifacts/agent-loop/execution-preparation/working-memory/governance.md)                                    | current candidate       | local/private memory boundary            | Does not govern tracked source publication.           |
| `source:retrieval-baseline`   | project-observation | [Project knowledge retrieval baseline](project-knowledge-retrieval-baseline.md)                                                                  | observed 2026-08-20     | current agent/corpus gaps                | Dated, synthetic and read-only; no traffic proof.     |
| `source:consumption-contract` | owner-contract      | [Agent Knowledge Consumption Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption/contract.md) | v1 candidate            | portable receipt fields and state rules  | Report-only and synthetic; no live-agent observation. |

## Reusable Knowledge Inputs

- `knowledge:operation:knowledge-catalog-corpus-lifecycle`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:agentic-workspace-runtime-memory`
- `knowledge:tool:codex-cli`
- `knowledge:tool:orca-cli`

## Selection And Transformation

The matrix selects channel semantics and sanitizes all mutable identifiers. It
does not copy prompt bodies, terminal output, absolute paths, provider-private
metadata, or `.collab/memory` content. Tool and filesystem observations remain
dated sources rather than timeless rules.

## Verification Record

- Decision: `revise`
- Verified by: `candidate author; independent agent-workflow and privacy review pending`
- Method: `channel inventory, official/project rule reconciliation, and synthetic consumption-state adversarial review`
- Residual uncertainty: `live consumer receipts, runtime delivery behavior, and provider compatibility remain outside the selected scope`

## Evaluation And Feedback

The synthetic matrix requires at least these channel dispositions:

| Channel                      | Default role                | Portable input            | Corpus default                      | Required evidence before use claim                                     |
| ---------------------------- | --------------------------- | ------------------------- | ----------------------------------- | ---------------------------------------------------------------------- |
| AGENTS instruction chain     | instruction/constraint      | sanitized rule ref        | no implicit corpus admission        | resolved instruction path and revision                                 |
| tracked owner documents      | owner source                | yes                       | purpose-bound                       | source revision and applicability                                      |
| `artifacts/knowledge`        | reusable store              | yes                       | admissible by policy                | knowledge ID, claim refs, digest, freshness                            |
| `docs/reference`             | contextual Projection       | yes                       | admissible with owner bindings      | Projection profile/source revisions                                    |
| `docs/plan`                  | historical or selected plan | selected ref only         | excluded for current use by default | explicit selected/historical purpose                                   |
| ignored/worktree-local files | local execution input       | no by default             | prohibited                          | private local receipt only                                             |
| `.collab/memory`             | mutable runtime state       | sanitized projection only | prohibited                          | source-namespaced workspace-memory binding and exact Projection digest |
| derived corpus/index         | rebuildable Projection      | metadata only             | not a canonical source              | catalog/projection/sync digests                                        |

Failures produce a context request, quarantine, change set, or future runtime
plan input. They do not cause automatic ingestion or publication.

## Execution-context Boundary

A portable consumption receipt profile contains `consumerRef`, `channel`,
`sourceNamespace`, `sourceRef`, `sourceDigest`, optional Projection/Execution
Context refs and digests, `consumptionState`, omissions, freshness, limitations,
sanitized evidence refs, and `authorityEffect: none`. Runtime-memory records
also require an exact source-namespaced workspace-memory Projection binding.
An `accepted` state requires an exact accepted-subject digest, decision digest,
decider eligibility source, and authority-policy binding; an evidence-ref prefix
is insufficient. Runtime-specific handles, paths, prompts, raw output, and
adapter receipts stay in a private envelope.

## Relationships

- [Project knowledge context operation](project-knowledge-context-operation.md)
- [Project knowledge repository gates](project-knowledge-repository-gates.md)
- [Project knowledge retrieval baseline](project-knowledge-retrieval-baseline.md)

## Retrieval Cues

`agent context consumption`, `AGENTS instruction`, `Codex worktree`, `Orca
context`, `knowledge receipt`, `available discovered retrieved selected`,
`workspace memory privacy`, `historical plan corpus`.

## Unknowns And Conflicts

No live worker consumption receipt was captured. A tracked file may be
available but not selected; a delivered excerpt may not be applied; an applied
claim may later be rejected by validation. These unknowns remain explicit.

## Invalidation And Refresh

Refresh on instruction-discovery, managed-worktree, workspace-memory,
Projection/Execution Context, agent tool, or source-admission contract change.

## Non-Authority Boundary

This page cannot dispatch a worker, read private memory, claim live
consumption, select a provider, mutate runtime code, accept output, or activate
an effect.

## Change History

- 2026-08-20: Added the non-runtime channel and consumption-state matrix plus
  portable receipt profile.
