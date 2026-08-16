# Assurance Authority Transition Operation Roadmap

Document role: `selected_multi_phase_plan`.

## Objective

Convert the remaining reviewer-eligibility, policy-owner, issuer-delegation,
independent-review, governance-risk and integration/activation gaps into one
ordered, report-only admission model without inventing external authority or
collapsing distinct decisions.

## Scope

Included: official-source research, local representation-gap analysis, reusable
knowledge, a closed provider-neutral schema, pure deterministic evaluation,
synthetic positive/negative fixtures, actual-candidate report-only assessment,
validation and worktree settlement.

Excluded: six-mode work, canary/deployment rollout,
`apps/components/core-domain/agent-runtime`, external policy adoption, identity
provider setup, actual eligibility issuance, actual risk acceptance, Git
integration, provider mutation and control activation.

## Ordered Phases

1. [Phase 0 — Authority and evidence model](phases/phase-0-authority-and-evidence-model.md)
2. [Phase 1 — Deterministic transition admission contract](phases/phase-1-deterministic-transition-admission-contract.md)
3. [Phase 2 — Current-candidate report-only assessment](phases/phase-2-current-candidate-report-only-assessment.md)
4. [Phase 3 — Validation and settlement](phases/phase-3-validation-and-settlement.md)

Every phase has its own execution contract. Mutable phase state belongs under
`.collab/memory/**`; sanitized immutable assessment evidence may be stored under
`.collab/artifacts/assurance-authority-transition-operation/**` only after the
corresponding candidate is committed.

## Invariants

- Qualification, policy approval, delegation, eligibility, review acceptance,
  risk acceptance and effects are non-compensable predecessor decisions.
- A policy digest or signature does not prove policy ownership or delegation.
- Owner-to-issuer delegation can narrow but never widen policy scope.
- Eligibility delegation does not grant governance, integration or activation
  authority.
- Integration and activation are separate effect kinds with separate owners,
  evidence and post-effect reconciliation.
- The checker always returns `authorityEffect: none` and never performs an
  effect.
- Actual missing external facts remain explicit wake conditions.

## Validation Ladder

Run schema compilation, focused unit/CLI tests, loop-architecture checks,
knowledge/link formatting checks when available, repository fitness, Git
snapshot verification and worktree settlement.
