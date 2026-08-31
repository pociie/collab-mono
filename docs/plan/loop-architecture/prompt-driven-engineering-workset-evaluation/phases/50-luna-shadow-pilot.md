# Phase 50 — GPT-5.6 Luna Shadow Pilot

## Goal

Run a bounded, no-effect, paired shadow pilot with `gpt-5.6-luna` to determine
whether native Artifact reuse, Loop Architecture and mode-aware reasoning
control improve candidate quality over a simplest-compatible baseline.

## Entry Fence

- accepted evaluator calibration and frozen thresholds;
- fixed pilot task/environment/adapter/evaluator revisions;
- Luna access, budget, quota, retention and incident policies;
- terminal settlement and private-data deletion automation;
- no external effects; candidate changes remain isolated and disposable.

## Trial Arms

Use identical task revisions and environments for:

1. Artifact-blind single-agent baseline with fixed `medium` effort;
2. Artifact-aware agent with fixed `medium` effort;
3. Artifact-aware agent with mode-aware effort;
4. sampled fixed `high` comparison for high-risk cases.

Use `xhigh` or `max` only as a separately budgeted sample. Record requested
effort and provider usage; do not infer actual reasoning depth from the setting
and do not retain chain-of-thought.

## Pilot Population

Start with a balanced 24-task calibration-safe slice covering the six operating
situations, multiple domains, missing/conflicting information, one same-
worktree continuation, one child-worktree scenario, one open-book case, one
tool-assisted case, and both Workflow and Swarm-negative cases. Increase only
after leakage, settlement and evaluator error checks pass.

## Deliverables

- trial manifests and paired-arm comparability report;
- per-dimension evaluation results and evidence levels;
- Luna usage, latency, cost, correction and rework report;
- mode-transition and reasoning-policy confusion reports;
- Artifact discovery, compatibility, reuse and composition reports;
- Workflow/Agent/Swarm representation-gap candidates;
- Loop Architecture cohesion and algorithm-quality candidates;
- evaluator disagreement and human-audit report;
- terminal settlement and deletion receipts.

## Acceptance

All arms are revision-comparable and terminally settled. Every result preserves
task outcome separately from requirement, operability, route, reasoning,
Artifact reuse, composition, Workflow, Agent Architecture, Swarm and Loop
Architecture quality judgments. No promotion claim is made from the pilot.

## Validation

- rerun a sampled subset to estimate trial variance;
- audit route and transition timing against the hidden scenario;
- compare requested effort, usage, cost and observable obligation coverage;
- verify that simple tasks were not forced into multi-agent execution;
- verify that reused Artifact refs are exact and no responsibility was copied;
- independently inspect every protected failure and every apparent large gain;
- scan all retained outputs for prohibited material.

## Stop And Replan

Stop on budget overrun, provider drift, task-arm mismatch, private-data leak,
unsettled candidate worktree, evaluator error beyond threshold, or architecture
events that cannot be joined to the exact task and result. Do not compensate
by adding more trials.
