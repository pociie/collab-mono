# Six-Mode Prompt Routing And Agent Architecture Roadmap

- Plan ID: `six-mode-prompt-routing-agent-architecture`
- Plan status: `active`
- Owner: `six-mode-routing-and-agent-architecture-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Selected base: `a0e017ada9b394e244872f3674f4a65e10e5bcc2`
- Canonical state namespace: `.collab/memory/six-mode-prompt-routing-agent-architecture/`
- Authority effect: `none`
- Runtime-integration hold: `owner-directed; Phase 20 remains planned and must not execute without a new explicit release after Phase 10 acceptance`

## Objective

Make every prompt ingress produce one evidence-bound six-mode routing assessment,
then select the smallest compatible agent architecture without allowing mode,
pattern, prompt, metric, reviewer output, or lifecycle status to grant effect
authority. Preserve the current effective route while report-only evidence is
calibrated, and promote stronger behavior only through a separately accepted
control transition.

This roadmap replaces the older six-mode planning documents as the selected
execution plan for this objective. Those documents remain planning history and
source evidence. Each phase below has its own execution contract; mutable
attempts, routing records, workers, reviews, and transition state stay under the
canonical state namespace.

## Phase Sequence

| Order | Phase                                      | Contract                                                                                                    | Plan status |
| ----: | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ----------- |
|    10 | current-state and contract alignment       | [10-current-state-and-contract-alignment.md](phases/10-current-state-and-contract-alignment.md)             | selected    |
|    20 | per-prompt report-only shadow integration  | [20-per-prompt-report-only-shadow-integration.md](phases/20-per-prompt-report-only-shadow-integration.md)   | planned     |
|    30 | calibration and control-promotion decision | [30-calibration-and-control-promotion-decision.md](phases/30-calibration-and-control-promotion-decision.md) | planned     |

Only a digest-bound transition record may complete a phase or select its
successor. Source creation, tests, review recommendations, or worker completion
do not advance this roadmap.

The owner direction recorded on `2026-08-17` keeps Phase 20 runtime integration
on hold. Phase 10 may produce, validate, and accept an immutable candidate, but
it must remain `accepted` rather than `completed` while the hold is active. A
later explicit release must complete Phase 10 and make the exact Phase 20
revision `ready` in the same governing transition; until then Phase 20 remains
`planned` and unselected.

## Architecture Decisions

- Conversation owns linguistic intent and current route compatibility; Agent
  Runtime owns structural six-mode selection, blockers, reassessment, and the
  effective execution envelope.
- Chat Gateway owns ingress translation and report-only invocation, not a second
  mode policy.
- Mode is selected before architecture. A direct response may select no agent
  architecture; it must not be mislabeled as a pipeline.
- Authority, phase admission, workspace ownership, effect approval, validation,
  acceptance, integration, and settlement remain separate decisions.
- The common routing policy and low-cardinality metric catalog own reusable
  vocabulary. High-cardinality request and execution refs remain in private
  trace evidence and are never metric dimensions.
- Agent-backed review reuses common workflow patterns, but its `reviewMode` is
  distinct from the six-mode `executionMode`.
- The effective legacy prompt route remains unchanged through Phase 20.

## Plan-Wide Invariants

- Every prompt is assessed exactly once at each material objective revision or
  emits one typed unavailable result; failure never silently becomes
  `communication` evidence.
- Every required routing dimension is present, unknown, or conflicting with a
  source and freshness statement.
- All six mode candidates and all applicable architecture candidates receive a
  selected, eligible, incomplete, or rejected disposition.
- Non-compensatory blockers cannot be overridden by a score, confidence value,
  model choice, reviewer count, urgency, or prior successful run.
- A routing assessment has `authorityEffect: none` and cannot admit execution.
- `loop` and `orchestration` inherit bounded target, writer, authority, checkpoint,
  validation, and settlement requirements rather than replacing them.
- Session control never inherits workspace, source, integration, or external
  authority from a selected session.
- Pattern states remain selected, activated, completed, accepted, and converged;
  accepted-outcome metrics require exact joins.
- Prompt bodies, transcripts, private reasoning, secrets, credentials, and
  provider handles remain outside tracked artifacts and metric dimensions.

## Completion Contract

- root instruction routing, common contracts, project reference, source runtime,
  and observability agree on the six modes and six common patterns;
- the real prompt ingress invokes one full structural assessment without changing
  the effective legacy route during report-only operation;
- all six modes, coordinator-only behavior, all six patterns, missing context,
  mixed intent, reassessment, and rollback have representative fixtures;
- routing evidence joins to validation, acceptance, delivery, and settlement
  without collapsing lifecycle states;
- false-positive, false-negative, unavailable, operator-burden, cost, and
  recovery evidence support an explicit retain, revise, reject, or bounded
  promotion decision;
- all phase and worktree resources settle and no phase remains selected.

## Global Stop Conditions

- a mode, pattern, prompt, metric, model, reviewer, or report-only checker would
  grant or widen authority;
- the effective route changes before Phase 30 authorization;
- a required fact or non-compensatory blocker is hidden by fallback;
- current dirty ownership, exact candidate identity, reviewer independence, or
  accepted-outcome joins are unknown;
- a repeated rejected fingerprint exceeds the phase retry policy;
- source, privacy, compatibility, or lifecycle evidence cannot be reconciled.

## Publication Boundary

Phase 10 may publish the current roadmap, routing reference, root instruction,
metric vocabulary, and corrected report-only agent-review contract. Phase 20 may
add a fail-open, report-only runtime assessment and private observation adapter.
Phase 30 may recommend a control disposition. Only an independently accepted
assurance/control transition may change the effective route or enforcement.
