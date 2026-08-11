# Phase 1G Execution-Mode Reassessment Readiness

## Decision Identity

- Status: `blocked_pending_phase1f_lifecycle_reconciliation`
- Readiness contract: `plan-execution-readiness/v2`
- Candidate id: `phase1g-execution-mode-reassessment-policy`
- Work order:
  [Phase 1G Execution-Mode Reassessment Policy](../work-orders/phase-1g-execution-mode-reassessment-policy.md)
- Governing decision:
  [Six-Mode Consistent Escalation Restart](../decisions/six-mode-consistent-escalation-restart.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Execution profile digest:
  `sha256:c0104282b45aa802d9dbea9407de03ceeaab58e628919feaaaa776021f20ceec`
- Profile instance: `issue42.phase1g`; overrides: `none`
- Clean child implementation base: `none`; create only at the exact immutable
  Phase 1F delivery commit after shared-barrel claim release
- Fresh immutable candidate revision: `none`
- Required evidence tier: `E4`
- Implementation authority: `none`

## Lifecycle Dependency Gate

The prior Phase 1G E4 result is `NARROWED` because Orca task completion refs do
not align with the canonical Phase 1F lifecycle ledger. The policy candidate
itself is not activated or rejected by that result. Recovery is governed by
[Phase 1F Lifecycle Ledger Reconciliation And Delivery](../work-orders/phase-1f-lifecycle-ledger-reconciliation-and-delivery.md).

Keep every Phase 1G assignment, claim, source write, and dispatch blocked until
all of the following exist at one immutable revision:

- canonical Phase 1F delivery/commit reconciliation events;
- current exact-path verification claim release;
- rebuilt projection matching the canonical event offset and revision;
- source-controlled Phase 1F delivery checkpoint;
- explicit residual code for any unprovable historical claim;
- fresh independent Phase 1G E4 result `ACCEPTED`.

Task completion, source commit, or projection rebuild alone cannot satisfy this
gate. No runtime record may contain a free-form Reason or chain-of-thought.

## Profile Instance Closure

- Exact prefixes are `issue42.phase1g.composition`,
  `issue42.phase1g.binding`, `issue42.phase1g.assignment`,
  `issue42.phase1g.capsule`, `issue42.phase1g.a2a`,
  `issue42.phase1g.handoff`, `issue42.phase1g.claim`,
  `issue42.phase1g.checkpoint`, `issue42.phase1g.metric`,
  `issue42.phase1g.recovery`, and `issue42.phase1g.delivery`; the exact
  composition ref is
  `issue42.phase1g.composition.pipeline-generator-validator-v1`.
- Binding, assignment, and capsule role suffixes are exactly
  `context-curator`, `generator`, `validator`, and `integration-owner`. Their
  profile refs are `artifacts/agents/agent-operation/agents/context-curator.yaml`,
  `artifacts/agents/engineering/agents/bounded-source-implementer.yaml`,
  `artifacts/agents/engineering/agents/quality-reviewer.yaml`, and
  `artifacts/agents/engineering/agents/bounded-integration-owner.yaml`.
- Baselines remain the accepted profile/digest, Phase 1B operating-shape
  delivery, Phase 1F readiness/delivery chain, and accepted validation ladder.
  Overrides are exactly `none`.
- The immutable documentation publication revision, exact Phase 1F delivery
  commit/clean-child base, fresh candidate revision, and derived live instance
  refs remain `pending`; no assignment, claim, source write, or authority
  exists before activation.

## Closed Unresolved Closure

The work order freezes first-match precedence and never unions later kinds:

| Precedence | Exact `policyCode`                   | Exact `missingContextKinds`              |
| ---------- | ------------------------------------ | ---------------------------------------- |
| 1          | `session_context_required`           | `['session_context']`                    |
| 2          | `session_terminal`                   | `['session_nonterminal']`                |
| 3          | `session_resume_checkpoint_required` | `['session_resume_checkpoint']`          |
| 4          | `session_resume_target_required`     | `['session_resume_target']`              |
| 5          | `operating_shape_unresolved`         | exact sorted/deduplicated upstream kinds |

Missing session context precedes lifecycle; terminal then precedes action,
checkpoint, target, and upstream unresolved state. Missing explicit resume
checkpoint precedes missing resume target, while upstream unresolved preserves
only upstream `OperatingShapeMissingContextKind` members. Malformed material
throws before this table.

## Candidate Decision

Phase 1G may add only a private pure-domain reassessment policy, its private
barrel export, and one focused test. It separates direct initial selection from
adjacent active-run promotion and explicit session-control entry/resume. It
does not consume or grant capability, authority, budget, cancellation,
provider/model, workspace, tool, dispatch, commit, or lifecycle decisions.
Its unresolved variant preserves or derives only bounded missing-context kinds;
owner-sourced required-action refs belong to the later application
transition-readiness result. Resume uses a distinct `resumeTargetMode` and
forbids ordinary `observedTargetMode`/`nextMode` fields.

The current working tree is not an eligible implementation base because it
contains unrelated `runtime-context-discovery` work. A future integration
owner must publish the documentation from a clean immutable base, record exact
digests, and obtain fresh independent E4 before any assignment, claim, source
write, integration, or commit.

## Exact Proposed Scope

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/execution-mode-reassessment-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-execution-mode-reassessment-policy.test.ts
```

All public, application, adapter, composition, persistence, schema, catalog,
fixture, Gateway, Conversation, socket, CLI, and UI paths are read-only.

## Preflight And Evidence Strategy

- Active slice: documentation publication only; source activation is pending.
- Baseline: future clean immutable revision, never the current mixed worktree.
- Context: Phase 1B operating-shape delivery, Phase 1F delivery ordering,
  catalog v1 incompatibility, and Gateway legacy reachability are explicit.
- Tool readiness: Prettier, loop-link checker, AI execution contract checker,
  routing corpus/parity, package-scoped tests/typecheck, root typecheck, and
  fitness.
- Evidence: exact document/source digests, independent E4 verdict, focused
  tests, package validation, retained activation blockers, and no-effect proof.
- Privacy evidence: forbidden reasoning/content-key rejection, no rejected
  value echo, exact policy projection, and localized policy-code rendering
  without canonical write-back; recorder proof remains deferred to R6.
- Completion: exact allowlist accepted, generator/validator separated, checks
  pass, integration changes no content, unrelated work excluded, and delivery
  records zero runtime/authority effect.

## Fresh E4 Contract

A fresh independent validator reviews the committed publication and returns `ACCEPTED`,
`NARROWED`, or `REJECTED`. It verifies the exact input/output contract, initial
versus reassessment rules, session terminal/resume rules, adjacent primary
promotion, the exact discriminated-union field presence rules, unresolved
preservation without invented action refs, catalog v1 blocker, exact three paths,
adversarial value safety, validation ladder, independent roles, and zero
runtime/authority effect.

E4 may authorize only the explicit activation checkpoint. It does not itself
create a claim or permit an implicit write.

The complete focused, package, Gateway, contract, corpus/parity, loop, root
typecheck, and fitness commands are frozen in the restart decision. They run
only from the clean child base; broad results from the present mixed worktree
cannot satisfy this gate.

## Stop Or Narrow

Stop or narrow on a dirty or stale base, missing digest, unclear field
presence, non-adjacent promotion, implicit/terminal resume, capability or
budget coupling, catalog parity claim, legacy route called an effective mode,
free-form reason, fourth path, public/runtime effect, dependent validation, or
failed checks.
