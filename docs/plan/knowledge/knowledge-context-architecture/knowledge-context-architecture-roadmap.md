# Knowledge Context Architecture Roadmap

- Plan ID: `knowledge-context-architecture`
- Plan status: `completed`
- Owner: `knowledge-architecture-publication-owner`
- Governing package: `artifacts/loop-architecture/package/knowledge-context-contract`
- Selected base: `1e4989bc73700507052c1868bbcea8dbdd49a941`
- Canonical state namespace: `.collab/memory/knowledge-context-architecture/`

## Objective

Separate reusable knowledge publication in `artifacts/knowledge/**` from
task-purpose composition in `docs/reference/**`, then make that separation
operable through the loop architecture. The result must support bounded RAG and
LLM context assembly, multi-perspective evidence processing, explicit
uncertainty, evaluation, refresh, and non-authority boundaries.

This roadmap orders work only. Each linked phase document is its execution
contract. Mutable attempts, workers, blockers, validation, and transitions
belong in the canonical state namespace.

## Phase Sequence

| Order | Phase                                            | Contract                                                                                                                  | Selected status |
| ----- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 0     | current-state and research framing               | [phase-0-current-state-and-research-framing.md](./phases/phase-0-current-state-and-research-framing.md)                   | completed       |
| 1     | reusable LLM/RAG knowledge publication           | [phase-1-foundational-knowledge-publication.md](./phases/phase-1-foundational-knowledge-publication.md)                   | completed       |
| 2     | contextual reference and loop-contract evolution | [phase-2-contextual-reference-and-contract-evolution.md](./phases/phase-2-contextual-reference-and-contract-evolution.md) | completed       |
| 3     | independent validation and adoption record       | [phase-3-validation-and-adoption.md](./phases/phase-3-validation-and-adoption.md)                                         | completed       |

## Active Slice And Ownership

No phase remains selected. The accepted candidate, validation evidence,
settlement state, and adoption limits are recorded in the
[validation and adoption record](./validation-and-adoption-record.md). Any new
scope requires a new selected plan.

## Plan-wide Invariants

- `artifacts/knowledge/**` owns sanitized, reusable, cross-task knowledge;
  `docs/reference/**` owns project- and objective-specific compositions and
  source maps; loop architecture owns provider-neutral execution contracts.
- A retrieved item informs a task but never grants scope, decision, tool,
  mutation, publication, or external-effect authority.
- Retrieval ranking is evidence for selection, not proof of truth.
- Claims retain source identity, revision, applicability, freshness,
  uncertainty, conflicts, transformations, and evaluation evidence.
- Multi-agent agreement is not consensus authority; correlated reviewers do
  not count as independent evidence.
- Each shared target has one publication owner and an expected base digest.
- Runtime observations and mutable phase state remain outside tracked plans and
  knowledge pages.

## Dependencies And Preflight Baseline

- Base commit: `1e4989bc73700507052c1868bbcea8dbdd49a941` on `main`.
- Governing knowledge-contract digests at selection:
  `knowledge-governance=sha256:4b33e69e22cb835ea109f7e7c38d6d5aca497da98ceed896939a9bf61ba333d1`,
  `knowledge-context=sha256:772bbc6cc27f34c7038eb026760a30965c2d7cd49d7dbf996de951fd17084791`,
  `agent-composition=sha256:0ad556746cfb2e1d3b58b778bfc6cf45208f028523071d583d444d1e6917c898`.
- The initial Git worktree was clean. Shared-worktree preflight is repeated
  before dispatch and before validation.
- Research uses bounded context capsules defined in
  [research-source-strategy.md](./research-source-strategy.md).
- Phase 0 findings are frozen in
  [current-state-gap-inventory.md](./current-state-gap-inventory.md).

## Validation Ladder

1. Markdown formatting, links, page-contract, and reference-knowledge fitness.
2. Knowledge-context schema/checker unit tests and strict examples.
3. Loop architecture package, links, registry, and governance fitness.
4. Repository `npm run typecheck` and `npm run fitness` because the contract
   crosses knowledge, reference, and loop-governance boundaries.
5. Independent read-only review against the exact candidate tree.

## Evidence Strategy

Canonical mutable evidence lives under the Orca Run and
`.collab/memory/knowledge-context-architecture/`. Tracked pages retain only
sanitized sources, claims, limitations, decisions, and validation summaries.
The research source strategy defines source-family independence and citation
requirements.

## Completion Criteria

- Reusable LLM/RAG and task-context knowledge pages are indexed and pass their
  page contracts.
- `docs/reference/**` clearly operates as a project-purpose composition layer,
  with an example/system guide that does not duplicate the knowledge store.
- The knowledge context contract expresses intent, retrieval policy,
  transformations, claim-level applicability, risk, budget, conflicts,
  evaluation, and feedback/refresh evidence without breaking v1 readers.
- The selected agent architecture and fan-in gate are documented and reflected
  in the operating hooks.
- All declared validation passes or remaining limitations are explicit.

## Retry Policy, Stop, And Rollback

Retry only failed or invalidated checks after a bounded correction. Stop on
source-authority conflict, unsafe content, owner ambiguity, dirty-path overlap,
contract drift, repeated failure fingerprints, or a proposal that would grant
authority through retrieved text. Roll back by superseding the candidate
revision or reverting only this plan's accepted paths; never reset unrelated
work.

## Tool Readiness

Smoke-test Orca status, Run binding, Task creation, worker dispatch, and
`worker_done` delivery before treating the selected agent architecture as
executed. Confirm the phase-plan checker and knowledge-contract test runner are
available before tracked contract changes.

## Non-Scope

- Implementing a production vector database, embedding service, model gateway,
  or application feature.
- Selecting one LLM/vendor as project authority.
- Migrating runtime session evidence into Git.
- Renaming public packages or changing workspace/module boundaries.
- Turning report-only knowledge checks into hard enforcement.
