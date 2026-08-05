# Gate Policy Rebootstrap Phase 0 Shared Evidence

## Run

- run id: `20260727-g0-baseline`
- plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- branch: `judangs/orca-harness-plugin`
- HEAD: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- execution mode: Orca supervised review-only fan-out/fan-in
- maximum parallel reviewers: `3`

## Authorized Scope

This run is Track A Phase 0 only.

- read current Harness support gates and runtime enforcement points;
- identify owner module, hard safety floor, and development-open target;
- characterize Chat Gateway developer readiness;
- materialize findings and a fan-in report;
- do not edit product code, runtime behavior, public contracts, root config, CI,
  deployment, or historical plan documents.

P1-P4 feature tracks are `not_selected`. A reviewer must not turn an available
gate or finding into product implementation authorization.

## Current Harness Evidence

- `harness_next_action_report.py --format json` reports
  `decisionGateSummary.productCodeAllowed=false`.
- First gate:
  - priority: `P1`
  - candidate: `runtime_phase_requirement_consumption`
  - evidence state: `evidence_gated`
  - current decisions: patch evidence, user decision, or defer
- Current loop result: `accepted_safe_defer`.
- `validate-runners` passes with zero issues.
- `validate-listed-drafts` reports nine missing transient intake JSON files
  under `tmp/harness/**`.
- Current focused support baseline passes:
  - priority gate policy: 2 tests
  - next-action report: 7 tests
  - promotion evidence intake: 92 tests
  - harness engineering fitness: passed
- The report JSON is materialized at `01-next-action-report.json`.

Missing transient drafts are a reproducibility finding. They are not product
permission and must be classified as active, historical, or generated evidence
before any strict policy relies on them.

## Environment Baseline

- repository-required Node: `22.x`
- repository-required npm: `10.x`
- observed Node: `v24.16.0`
- observed npm: `11.13.0`
- root `node_modules`: missing
- Chat Gateway `node_modules`: missing
- current package checks cannot start because `tsc` and `vitest` are absent

This is environment evidence, not yet a Chat Gateway product defect.

## Owner Sources

- Harness support:
  - `artifacts/loop-architecture/package/harness-engineering/scripts/harness_priority_gate_policy.py`
  - `artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py`
  - `artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py`
- Conversation:
  - `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
- Agent runtime:
  - `apps/components/core-domain/agent-runtime/domain/runtime-session/chat-runtime-policy.ts`
  - `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
- Chat Gateway:
  - `apps/components/generic-sub-domain/chat-gateway/composition/**`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/**`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/{cli,websocket}/**`
- Cross-module:
  - `e2e/specs/chat-runtime/**`
  - `governance/harness/harness-engineering-fitness.mjs`

## Required Finding Packet Shape

Each reviewer writes exactly one assigned packet with:

- scope inspected;
- current enforcement points;
- owner and non-owner rules;
- hard safety floor;
- development-open candidates;
- compatibility constraints;
- exact source/test references;
- environment limitation versus product defect;
- accepted Phase 1 recommendation;
- stop conditions;
- residual risk;
- no product edits.

## Fan-In Rule

Current source and focused test evidence wins over historical plan text. Owner
boundary or public-contract uncertainty vetoes implementation. Reviewer
agreement does not select a P1-P4 feature. Missing evidence results in defer,
not implicit allow.
