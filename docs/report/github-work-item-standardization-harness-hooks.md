# GitHub Work-Item Standardization Harness-Hook Report

## Report Identity

- Work: issue #77 / PR #75, Phase 30 revision 2
- Date: 2026-08-13
- Status: repository candidate implemented; independent review and Phase 40
  shadow pilot remain
- Control strength: report-only
- Runtime provider adapter: not selected or activated

## Requirement And Baseline

The GitHub standardization work already separated category labels from typed
Fields, established executable issue/PR handoffs, migrated provider metadata,
and used operational “hook” documents as repeatable report-only checkpoints.
The added requirement was to make lifecycle timing explicit so harness
engineering can consistently manage actions before and after knowledge,
provider, execution, integration, and phase boundaries.

The baseline had useful protocols but no shared `PreHook`/`PostHook` vocabulary,
portable manifest, deterministic binding checker, timing-asymmetry rule, or
provider-adapter promotion boundary. Directly enabling a provider hook would
have mixed repository architecture with runtime trust and mutation authority.

## Source Research

Five official component models were captured in
[`knowledge:source:harness-lifecycle-hook-models`](../../artifacts/knowledge/sources/harness-lifecycle-hook-models.md):

| System            | Useful expression                                                                   | Project conclusion                                                                     |
| ----------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| OpenAI Codex      | event, matcher group, command handler, trust/config layers, pre/post tool semantics | keep provider event mapping in an adapter; preserve post-effect non-rollback semantics |
| OpenAI Agents SDK | run-level and agent-level start/end callbacks                                       | scope is part of a binding, not inferred from timing alone                             |
| Claude Code       | event-specific matchers, handler types, outputs, exit and timeout behavior          | declare decision/failure behavior per binding                                          |
| LangChain         | before/after/wrap middleware with forward, reverse, and nested ordering             | make ordering explicit and test it                                                     |
| GitHub Actions    | conditional pre/main/post setup and cleanup entrypoints                             | model setup/cleanup context differences without treating CI as agent authority         |

The normalized component set is: lifecycle boundary, timing, selection rule,
handler, input/output contracts, order/pair, failure/timeout, side-effect
policy, idempotency, authority/trust, and receipt.

## Architecture Decision

`PreHook` and `PostHook` are timing roles applied to existing project
protocols. A pre hook runs before a declared boundary and can recommend a
bounded outcome while the effect can still be withheld by the actual owner. A
post hook runs after an attempted effect; it can validate, reconcile, contain,
or fence a successor but cannot claim rollback, prevention, or rewrite.

The source-of-truth contract, JSON schema, deterministic checker, tests, and
generic pre/post archetypes live in the harness-engineering package. Project
loops own only their binding manifests. Runtime adapters are separate artifacts
that require trust review, capability limits, failure tests, rollback, and a
positive promotion decision.

Alternatives rejected for this phase were provider-specific configuration in
the repository, executable shell hooks hidden behind documentation, a single
generic `hook` with no timing asymmetry, and post-hook receipts represented as
rollback proof.

## GitHub Planning Binding Set

The manifest declares eight synchronous report-only bindings:

| Boundary             | PreHook                       | PostHook                          | Purpose                                                                    |
| -------------------- | ----------------------------- | --------------------------------- | -------------------------------------------------------------------------- |
| context composition  | `pre-context-discovery`       | `post-knowledge-publication`      | ground the handoff and verify accepted durable publication                 |
| provider mutation    | `pre-provider-reconciliation` | `post-provider-reconciliation`    | compare requested change to a fresh before/after provider view             |
| execution activation | `pre-execution-readiness`     | none                              | prevent an unready phase from being treated as dispatchable                |
| integration          | `pre-integration-settlement`  | `post-integration-reconciliation` | settle candidate/target/resources and then verify convergence              |
| phase transition     | none                          | `post-phase-acceptance`           | fence successor activation until exact-candidate acceptance and settlement |

All bindings use `sideEffectPolicy: none`, explicit `hold` failure behavior, a
60-second budget, digest-derived idempotency keys, and
`harness-hook-receipt/v1`. The manifest expresses when protocols apply; it does
not invoke them or load them into a provider.

## Delivered Artifacts

- reusable external source analysis and knowledge-index routing;
- project reference composition and this detailed report;
- hook contract, schema, checker, tests, and PreHook/PostHook archetypes;
- GitHub planning hook manifest and loop/skill/protocol integration;
- engineering operating model and agent/issue runbook gates;
- phase-plan revisions for repository enforcement and a later shadow pilot;
- a fail-closed shadow-pilot record/schema/checker, ten regression tests,
  operational protocol, and truthful pre-entry example/report;
- governance fitness that proves required surfaces and validates the manifest.

## Execution And Validation

The isolated worktree remained the only write surface. The candidate is checked
with unit tests for valid, missing-pair, invalid-side-effect, timing-claim,
ordering, and enforced-evidence cases; strict validation of all eight bindings;
knowledge and documentation fitness; loop fitness/link checks; phase-plan
fitness; formatting/diff checks; and repository-wide fitness. Exact commands
and the final commit/tree are recorded in the PR and issue receipts after the
candidate is committed.

## Operational Use

An operator resolves the exact hook set before a lifecycle boundary, evaluates
the trigger, runs or records the referenced protocol within its declared
authority, and emits a digest-bound receipt. A failed or missing required
receipt follows the manifest failure policy. The actual provider writer,
dispatcher, integrator, or decision owner remains separate. After an effect,
the post hook uses fresh evidence and can hold the next transition while drift
is reconciled.

## Phase And Promotion Impact

Phase 30 now owns the research, contract, report-only bindings, documentation,
and deterministic checks as part of its repository candidate. Phase 40 remains
planned and must collect a real report-only issue-to-effect trace with pre/post
receipt order, timing, timeout/failure, duplicate suppression, drift, and
operator-load evidence. Its owner must explicitly accept, narrow, reject, or
defer adoption.

The current pre-entry record is accepted as structurally valid evidence while
projecting `pilotExecutable: false` and `pilotComplete: false`. It names the
unchanged predecessor-review/merge/transition blocker and contains no Phase 40
invocations or selected payload.

Runtime provider activation is not a Phase 30 completion condition. If later
desired, it requires its own bounded adapter plan and authority because project
configuration can execute commands, intercept tools, or affect workflow
continuation.

## Risks And Remaining Work

- PR #75 still requires independent review and integration.
- Phase 40 cannot start until Phase 30 has an accepted transition and all
  repository/provider/worktree resources settle.
- No real provider-hook timeout, sandbox, command allowlist, or ordering
  behavior has been tested because no adapter is selected.
- A report-only hold depends on the consuming operation honoring the fence; it
  is not equivalent to a provider-native block.
- Official provider lifecycle contracts are version-sensitive and trigger a
  knowledge refresh before adapter design.

## Non-Authority Boundary

This report records the implementation and its evidence. It does not select or
activate a provider adapter, grant source/provider/effect authority, accept the
candidate, merge PR #75, advance the selected phase, or approve promotion.
