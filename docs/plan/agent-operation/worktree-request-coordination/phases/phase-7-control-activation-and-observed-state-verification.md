# Phase 7 — Control Activation And Observed-State Verification

Document role: `phase_execution_contract`.

Durable state: `pending-governance-acceptance`.

## Entry Gate

- Phase 6 accepted the exact candidate and permitted the requested profile.
- The separate activation roadmap is selected through a digest-bound transition.
- Activation operator and observer identities are explicit; the observer does
  not infer state from the operator's request or installation receipt.
- The adapter capability, target and current installed-state observation are
  fresh.
- Rollback plan, triggers, owner and evidence locations are explicit.

## Owned Scope

- record desired state referencing the accepted governance decision;
- request installation through a separately owned adapter boundary;
- record adapter revision, capability evidence and installation receipt;
- collect a fresh effective-state observation through the selected observer;
- compare desired, installed and observed profiles for exact convergence;
- contain or roll back on stronger, stale, unknown or divergent state.

No deployment, release rollout, canary traffic, source mutation, governance
approval or provider-specific business logic belongs to this phase.

## Completion Contract

- desired, installed and observed profile, scope, candidate, policy, evidence
  and adapter revisions match exactly;
- installation and observation use distinct receipts and the observation is
  current;
- the observed profile is within the governance envelope;
- the assurance/control-transition checker returns `control_profile_observed`;
- rollback evidence remains resolvable and every resource/worktree settles;
- the activation roadmap completes with no selected phase.

## Validation

```sh
python3 artifacts/loop-architecture/package/assurance-control-transition-contract/scripts/check_assurance_control_transition.py \
  --input <observed-assurance-control-transition-v2.json>
```

## Retry, Reconciliation And Stop

One fresh observation may follow an observation-lag fingerprint. Repeated
unchanged divergence, stale authority, adapter drift, missing observer,
stronger-than-approved installation or rollback failure stops activation and
routes to containment/HITL. Reissuing the desired request cannot substitute for
an observation.

## Rollback

Record `rolled_back` with the exact rollback plan and receipt, fence new
effects, observe the resulting effective state and retain the failed activation
history. Rollback does not erase governance or review evidence.
