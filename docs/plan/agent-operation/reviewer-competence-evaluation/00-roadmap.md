# Reviewer Competence Evaluation Roadmap

Document role: `selected_multi_phase_plan`.

## Objective

Replace profile-based assumptions with a source-backed, scope-aware and
digest-bound evaluation of whether a particular agent runtime can perform the
safety or architecture review required by an exact candidate. Feed the result
to the separate eligibility issuer without creating issuer or governance
authority.

## Scope

Included: source analysis, lens goals, impact selection, competence dimensions,
freshness/invalidation, reusable agent-profile bindings, provider-neutral POC,
deterministic tests and current Phase 5 readiness analysis.

Excluded: six-mode transitions, canary/release deployment, control activation,
`apps/components/core-domain/agent-runtime`, external policy adoption,
eligibility issuance, review verdicts and governance risk acceptance.

## Ordered Phases

1. [Phase 0 — Source and competence model](phases/phase-0-source-and-competence-model.md)
2. [Phase 1 — Contract, profile, and checker POC](phases/phase-1-contract-profile-checker-poc.md)
3. [Phase 2 — Exact-candidate evaluation and Phase 5 handoff](phases/phase-2-exact-candidate-evaluation-handoff.md)

Each phase owns an execution contract. Mutable run state and receipts belong
under `.collab/memory/**` and `.collab/artifacts/**`, not in this roadmap.

## System Invariants

- profile, model name, worker completion and checker success grant no authority;
- safety and architecture are separate lenses with non-compensatory hard gates;
- competence is bound to exact subject, policy, catalog, knowledge projection,
  runtime identity and assignment;
- model judgment selects context and explains scenarios; deterministic code
  enforces minimum coverage, binding, freshness and conflict stops;
- no prompt body, transcript, secret, provider handle or private reasoning is
  committed;
- an eligible reviewer receipt remains a distinct successor decision.

## Validation Ladder

Run package unit tests and example CLI checks first, then knowledge fitness,
loop registry checks, format checks for touched files and repository fitness.
Record exact commands and outcomes in the settled run artifact.
