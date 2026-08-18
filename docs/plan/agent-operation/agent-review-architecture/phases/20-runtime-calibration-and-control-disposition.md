# Phase 20: Runtime Calibration And Control Disposition

- Phase ID: `phase-20-runtime-calibration-and-control-disposition`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/agent-review-architecture/00-roadmap.md`
- Phase revision: `1`
- Owner: `agent-review-observability-and-governance-owners`
- Predecessor phase: `phase-10-review-architecture-contract-and-loop`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/agent-review-architecture/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`
- Execution hold: `owner-directed; do not select, assign, or execute runtime calibration until explicitly released`

## Purpose

Calibrate the report-only review architecture against representative runtime
work and record a retain, revise, reject, or bounded promotion disposition.

## Entry Gate

- Phase 10 is completed through a digest-bound transition that also makes this
  exact phase revision `ready`;
- the owner has explicitly released the runtime-calibration hold;
- representative low/moderate/high-risk review cases and acceptance owners are
  selected;
- provider capability, exact reviewer assignments, prompt contracts,
  worktrees, evidence, privacy, cost, rollback, and settlement are bounded;
- no current candidate or reviewer state is inferred from a reusable profile.

## Inputs And Evidence

- accepted Phase 10 architecture, checker, loop, skill, and transition;
- representative single-reviewer, multi-lens, evaluator-optimizer, and
  qualified-assurance candidates;
- a panel-quorum candidate only when an explicit owner policy requires voting,
  veto, abstention, tie and human-decision behavior;
- runtime workflow-pattern and operational-observability adapters;
- human or deterministic calibration labels, finding dispositions, escaped
  defects, reviewer correlations, and cost observations;
- current competence, authority, acceptance, activation, and settlement
  evidence where assurance is selected.

## Owned Scope

- run report-only pilots for each selected architecture mode;
- compare any panel pilot against single-reviewer and complete-lens fan-in
  baselines; do not treat agreement as correctness or acceptance;
- compare the simplest viable baseline with the selected structure;
- measure review queue/fan-in time, first-pass yield, acceptance evidence,
  rework, escaped findings, disagreement, calibration, and accepted-outcome
  cost;
- test candidate/rubric drift invalidation, correction limits, backpressure,
  recovery, and settlement;
- propose a versioned retain, revise, reject, or bounded promotion decision.

## Non-Scope

- production-wide enforcement, autonomous acceptance, PR merge, provider
  lock-in, profile promotion, or broad runtime rollout;
- treating synthetic examples, reviewer agreement, or model count as runtime
  calibration;
- publishing raw prompts, transcripts, private reasoning, credentials, or
  high-cardinality runtime identities.

## Allowed Task Kinds

- `pilot_observation`, `independent_validation`, `bounded_correction`,
  `blocker_reassessment`, and `transition_only`.

## Execution Contract

Every pilot binds the exact architecture plan, candidate, policy, evidence,
rubrics, reviewer assignments, prompt contracts, acceptance owner, cost/privacy
envelope, failure fingerprint, workflow-pattern observation, and settlement.
The review loop produces findings and recommendations only.

## Observation

Observe selected/activated/completed/validated/accepted/converged states;
candidate and rubric drift; review queue, worker, fan-in, correction, and
accepted-output time; finding confirmation/dismissal/escape; dissent and
correlation; human overrides; cost per accepted criterion; lifecycle and
resource settlement; and cross-system join quality.

## Completion Contract

- every selected architecture has representative accepted and rejected cases;
- calibration includes false positives, false negatives, position/order
  sensitivity where applicable, correlation limits, and operator review;
- the selected architecture outperforms or justifiably contains the simplest
  viable baseline for its risk class;
- invalidation, retry suppression, rollback, and settlement are demonstrated;
- an authorized, independent owner records one digest-bound control
  disposition with retained limitations.

## Stop Conditions

Stop on missing acceptance labels, partial joins presented as exact, candidate
or rubric drift, unknown reviewer correlation, privacy/authority breach,
unsettled resources, repeated fingerprint, unchanged external blocker, or
exhausted phase rejection limit.

## HITL Conditions

Require HITL for strict-control promotion, residual-risk acceptance,
provider-specific exception, privacy retention exception, changed protected
threshold, or unsafe rollback.

## Worker Settlement

No terminal transition occurs while a pilot, reviewer, terminal, release,
integration, observation join, or runtime projection is live, pending,
unknown, or divergent. Explicit retention requires owner, reason, wake
condition, and receipt.

## Validation

Bind each result to exact candidate and observation digests and run the Phase
10 checks plus:

```sh
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_workflow_pattern_observation.py --input <workflow-pattern-observation.json> --format markdown --strict
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_operational_observation.py --input <operational-observation.json> --format markdown --strict
python3 artifacts/loop-architecture/scripts/check_runtime_operation_convergence.py <runtime-convergence.json>
npm run fitness
```

## Retry And Replan

Allow at most two attempts for one changing fingerprint. Two identical
rejections or three total rejections close equivalent pilots and require replan
and HITL.

## Blocked External Policy

Record missing labels, runtime capability, authority, provider receipt, or
acceptance owner with exact digest and wake condition. Only a changed blocker
permits one reassessment.

## Transition And Successor

Record one terminal retain, revise/supersede, reject, or bounded promotion
decision. There is no successor phase. Complete the roadmap only after the
decision, rollback evidence, and all resource settlement are accepted.

## Rollback

Disable any promoted adoption, restore the last accepted report-only revision,
preserve truthful pilot evidence, and reconcile affected assignments before a
new dispatch.

## Evidence

Durable evidence includes pilot architecture records, workflow-pattern and
metric snapshots, calibration labels, finding dispositions, acceptance and
settlement receipts, false-positive/negative analysis, cost/privacy/operator
review, rollback, and terminal transition.

## Outputs

- representative runtime review observations and calibration;
- architecture-specific effectiveness, reliability, cost, and recovery report;
- retain, revise, reject, or bounded promotion decision;
- final resource and worktree settlement.
