# Workflow, Loop, And Agent Responsibility Architecture Roadmap

- Plan ID: `workflow-loop-agent-responsibility-architecture`
- Plan status: `active`
- Owner: `loop-architecture-and-project-agent-profile-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Selected base: `2e3058916971951bc979347bcd417186736ff89b`
- Canonical state namespace: `.collab/memory/workflow-loop-agent-responsibility-architecture/`
- Authority effect: `none`

## Objective

Make Workflow, Loop, Agent profile, runtime assignment, validation, acceptance,
integration, and settlement responsibilities independently understandable and
machine-reviewable while preserving current public loop and profile identities.

This roadmap records ordering only. Each linked phase document is an execution
contract. Attempts, workers, retries, blockers, validation, acceptance,
integration, and transition decisions belong in the canonical state namespace,
not in this file.

## Phase Sequence

| Order | Phase                                        | Contract                                                                                        | Plan status |
| ----: | -------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------- |
|    10 | evidence and responsibility boundary         | [10-evidence-and-responsibility-boundary.md](phases/10-evidence-and-responsibility-boundary.md) | selected    |
|    20 | profile contract and conformance             | [20-profile-contract-and-conformance.md](phases/20-profile-contract-and-conformance.md)         | planned     |
|    30 | runtime pilot and control-promotion decision | [30-runtime-pilot-and-control-promotion.md](phases/30-runtime-pilot-and-control-promotion.md)   | planned     |

Only a digest-bound transition record may complete one phase and select its
successor. Source changes or worker completion do not advance this roadmap.

## Architecture Decisions

- Workflow owns control-flow topology, typed handoffs, branching, fan-in, and
  stage gates.
- Loop owns activation, repetition, termination, convergence, recovery,
  settlement, and improvement lifecycle.
- Agent profile owns a reusable bounded responsibility and output contract.
- Runtime assignment owns the exact task, authority intersection,
  capabilities, claims, validator, and expiry.
- Completion, validation, acceptance, integration, settlement, and reusable
  promotion remain separate facts and owner decisions.
- Prompt and knowledge methods have no authority effect.
- New profile and responsibility checks remain report-only until Phase 30
  promotion evidence is independently accepted.

## Plan-wide Invariants

- An active roadmap has exactly one selected phase contract and at most one
  active implementation attempt for that phase revision.
- Every Task binds the exact phase id, revision, and work or retry fingerprint.
- Run-wide Task totals and raw retained-worker counts never substitute for
  phase-bound attempts and per-resource settlement.
- A successor starts only from a digest-bound transition record.
- An unchanged external blocker or closed retry fingerprint creates no
  equivalent new Task.
- Reusable source artifacts never contain mutable runtime state, prompt bodies,
  transcripts, credentials, private reasoning, or provider handles.
- Report-only checkers produce evidence and do not grant runtime authority or
  promote themselves.

## Compatibility

- Keep existing `loop.yaml`, profile ids, output-contract ids, and authority-map
  mappings stable.
- Add fields and checks without changing current runtime interpretation.
- Treat missing profile fields as migration findings during report-only
  adoption, not as implied authority or automatic retirement.
- Keep the project reference page non-authoritative and refresh baseline counts
  before relying on them as current state.

## Roadmap Completion Contract

- every phase has an accepted terminal transition or is explicitly superseded;
- profile and loop definitions pass the accepted contract revision;
- representative loops prove document/runtime parity;
- rollback and grandfathering paths are exercised;
- final worker, integration, and worktree settlement is complete;
- the roadmap status is `completed` and no phase remains selected.

## Global Stop Conditions

- a change would widen runtime authority from a profile, persona, knowledge
  source, prompt, model class, or completion event;
- current profile ids or output contracts require a breaking rename;
- shared-worktree ownership or governing revisions diverge;
- report-only evidence is used as runtime permission;
- the same rejection fingerprint repeats beyond its bounded retry policy;
- independent validation, acceptance ownership, or settlement cannot be shown.

## Publication Boundary

Phase 10 may publish research and responsibility definitions. Phase 20 may
produce a report-only profile/checker candidate after Phase 10 acceptance.
Phase 30 may observe representative runtime pilots and propose a lifecycle
transition, but only an authorized, independently validated decision can change
control strength.
