# Six-Mode Transition Governance Roadmap

- Plan ID: `six-mode-transition-governance`
- Plan status: `active`
- Owner: `six-mode-transition-contract-owner`
- Selected branch: `agent/six-mode-transition-governance`
- Canonical state namespace: `.collab/memory/six-mode-transition-governance/`
- Evidence strategy: `digest-bound report-only transition packets outside mutable plan documents`

## Objective

Make mode transition and promotion across the six AI execution operating
shapes explicit, deterministic and revision-fenced without treating a mode as
authority, deployment stage, release rollout or control strength.

This roadmap is a bounded corrective successor to the existing six-mode
catalog. It does not select or rewrite the historical six-mode engineering
roadmap, activate a runtime adapter, perform session control, deploy software,
define canary operation, or grant enforcement authority.

## Selected Slice

The only selected execution contract is
[Phase 1: Transition Contract And Deterministic Evaluation](./phases/phase-1-transition-contract-and-deterministic-evaluation.md).

The phase may produce a report-only contract candidate, knowledge and project
documentation, schemas, fixtures, checker and tests. It remains selected until
an independent reviewer accepts the exact candidate or the work is replanned.

## Ordering

1. Freeze the six-mode catalogs and current branch/tree as the correction
   baseline.
2. Reconcile state-machine, policy-decision, revision-fence and
   intended/observed-state evidence with local owner documents.
3. Implement and integrate the report-only transition contract.
4. Validate every canonical primary-ladder path and session branch.
5. Freeze a candidate for independent review; do not self-grant acceptance or
   runtime authority.

## Global Constraints

- One serialized writer owns the selected semantic domain.
- `transitionTargets` remain reassessment candidates; executable paths are
  evaluated by the new transition contract.
- Promotion records every adjacent primary-ladder boundary.
- `session_control` remains an orthogonal suspend/resume branch.
- Classification, policy decision, effect authority and observation remain
  separate.
- Mutable state and provider selectors remain outside `docs/plan/**`.
- No deployment, rollout, canary, production exposure or product runtime is in
  scope. Separately authorized PR delivery transports the report-only candidate;
  it does not grant acceptance, merge authority or a runtime effect.

## Completion Boundary

The roadmap stays active while the selected phase awaits independent review.
Completion requires an exact candidate/tree, focused and repository validation,
independent acceptance, resource settlement and a digest-bound final transition
that leaves no selected phase. Automated checks alone do not complete it.

## Phase Index

- [phase-1-transition-contract-and-deterministic-evaluation.md](./phases/phase-1-transition-contract-and-deterministic-evaluation.md)
