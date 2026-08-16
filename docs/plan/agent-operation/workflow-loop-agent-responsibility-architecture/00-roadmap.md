# Workflow, Loop, And Agent Responsibility Architecture Roadmap

## Plan Identity

- Plan role: multi-phase roadmap and ordering context
- Owner: loop-architecture and project-agent profile owners
- Selected baseline: `2e3058916971951bc979347bcd417186736ff89b`
- Authority effect: none
- Runtime-state boundary: `.collab/memory/**`

This roadmap orders the work. Each executable phase has its own contract under
`phases/`; this file is not a phase checklist, current status board, dispatch
record, acceptance decision, or promotion authority.

## Outcome

Make Workflow, Loop, Agent profile, runtime assignment, validation, acceptance,
integration, and settlement responsibilities independently understandable and
machine-reviewable while preserving current public loop and profile identities.

## Phase Order

1. [Phase 1 — evidence and responsibility boundary](phases/10-evidence-and-responsibility-boundary.md)
2. [Phase 2 — profile contract and conformance](phases/20-profile-contract-and-conformance.md)
3. [Phase 3 — runtime pilot and control promotion](phases/30-runtime-pilot-and-control-promotion.md)

Only a digest-bound runtime transition record may select or advance a phase.
Plan prose and worker completion do not advance this roadmap.

## Architecture Decisions

- Workflow owns control-flow topology and typed handoffs.
- Loop owns repetition, termination, convergence, recovery, settlement, and
  improvement lifecycle.
- Agent profile owns a reusable bounded responsibility and output contract.
- Runtime assignment owns exact task, authority intersection, capabilities,
  claims, validator, and expiry.
- Acceptance and integration remain separate owner decisions.
- New checks remain report-only until Phase 3 promotion evidence is accepted.

## Compatibility

- Keep existing `loop.yaml`, profile ids, output-contract ids, and authority-map
  mappings stable.
- Add fields and checks without changing runtime interpretation.
- Treat missing profile fields as migration findings during report-only
  adoption, not as implied authority or automatic retirement.

## Roadmap Completion Contract

- every phase has an accepted terminal transition or is explicitly superseded;
- profile and loop definitions pass the promoted contract revision;
- at least representative loops prove document/runtime parity;
- rollback and grandfathering paths are tested;
- no phase remains selected after final settlement.

## Global Stop Conditions

- a change would widen runtime authority from a profile or prompt;
- current profile ids or output contracts require a breaking rename;
- shared-worktree ownership or governing revisions diverge;
- report-only evidence is used as runtime permission;
- the same rejection fingerprint repeats beyond its bounded retry policy.
