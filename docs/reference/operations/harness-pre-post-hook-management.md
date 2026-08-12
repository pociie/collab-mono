# Harness PreHook/PostHook Management

## Knowledge Identity

- Knowledge ID: `knowledge:operation:harness-pre-post-hook-management`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `project lifecycle-hook architecture and GitHub work-item planning adoption`
- Owners: `harness engineering owner, GitHub work-item planning owner, and independent architecture reviewer`
- Tags: `harness, prehook, posthook, lifecycle, github, issue, pull-request, receipt, provider-adapter`
- Last reviewed: `2026-08-13`
- Review cadence: `on contract, provider lifecycle, or promotion change`
- Content revision: `Phase 30 revision 3 candidate`
- Projection profile ref: `knowledge-projection:harness-pre-post-hook-management/v1`

## Summary

This project expresses repeatable checks around engineering lifecycle boundaries
as provider-neutral `PreHook` and `PostHook` bindings. A pre hook evaluates
readiness before an effect. A post hook validates or reconciles the result and
may fence a successor, but cannot retroactively prevent or undo the effect. The
current GitHub planning hook set is report-only and does not install command
hooks in Codex, Claude, GitHub Actions, or another runtime. Each invocation uses
`harness-hook-receipt/v1`; no provider runtime adapter is currently selected.

## Scope And Applicability

Apply this page when designing or operating a hook around knowledge
composition/publication, GitHub provider mutation, execution activation,
integration, or phase transition. It covers the project contract, eight current
GitHub planning bindings, evidence receipts, failure handling, and promotion.
It excludes provider adapter implementation, automatic source mutation, merge,
deployment, permission widening, and production activation.

## Composition Purpose

- Objective: apply reusable lifecycle-hook research to the GitHub work-item
  standardization plan without importing provider-specific authority semantics.
- Intended consumers and use: harness owners define contracts; planning owners
  select bindings; operators produce receipts; reviewers verify timing and
  authority; provider owners decide later adapter promotion.
- Target refs and revisions: Phase 30 revision 3, planned Phase 40 revision 3,
  GitHub issue-planning loop version 4, and PR #75 candidate.
- Risk class and failure concerns: high; false readiness, post-effect rollback
  claims, hidden provider activation, stale evidence, and duplicated effects.
- Context budget: this page, the source-analysis claim set, hook contract,
  project manifest, and exact phase contract.
- Work kind and phase: architecture, repository enforcement, and shadow-pilot
  preparation.
- Required consumer capabilities: source read, exact-revision validation,
  provider read-back for provider boundaries, and independent review.

## Projection Binding

- Record kind: `knowledge-projection/v1` reusable profile.
- Projection identity and revision policy:
  `knowledge-projection:harness-pre-post-hook-management/v1`; refresh on any
  source claim, contract, manifest, or selected phase revision change.
- Authority policy and governing scope: engineering operating model and hook
  contract; `claim:harness-hook:authority-separate` is non-overridable by a hook.
- Source snapshots: `knowledge:source:harness-lifecycle-hook-models`, observed
  2026-08-13, plus repository owner documents at the candidate tree.
- Phase view: normalized components, project timing model, binding matrix,
  receipt, promotion boundary, and risks.
- Integrity evidence: bind source-analysis content digest, hook-set digest,
  selected phase digest, and candidate tree when instantiated.

## Knowledge Claims

| Claim ID                  | Origin              | Epistemic kind   | Project roles            | Source authority                             | Normativity | Lifecycle/freshness | Overrideability | Statement                                                                                                                              | Confidence | Source/input refs                                      |
| ------------------------- | ------------------- | ---------------- | ------------------------ | -------------------------------------------- | ----------- | ------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------ |
| `hook.timing.pre`         | derived             | procedure        | operator, validator      | reusable source analysis plus owner contract | normative   | current             | owner-only      | A PreHook runs before the named boundary and can only use its declared outcome and authority.                                          | high       | `claim:harness-hook:pre-post-asymmetry`, hook contract |
| `hook.timing.post`        | derived             | procedure        | operator, validator      | reusable source analysis plus owner contract | normative   | current             | prohibited      | A PostHook observes an attempted effect and cannot prove rollback, prevention, or rewrite of that effect.                              | high       | `claim:harness-hook:pre-post-asymmetry`, hook contract |
| `hook.order.explicit`     | derived             | procedure        | harness owner            | reusable source analysis                     | normative   | current             | owner-only      | Binding order and pair identity are explicit because provider composition order differs.                                               | high       | `claim:harness-hook:ordering-explicit`                 |
| `hook.authority.separate` | owner decision      | decision-context | all consumers            | engineering operating model                  | normative   | current             | prohibited      | Hook execution and receipts do not grant provider write, dispatch, acceptance, merge, deployment, or activation authority.             | high       | `claim:harness-hook:authority-separate`                |
| `hook.github.report-only` | project observation | observation      | planning owner           | hook-set manifest                            | informative | Phase 30 candidate  | owner-only      | The eight GitHub planning bindings are synchronous, side-effect-free, and report-only.                                                 | high       | GitHub work-item hook set                              |
| `hook.adapter.promotion`  | derived             | procedure        | provider owner, reviewer | hook contract and source analysis            | normative   | current             | owner-only      | Runtime loading requires a separate adapter mapping, trust review, capability limits, failure tests, rollback, and promotion decision. | high       | `claim:harness-hook:provider-adapter`                  |

## Sources And Provenance

- [`knowledge:source:harness-lifecycle-hook-models`](../../../artifacts/knowledge/sources/harness-lifecycle-hook-models.md), source comparison observed 2026-08-13.
- [Harness PreHook/PostHook Contract](../../../artifacts/loop-architecture/package/harness-engineering/references/harness-pre-post-hook-contract.md), project owner contract.
- [GitHub work-item hook set](../../../artifacts/agent-loop/operation/github-issue-planning/hooks/github-work-item-hook-set.json), current project bindings.
- [Engineering Operating Model](../../architecture/engineering-operating-model.md), authority and promotion boundary.
- [GitHub Issue Planning And Handoff](../../operations/github-issue-operations.md), consuming operation.

External source details, limitations, and observation dates remain in the
reusable source-analysis page rather than being duplicated here.

## Reusable Knowledge Inputs

- `knowledge:source:harness-lifecycle-hook-models`, all five claims, content
  revision `official source comparison observed 2026-08-13`.
- Selected claims: normalized components, pre/post asymmetry, explicit order,
  authority separation, and provider-adapter boundary.
- Excluded candidates: blog summaries, unofficial hook lists, and provider
  behavior without an official reference or project owner contract.

## Selection And Transformation

Official lifecycle references were compared by component, timing, order,
control, and limitations. Provider spellings were normalized into one
project-neutral contract. The GitHub planning lifecycle was then decomposed at
four pre-effect and four post-effect boundaries and bound to existing protocol
documents. No command, HTTP, MCP, CI, or provider configuration was generated.
The transformation is intentionally lossy: only portable semantics and explicit
incompatibilities are retained.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: repository harness architecture review; independent PR review
  and Phase 40 pilot remain outstanding.
- Method: source comparison, schema/checker tests, strict manifest validation,
  link/reference fitness, phase-plan validation, and full repository fitness.
- Residual uncertainty: no project provider adapter has been selected or tested
  against a real hook runtime.

## Evaluation And Feedback

The candidate passes when every binding resolves a local handler, pre and post
roles remain asymmetric, report-only bindings have no side effects, order and
failure behavior are explicit, and receipts can be reconstructed without
sensitive content. Phase 40 must measure missed triggers, false holds, timeout
behavior, duplicate suppression, operator load, and post-effect drift before an
owner accepts, narrows, rejects, or defers adoption.

The [GitHub shadow pilot protocol](../../../artifacts/agent-loop/operation/github-issue-planning/references/github-shadow-pilot-protocol.md)
turns those measures into `github-shadow-pilot-record/v1`. Its checker keeps
evidence validity separate from executability and completion: the current
pre-entry record is valid evidence but cannot open Phase 40 while PR #75 is an
unreviewed, unmerged candidate.

## Execution-context Boundary

Harness and planning operators may derive `execution-context/v1` from this
projection only after binding its exact digest and the active phase/hook-set
digests. They may omit the long external comparison but must retain timing,
authority, failure, side-effect, receipt, and invalidation claims. Invocation
receipts belong in the canonical runtime evidence boundary or sanitized issue/PR
evidence, not this reusable page. Prompts, credentials, unredacted output, and
mutable terminal/worktree handles must never be persisted here.

## Relationships

- Parent architecture: [Engineering Operating Model](../../architecture/engineering-operating-model.md)
- Reusable source: [`knowledge:source:harness-lifecycle-hook-models`](../../../artifacts/knowledge/sources/harness-lifecycle-hook-models.md)
- Contract: [Harness PreHook/PostHook Contract](../../../artifacts/loop-architecture/package/harness-engineering/references/harness-pre-post-hook-contract.md)
- Consumer: [GitHub issue-planning loop](../../../artifacts/agent-loop/operation/github-issue-planning/github-issue-planning-governance-structure.md)
- Plan: [Phase 30](../../plan/github-work-item-standardization/phases/30-repository-enforcement-and-migration.md) and [Phase 40](../../plan/github-work-item-standardization/phases/40-shadow-pilot-and-promotion.md)
- Report: [GitHub standardization harness-hook implementation report](../../report/github-work-item-standardization-harness-hooks.md)
- Pre-entry report: [GitHub work-item shadow pilot pre-entry](../../report/github-work-item-shadow-pilot-pre-entry.md)
- Work items: issue #77 and PR #75.

## Retrieval Cues

`PreHook`, `PostHook`, `harness hook`, `lifecycle hook`, `hook receipt`, `hook
matcher`, `hook order`, `provider adapter`, `Codex hook`, `Claude hook`, `GitHub
issue planning hook`, `post-effect reconciliation`.

## Unknowns And Conflicts

- The eventual provider adapter, command allowlist, timeout budget, sandbox,
  and trust policy are intentionally unselected.
- A report-only `hold` is a recommendation/fence in the consuming operation;
  it is not proof that an external provider prevented a write.
- Provider-native hook ordering may conflict with project order and must be
  resolved in an adapter rather than silently inferred.

## Invalidation And Refresh

Refresh when the reusable source analysis, hook contract/schema/checker,
GitHub hook set, active phase revision, engineering authority model, or a cited
provider lifecycle changes. The harness owner owns contract refresh; the
planning owner owns binding refresh. A stale page may support history only and
must not drive activation.

## Non-Authority Boundary

This page cannot install or invoke a runtime hook, mutate provider or source
state, approve permissions, dispatch a worker, accept a contribution, merge a
pull request, activate a workflow, or promote report-only evidence.

## Change History

- 2026-08-13: Added the source-backed project hook model, eight-binding
  composition, receipt rules, and provider-adapter promotion boundary.
