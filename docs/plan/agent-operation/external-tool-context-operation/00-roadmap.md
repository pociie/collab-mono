# External Tool Context Operation Roadmap

## Purpose

Operate Orca, Git, and GitHub as external tools using reusable, version-aware
knowledge and project-specific context. Make missing owner documentation,
capability variance, exact target selection, authority, privacy, fallback, and
post-effect reconciliation visible before a tool action.

This roadmap supersedes the product-source target-selection plan for the
current consumer scope. It does not delete or complete the product
implementation track; that track remains inactive unless explicitly selected.

## Operating Decision

- Scope: consumer-side CLI, MCP, connected-app, provider-API, and local Git
  operation inside Collab-mono.
- Non-scope: changing, building, deploying, or reverse-engineering Orca,
  GitHub, Git, or their product internals.
- Portable evidence: reusable tool profiles, project reference, and
  `external-tool-context/v1`.
- Runtime-only evidence: credentials, exact local paths, mutable handles,
  provider revisions, idempotency material, and raw pre/post receipts.
- Authority effect: none; existing work, source-control, delivery, worktree,
  runtime, and human gates continue to own effects.

## Phase Order

| Order | Phase                                                                                                                     | Outcome                                                                       | Successor gate                                              |
| ----- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1     | [Phase 1: capability knowledge and gap taxonomy](phases/10-capability-knowledge-and-gap-taxonomy.md)                      | current Orca/Git/GitHub profiles and reusable missing-information procedure   | indexed knowledge passes fitness and sources are reconciled |
| 2     | [Phase 2: portable context contract and project composition](phases/20-portable-tool-context-contract-and-composition.md) | schema, checker, adversarial tests, example, project reference                | checker/test/reference fitness pass at exact candidate tree |
| 3     | [Phase 3: pre-route adoption and bounded verification](phases/30-pre-route-adoption-and-bounded-verification.md)          | workflow/hook routing, bounded pilot evidence, limitations and feedback route | adopted/revise/blocked decision with settled evidence       |

Only one phase may be selected in mutable runtime state. This roadmap records
ordering, not current execution state. Phase status, transition digests,
worker/resource settlement, and retry fingerprints belong outside
`docs/plan/**`.

## Cross-Phase Invariants

1. Capability availability, project authority, exact target, and successful
   outcome are separate facts.
2. Product source is not an entry gate for public-surface consumption.
3. Missing official information becomes a gap with searched evidence, owner,
   risk, disposition, refresh trigger, and blocking state.
4. Portable context contains no credentials, absolute local paths, mutable
   terminal/runtime handles, raw provider output, or replayable approvals.
5. Orca lineage does not choose Git base; Git state does not choose GitHub PR;
   GitHub merge/check state does not settle Orca or local resources.
6. A verify-act-reread sequence is not described as atomic. Uncertain effects
   are reread before retry and remain unknown when reconciliation fails.
7. A tool or context record cannot widen the selected objective or effect
   authority.

## Completion Contract

The plan is complete when all phase contracts are accepted at exact digests,
the external-tool context checker and tests pass, reusable/reference indexes
resolve the new pages, the agent workflow and knowledge hook route material
external-tool use through the contract, and the final report maps every stated
problem to implementation and residual limitation.

Completion does not mean product-runtime enforcement, atomic Orca dispatch,
durable external acknowledgement, GitHub permission, or automatic external
mutation. Those require separate owner-selected work.

## Rollback And Replan

Rollback removes the pre-route selection from active use while preserving the
profiles, gap records, fixtures, validation evidence, and report history. Do
not delete or falsify observations. Replan after a contract/profile/source
digest changes, a checker false-positive/negative is found, or the same
capability gap blocks two equivalent attempts. A changed product objective
selects a new plan rather than silently widening this one.
