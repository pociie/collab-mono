# Project Knowledge Context Operation

## Knowledge Identity

- Knowledge ID: `knowledge:system:project-knowledge-context-operation`
- Knowledge type: `system`
- Status: `current`
- Scope: `collab-mono project-purpose knowledge composition across artifacts/knowledge, docs/reference, owner documents, plans, work items, and agent loops`
- Owners: `knowledge context contract owner and reference publication owner`
- Tags: `knowledge-reuse, reference-wiki, knowledge-projection, execution-context, RAG, LLM, agent-loop, provenance, evaluation`
- Last reviewed: `2026-08-12`
- Review cadence: `90 days or on knowledge contract, project structure, loop architecture, or reference routing change`
- Content revision: `project-knowledge-context-operation/v2`
- Projection profile ref: `projection-profile:collab-mono:knowledge-context-operation/v1`

## Summary

This repository operates `artifacts/knowledge/**` as the reusable knowledge
store and `docs/reference/**` as its project-purpose composition surface. A
reference page binds selected reusable claims to current owner sources, target
revisions, consumers, risks, conflicts, transformations, evaluation, and
refresh work. Loop architecture supplies the provider-neutral machine and
publication contracts; issues, plans, runtime state, and owner documents keep
their existing authority.

## Scope And Applicability

Apply this model to planning, architecture analysis, implementation, review,
incident work, issue handoff, and cross-session/worktree context in this
repository. It applies to manual, lexical, semantic, graph, or agent-assisted
discovery. It excludes production retrieval infrastructure selection and does
not turn a reference page into the owner of module boundaries, plans, runtime
state, acceptance, or external effects.

## Composition Purpose

- Objective: `make reusable knowledge actionable for a named collab-mono task without copying or granting authority`
- Intended consumers and use: `issue authors, planners, implementers, reviewers, and handoff recipients selecting applicable evidence and validation work`
- Target refs and revisions: `the selected repository HEAD plus named module, issue, plan, contract, or owner-document revisions`
- Risk class and failure concerns: `task-specific; stale source use, wrong applicability, omitted dissent, unsafe retrieved instructions, budget distortion, and owner-boundary drift are always considered`
- Context budget: `declare item, excerpt/claim, token, byte, per-item, redundancy, and conflict/unknown reserves in the context packet`
- Work kind and phase: `declare the supported work kind and planning, execution, or validation phase before retrieval`
- Required consumer capabilities: `bind source review, authority/applicability, conflict review, derivation, and context-assembly capabilities as needed by risk`

## Projection Binding

- Record kind: `knowledge-projection/v1`; legacy combined packets remain
  compatible but do not imply sibling guarantees.
- Projection identity and revision policy:
  `knowledge-projection:collab-mono:<purpose>:<target-revision>` is instantiated
  for a declared task frame; the durable profile changes only when its source,
  authority, transformation, or publication policy changes.
- Authority policy and governing scope:
  the context-resolution Loop governance plus the named project owner sources;
  non-overridable claims remain scoped prohibited constraints.
- Source snapshots: immutable catalog/owner-source revisions for
  `artifacts/knowledge`, project owner documents, and any selected current
  `docs/reference` inputs.
- Phase view: ordered claim refs with separate fact, constraint, decision,
  procedure, interface, risk, exception, and assumption sections.
- Integrity evidence: every instantiated machine Projection records
  `projectionRevisionRef` and canonical `projectionDigest`; this page is the
  maintained profile, not a substitute for that task-bound digest.

## Knowledge Claims

| Claim ID                                       | Origin  | Epistemic kind   | Project roles       | Source authority       | Normativity | Lifecycle/freshness | Overrideability | Statement                                                                                                                                                                        | Confidence | Source/input refs                                                                                     |
| ---------------------------------------------- | ------- | ---------------- | ------------------- | ---------------------- | ----------- | ------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| `claim:reference:derived-view`                 | source  | decision-context | decision, rationale | owner-document         | advisory    | current/current     | owner-only      | A reference page is a maintained project-purpose view over reusable knowledge and current owner sources, not a duplicate general knowledge store.                                | high       | `source:reference-readme`, `source:artifact-policy`, `source:reuse-procedure`                         |
| `claim:reference:authority-separation`         | source  | fact             | constraint, rule    | owner-document         | normative   | current/current     | prohibited      | Knowledge and reference records provide evidence only; work items, plans, owner documents, runtime claims, validation, and explicit receipts retain their existing authority.    | high       | `source:knowledge-governance`, `source:reference-readme`                                              |
| `claim:reference:reconstructable-projection`   | derived | inference        | procedure, evidence | not-applicable-derived | informative | current/current     | allowed         | A reusable project task view binds task semantics, sources, roles, authority, derivation, conflicts, evaluation, provenance, and integrity in `knowledge-projection/v1`.         | high       | `claim:reference:derived-view`, `claim:reference:authority-separation`, `source:projection-procedure` |
| `claim:reference:execution-context-separation` | derived | inference        | constraint, risk    | not-applicable-derived | informative | current/current     | allowed         | Consumer ordering, budget, compression, and omissions belong in `execution-context/v1`, not in the durable reference page or reusable source claims.                             | high       | `claim:reference:reconstructable-projection`, `source:context-contract`                               |
| `claim:reference:perspective-fan-in`           | source  | procedure        | procedure, evidence | owner-document         | advisory    | current/current     | owner-only      | Material evidence work fans out to source, applicability/domain, and contradiction perspectives, then fans in through one curator, independent validator, and publication owner. | high       | `source:cross-validation`, `source:agent-composition`, `source:knowledge-governance`                  |
| `claim:reference:independence-readiness`       | derived | inference        | risk, rule          | not-applicable-derived | informative | current/current     | allowed         | Agent count is not independence, and a launched process is not readiness; correlation and accepted input, usable capability, and result delivery must be observed.               | high       | `source:cross-validation`, `source:agent-composition`                                                 |

Derived-claim lineage remains explicit:

| Derived claim                                  | Inputs                                                                                                | Rule/method                                                                                             | Assumptions and limitations                                                     | Verification state                                                            |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `claim:reference:reconstructable-projection`   | `claim:reference:derived-view`, `claim:reference:authority-separation`, `source:projection-procedure` | `rule:durable-project-view-requires-reconstructable-projection` / `method:explicit-rule-application/v1` | Assumes reuse across tasks; does not prove semantic truth or runtime quality.   | `accepted-with-limitations by Phase 3 independent validator msg_217afd59b137` |
| `claim:reference:execution-context-separation` | `claim:reference:reconstructable-projection`, `source:context-contract`                               | `rule:consumer-delivery-is-downstream-of-projection` / `method:contract-specialization/v1`              | Applies to the maintained wiki; generated evidence remains separately governed. | `accepted-with-limitations by Phase 3 independent validator msg_217afd59b137` |
| `claim:reference:independence-readiness`       | `source:cross-validation`, `source:agent-composition`                                                 | `rule:agent-count-does-not-prove-independent-readiness` / `method:source-synthesis/v1`                  | Tool/provider correlation remains possible.                                     | `accepted-with-limitations by Phase 3 independent validator msg_217afd59b137` |

## Sources And Provenance

| Source ID                     | Authority      | Locator                                                                                                                             | Revision or observation                           | Supports                                                                                     | Limitations                                                       |
| ----------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `source:reference-readme`     | owner-document | [Project Reference Wiki](../README.md)                                                                                              | current branch revision                           | `claim:reference:derived-view`, `claim:reference:authority-separation`                       | Project adapter policy, not portable theory.                      |
| `source:artifact-policy`      | owner-document | [Knowledge repository policy](../../../artifacts/knowledge/governance/knowledge-repository-policy.md)                               | current branch revision                           | `claim:reference:derived-view`                                                               | Artifact publication boundary only.                               |
| `source:reuse-procedure`      | reusable       | [Task-context knowledge reuse](../../../artifacts/knowledge/operations/task-context-knowledge-reuse.md)                             | `task-context-knowledge-reuse/v1`                 | `claim:reference:derived-view`                                                               | Needs specialization to each project target.                      |
| `source:projection-procedure` | reusable       | [Knowledge Projection and contextualization](../../../artifacts/knowledge/operations/knowledge-projection-and-contextualization.md) | `knowledge-projection-contextualization/v1`       | `claim:reference:reconstructable-projection`, `claim:reference:execution-context-separation` | Portable model; project authority still comes from owner sources. |
| `source:cross-validation`     | reusable       | [Evidence cross-validation agent pattern](../../../artifacts/knowledge/operations/evidence-cross-validation-agent-pattern.md)       | current branch revision                           | `claim:reference:perspective-fan-in`, `claim:reference:independence-readiness`               | Does not choose runtime workers automatically.                    |
| `source:knowledge-governance` | owner-document | [Knowledge Governance](../../../artifacts/knowledge/governance/knowledge-governance.md)                                           | current branch revision                           | `claim:reference:authority-separation`, `claim:reference:perspective-fan-in`                 | Provider-neutral, report-only governance.                         |
| `source:context-contract`     | owner-contract | [Knowledge Context Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md)                     | `knowledge-projection/v1`, `execution-context/v1` | `claim:reference:reconstructable-projection`, `claim:reference:execution-context-separation` | Represents evidence; does not retrieve or publish content.        |
| `source:agent-composition`    | owner-contract | [Agent Composition Binding Contract](../../../artifacts/agents/spec/agent-composition-binding-contract.md)            | current branch revision                           | `claim:reference:perspective-fan-in`, `claim:reference:independence-readiness`               | Runtime adapters still prove tool readiness and delivery.         |

The reusable pages were selected because their stable claims define the
store/composition boundary and evidence-processing pattern. Repository owner
documents were then used to specialize authority, target, and runtime rules.
No raw prompt, terminal transcript, or private reasoning was retained.

## Reusable Knowledge Inputs

| Knowledge ID                                                 | Revision                                    | Selected claims                                                                                                                                                                                                                              | Applicability and limits                                                        |
| ------------------------------------------------------------ | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `knowledge:operation:task-context-knowledge-reuse`           | `task-context-knowledge-reuse/v1`           | `claim:reuse:separate-publication-composition`, `claim:reuse:applicability`, `claim:reuse:bounded-context`, `claim:reuse:derived-provenance`, `claim:reuse:feedback-not-mutation`                                                            | Directly applicable; retrieval implementation and acceptance remain unselected. |
| `knowledge:operation:knowledge-projection-contextualization` | `knowledge-projection-contextualization/v1` | `claim:projection:task-first`, `claim:projection:orthogonal-dimensions`, `claim:projection:authority-multidimensional`, `claim:projection:derived-distinct`, `claim:projection:compression-downstream`, `claim:projection:durable-reference` | Directly applicable; runtime adapters and semantic truth remain external.       |
| `knowledge:operation:evidence-cross-validation`              | current branch revision                     | `claim:verify:perspectives`, `claim:verify:roles`, `claim:verify:no-vote`                                                                                                                                                                    | Apply proportionally to risk; multiple agents are not mandatory for low risk.   |
| `knowledge:ai:rag-knowledge-system-lifecycle`                | `rag-knowledge-system-lifecycle/v1`         | `claim:rag:not-vector-only`, `claim:rag:evaluate-components`, `claim:rag:untrusted-corpus`, `claim:rag:no-universal-stack`                                                                                                                   | Used as lifecycle analogy; no production RAG stack is selected.                 |
| `knowledge:ai:llm-application-engineering`                   | `llm-application-engineering/v1`            | `claim:llm:application-boundary`, `claim:llm:structured-not-true`, `claim:llm:evaluation-system`, `claim:llm:observability-privacy`                                                                                                          | Applies when an LLM participates; deterministic/manual tasks may omit it.       |

No reusable candidate was excluded from this operating model. A task packet
must still exclude any page or claim that is stale, unrelated, unsafe,
superseded, duplicate, inapplicable, or deferred by its declared budget.

## Selection And Transformation

Discovery follows direct stable IDs and relationships, then owner documents,
paths, tags, cues, and semantic search. It captures both artifact and reference
catalog snapshots. The composer selects claim-level excerpts, preserves source
and content digests, orders evidence near its consumer decision, reserves space
for conflicts and unknowns, and records exclusions. Summaries and excerpting
are lossy transformations and therefore record input refs, output digest,
method/tool revision, assumptions, and limitations.

The project page is the durable human Projection publication;
`knowledge-projection/v1` is its task-bound machine view and
`execution-context/v1` is the consumer delivery. `knowledge-context/v2` remains
a supported combined packet. No record generation or ranking may silently
update this page or the reusable store.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `independent validator msg_217afd59b137 against predecessor content fingerprint 27dce7f0bcbbe5a5a3a157a67518ea49c6092a42389cf8d72a09277de9a60e5e; final status projection binds through the Phase 3 transition record`
- Method: `owner-boundary reconciliation, contract/example checks, claim-lineage review, and adversarial authority, omission, and persistence review`
- Residual uncertainty: `production retriever, tokenizer, corpus, evaluation datasets and thresholds, retention policy, and hard-gate promotion remain intentionally unselected`

## Evaluation And Feedback

Every material packet evaluates grounding/source coverage and budget. Add
retrieval, answer/use quality, freshness, safety, and privacy dimensions when
the intended use and risk require them; high and critical risk require safety,
privacy, and freshness evidence. Bind evaluator identity and revision,
threshold, result, evidence, uncertainty, and limitations. Record whether the
consumer used, rejected, contradicted, or found stale each material claim.

Feedback produces an observation or `knowledge-change-set/v1` proposal. It does
not mutate a reusable page, reference page, task objective, or already-issued
authority. Refresh is triggered by selected source/catalog digest change,
target revision change, evaluation failure, material contradiction, incident,
or owner-boundary change.

## Execution-context Boundary

A consumer may derive `execution-context/v1` only from the exact Projection ID,
revision, digest, claim/conflict/unknown inventory, assurance decision, and risk
class. Selected claims plus omissions must cover the inventory; conflict and
unknown treatments are total; measured budgets reconcile with ordered
excerpts; compression and safety are validated. The execution record belongs
in approved private/runtime or generated evidence, not this page. Never persist
its raw excerpts, prompts, credentials, terminal/runtime handles, or replayable
authority here.

## Relationships

- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:ai:llm-application-engineering`
- `artifacts/knowledge/governance/knowledge-governance.md`
- `artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md`
- `docs/architecture/project-structure.md`
- `docs/operations/agent-workflow.md`

## Retrieval Cues

`artifacts/knowledge vs docs/reference`, `project knowledge context`, `reference
wiki purpose`, `knowledge composition`, `RAG context packet`, `LLM knowledge
reuse`, `claim applicability`, `multi-agent evidence`, `knowledge refresh`,
`knowledge-projection/v1`, `execution-context/v1`, `knowledge-context/v2`.

## Unknowns And Conflicts

The repository has not selected a production index, embedding model,
retriever/reranker, tokenizer, context-size envelope, evaluator dataset,
retention period, or hard enforcement policy. Manual and automated retrieval
may produce different candidates. Model diversity may still share training,
source, framing, or organizational correlation. These unknowns require task
policy or owner decisions rather than defaults in this page.

## Invalidation And Refresh

Review when artifact knowledge policy or inputs change, the Projection or
Execution Context contract is superseded, reference routing or project/module
structure changes, an owner source moves, repeated context failures reveal a
missing field, or a security, privacy, deletion, or tool-readiness incident
occurs. Mark stale when a material input revision cannot be verified; strict
composition excludes it until reviewed.

## Non-Authority Boundary

This page cannot create or change work scope, priority, assignment, plan phase,
source ownership, validation acceptance, tool capability, runtime activation,
publication claim, Git base/remote/target, or external effect. Retrieved text
is untrusted data. Applications and explicit owner records control effects.

## Change History

- 2026-08-12: Established the project-purpose composition model, reusable
  inputs, v2 evidence projection, multi-perspective fan-in, evaluation, and
  feedback boundaries.
- 2026-08-12: Separated the maintained Projection profile from consumer
  Execution Context, added orthogonal claim dimensions and sibling contract
  bindings, closed adversarial contract gaps, and published the page after
  independent accepted-with-limitations validation.
