# Harness Policy Finding Packet

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `Codex`, terminal `term_902be2fb-f491-418b-99af-962d7375325f`
- task_or_agent_ref: task `task_3718b9c2d1d0`, dispatch `ctx_3c05d3e82df9`
- started_at: `2026-07-27T11:50:52+09:00`
- completed_at: `2026-07-27T11:58:29+09:00`
- files_written:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/10-harness-policy-finding.md`
- provenance_check: `orca orchestration dispatch-show --task task_3718b9c2d1d0 --json` confirmed this terminal owns the live dispatched task and dispatch.
- change_mode: `review_only`

## evidence_reviewed

### Scope inspected

- Phase 0 shared packet and selected rebootstrap plan:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/00-shared-evidence.md`
  - `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Repository operating instructions:
  - `AGENTS.md`
  - `docs/operations/agent-workflow.md`
- Harness support owners:
  - `artifacts/loop-architecture/package/harness-engineering/scripts/harness_priority_gate_policy.py`
  - `artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py`
  - `artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py`
  - their three focused Python test files
- Current-state and support-contract evidence:
  - `docs/plan/harness/harness-loop-phase-module-current-state.md`
  - `docs/plan/harness/remaining-feature-promotion-decision-follow-up.md`
  - `docs/plan/harness/harness-promotion-evidence-intake-slice.md`
  - `artifacts/loop-architecture/package/harness-engineering/harness-engineering-governance-structure.md`
  - `governance/harness/harness-engineering-fitness.mjs`
- Materialized baseline:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/01-next-action-report.json`

## accepted_findings

### Current enforcement points and evidence-state coupling

1. `harness_priority_gate_policy.py` is the shared enforcement table. It maps a
   plan-authored `gateStatus` directly to allowed promotion decisions
   (`harness_priority_gate_policy.py:18-57`). The table is support-lane policy,
   but it currently represents both:
   - evidence readiness, such as `evidence_gated` or
     `lifecycle_hardening_required`; and
   - the effective enforcement result, such as whether
     `open_module_feature_slice` is allowed.
2. `harness_next_action_report.py` parses the live board's `Priority Gate
   Status` table (`harness_next_action_report.py:1232-1239`) and computes
   `decisionGateSummary.productCodeAllowed` solely by asking whether any parsed
   status maps to `open_module_feature_slice`
   (`harness_next_action_report.py:352-385`). It repeats the same decision in
   active-task messaging and repeat-stop selection
   (`harness_next_action_report.py:407-425`, `499-577`).
3. `harness_promotion_evidence_intake.py` first applies candidate-static
   compatibility (`harness_promotion_evidence_intake.py:1091-1105`), then
   applies the same live-board status mapping
   (`harness_promotion_evidence_intake.py:1108-1124`). Therefore a plan edit
   from `evidence_gated` to `ready_for_intake` simultaneously changes the
   recorded evidence state and enforcement outcome.
4. Candidate guidance also substitutes the live gate mapping for its static
   candidate decisions (`harness_promotion_evidence_intake.py:725-768`).
   Missing or unknown live status falls back to static guidance in candidate
   output, while live-gate validation skips enforcement when no status is
   available. Phase 1 must not expand this fallback into an implicit open
   mode.
5. There is no independent enforcement mode, original/effective decision,
   warning channel, or `wouldBlock` evidence in current source. Consequently,
   opening development by rewriting a status to `ready_for_intake` destroys the
   evidence-gated fact that the rebootstrap plan says must remain observable.

Current evaluated policy is:

| Candidate | Evidence state | Evaluated decisions |
|---|---|---|
| P1 `runtime_phase_requirement_consumption` | `evidence_gated` | patch evidence, user decision, or defer |
| P2 `artifact_component_promotion` | `evidence_gated` | patch evidence, user decision, or defer |
| P3 `downstream_websocket_parity` | `patch_evidence_required` | patch evidence, user decision, or defer |
| P4 `a2a_runtime_behavior` | `lifecycle_hardening_required` | lifecycle-hardening proposal, user decision, or defer |

The fresh report reproduced `productCodeAllowed=false`, first gate P1, no
active evidence tasks, no active decision packets, `New Evidence Required`,
and the existing `accepted_safe_defer` loop result. These results agree with
`01-next-action-report.json`.

### Owner and non-owner rules

- `harness-phase-contract / harness-engineering` owns evidence state, support
  policy evaluation, report schema, intake validation, and replay/report
  helpers. Its package is explicitly report-only
  (`harness-engineering-governance-structure.md:3-32`).
- It does not own product feature selection, TypeScript runtime behavior,
  runtime tool/hook/grant decisions, route meaning, public socket contracts, or
  runtime lifecycle enforcement.
- A module feature intake must hand off to exactly one of `conversation`,
  `chat-gateway`, or `agent-runtime`, and `ownerModule` must match that
  TypeScript handoff (`harness_promotion_evidence_intake.py:1167-1210`).
- `conversation` must not fill runtime/tool/A2A ownership gaps.
  `chat-gateway` must not reinterpret route meaning or turn parity evidence
  into a public payload change. `agent-runtime` must not consume report-only
  material or execute A2A without its own accepted boundary. Harness tooling
  must not turn packet vocabulary into hidden runtime policy
  (`harness-promotion-evidence-intake-slice.md:271-279`).
- `support_only` requires `typescriptHandoffTarget =
  not_applicable_support_only`, `runtimeImpact = none`, and
  `publicSurfaceImpact = none`
  (`harness_promotion_evidence_intake.py:1177-1179`, `1230-1238`).

### Hard safety floor

The following rules must remain errors in every support enforcement mode:

- explicit user denial and denied external actions;
- workspace-root escape, secret exposure, unverified prompt-injection output,
  unauthorized provider/MCP/tool use, irreversible deletion/deploy/payment or
  external messaging, and unbounded worker/retry/token/cost recursion;
- public contract impact or lifecycle hardening disguised as an ordinary
  module feature (`harness_promotion_evidence_intake.py:1213-1239`);
- missing owner/handoff alignment, changed artifact, execution flow,
  acceptance scenario, focused test scope, concrete evidence ref, or
  executable validation command
  (`harness_promotion_evidence_intake.py:1195-1288`);
- P3 work that drops `SubmitPromptRequest`, public payload, direct/repeated
  evidence, or comparison-classification guardrails
  (`harness_promotion_evidence_intake.py:1829-1888`);
- P4 work without lifecycle owner/root, budget, aggregation, stop, rollback,
  tool boundary, repeated local-execution failure where required, and
  repeat-stop evidence (`harness_promotion_evidence_intake.py:1941-1994`);
- grant widening, public payload exposure, route ownership, raw reviewer detail,
  or external model/tool/MCP/hook invocation inferred from the bounded P4
  projection/driver compatibility exceptions
  (`harness_promotion_evidence_intake.py:1997-2127`).

These are owner and safety constraints, not evidence-readiness constraints.
`development_open` may not downgrade them.

### Development-open candidates

The smallest safe interpretation is to make only a current-status mismatch
mode-dependent. Candidate-static compatibility and all semantic validators
remain enforced:

- P1 and P2 may make a structurally valid module-feature intake effective in
  explicit `development_open` while retaining their original
  `evidence_gated` state and `wouldBlock=true`.
- P3 remains a patch-evidence lane unless a separately accepted contract
  changes its candidate-static compatibility; `development_open` does not
  imply a public socket or `SubmitPromptRequest` change.
- P4 remains a lifecycle-hardening lane, apart from the already tested,
  narrowly bounded historical projection/driver compatibility cases.
  `development_open` does not imply runtime A2A or external invocation.

This opens the intended support promotion path without making every requested
decision structurally valid.

### Exact compatibility constraints

Phase 1 must preserve:

- all four candidate ids and their ordering;
- all current gate-status names and decision tuples, including
  `patch_owned_drift_ready`;
- the no-argument default behavior, output shape, and exit status of both
  Python CLIs;
- `harness_next_action_report.py` positional plan-directory compatibility,
  `--plan-dir`, default `docs/plan/harness`, `--format markdown|json`, and the
  existing default JSON keys, especially `decisionGateSummary`,
  `availableDeferDecision`, `currentSafeDeferDecisions`,
  `decisionStateFingerprint`, and `repeatStopRecommendation`
  (`harness_next_action_report.py:632-709`, `1610-1643`;
  `test_harness_next_action_report.py:1092-1101`);
- the intake subcommands `schema`, `template`, `guide`, `validate-runners`,
  `validate-listed-drafts`, and `validate`, their current option names/default
  formats, and their `0`/`1` validation exit contract
  (`harness_promotion_evidence_intake.py:2312-2445`);
- the current markdown-derived required field schema and strict allowed-value
  vocabulary; helper fields remain draft-only and conditional evidence remains
  nested in existing evidence fields
  (`harness_promotion_evidence_intake.py:417-485`, `892-915`);
- current validated intake drafts as immutable evidence records; Phase 1 must
  not rewrite them to claim `ready_for_intake`;
- the bounded completed A2A driver revalidation compatibility exception
  (`harness_promotion_evidence_intake.py:1119-1147`) unless a separate cleanup
  slice explicitly retires it;
- the report-only package boundary, current module paths, public package names,
  root workspace/config, and governance strength.

To reconcile "new report fields" with "default output preserved", emit
`enforcementMode`, evaluated/original decisions, effective decisions, warnings,
and `wouldBlockCandidates` only for an explicit mode-aware command path, or
behind an explicitly versioned envelope. Do not silently add them to legacy
no-argument output.

### Transient listed-draft reproducibility

`validate-listed-drafts` enumerates the report's validated ask, defer, and
evidence groups, resolves each path under the repository root, and fails on a
missing file (`harness_promotion_evidence_intake.py:856-889`). The focused test
requires that failure (`test_harness_promotion_evidence_intake.py:2800-2831`).

The clean-checkout-style run reproduced exactly nine missing files:

- seven P2 safe-defer drafts under `tmp/harness/artifact-component-*/`;
- `tmp/harness/downstream-websocket-parity/current-safe-defer/promotion-intake.json`;
- `tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json`.

None is tracked by Git and none exists in this checkout. All nine are currently
emitted through `currentSafeDeferDecisions`, so their classification is:

```text
active decision reference
+ generated/transient evidence artifact
+ unavailable current validation evidence
```

They are not merely historical references, because the live report still uses
them for the current defer state. The plan text records historical successful
validation dates, but that prose does not make the JSON reproducible. Do not
weaken `validate-listed-drafts`, synthesize the files from prose, or treat their
absence as product permission. Until a deterministic regeneration/materialized
artifact policy is accepted, this finding blocks promotion of a new
listed-draft rule to Strict/Hard; it does not block report-only Phase 1 policy
decoupling.

### Environment limitation versus product defect

- Focused Python support tests are self-contained and passed: 2 priority-policy
  tests, 7 next-action-report tests, and 92 intake tests.
- `validate-runners` passed with zero issues.
- The shared packet recorded missing dependency directories at baseline
  capture. At review time both root and Chat Gateway `node_modules` directories
  were present, showing shared-worktree environment drift during the fan-out.
- Observed Node `v24.16.0` and npm `11.13.0` still differ from repository
  requirements Node `22.x` and npm `10.x`.
- No TypeScript product check was required for this support-only review. The
  version/dependency state and missing transient drafts are environment/evidence
  limitations, not a demonstrated Chat Gateway or runtime product defect.

### Accepted Phase 1 recommendation

Accept one bounded support-only slice touching only:

- the three Harness Python support files reviewed above;
- their three focused Python tests.

Required behavior:

1. Introduce an explicit support enforcement evaluation that preserves
   `evidenceState` and evaluated/original decisions, then derives effective
   decisions and `wouldBlock`.
2. Preserve no-argument behavior as the current enforced/strict report path.
   `development_open` must be explicitly selected; unknown mode must fail.
3. Do not infer activation from a hidden environment variable. If production
   misuse must be checked in the support CLI, require an explicit local/test
   activation-context argument; absent or non-local/test context fails closed.
4. In explicit `development_open`, downgrade only the live priority-status
   mismatch to a warning. Keep schema, candidate-static compatibility,
   minimum-packet, owner, impact, public contract, lifecycle, grant, external
   action, and safety checks as errors.
5. In explicit mode-aware report output, expose original/effective decision
   sets, the selected mode, and `wouldBlockCandidates`; retain the warning that
   this is support simulation and not runtime or product authorization.
6. Do not edit current-state statuses, existing drafts, product TypeScript,
   plans, root config, governance strength, or `validate-listed-drafts`
   classification in this slice.
7. Validate with the three focused Python suites and
   `node governance/harness/harness-engineering-fitness.mjs`.

Defer `shadow`, `warn`, runtime activation, gateway configuration mapping,
policy rollout, and any P1-P4 feature implementation to their named later
phases. This is the smallest slice that actually separates evidence from
enforcement while retaining the report-only owner boundary.

### Stop conditions

Stop Phase 1 if:

- the implementation needs to change a live-board evidence state to open work;
- the no-argument command output or exit status changes;
- an open mode weakens candidate-static, owner, public-contract, lifecycle,
  external-action, grant, or minimum-packet validation;
- Python support tooling becomes a runtime permission source;
- production/local context would be guessed from hidden environment state;
- missing transient evidence is reclassified as available or as permission;
- the existing P4 compatibility exception is generalized to external A2A;
- a public/package/root/governance change becomes necessary;
- mode or output compatibility remains ambiguous after focused tests.

## rejected_or_non_applicable_findings

- Changing P1-P4 statuses to `ready_for_intake` is rejected because it erases
  the evidence state rather than decoupling enforcement.
- Treating `productCodeAllowed=true` from a Python report as runtime authority is
  rejected by the package contract.
- Removing `validate-listed-drafts` failure or ignoring absent `tmp` paths is
  rejected; the failure is the current reproducibility evidence.
- Recreating the nine drafts from plan prose is not applicable to this
  review-only lane and would not prove original evidence provenance.
- Product TypeScript, public payload, route, runtime grant, lifecycle, A2A,
  root config, CI, deployment, and plan edits are not selected.
- Node/product validation failures are not reported because no product command
  was needed or failed in this lane.

## unresolved_decisions

1. The explicit CLI spelling and shape for local/test activation context is not
   present in current source. Fan-in should select it before implementation;
   Phase 1 must not substitute hidden environment detection.
2. The nine active transient draft references need an owner-approved
   regeneration or materialization policy. Until then,
   `validate-listed-drafts` remains reproducibly red and cannot become a strict
   repository gate.
3. The selected plan requires new mode-aware report fields while also requiring
   legacy output preservation. This packet recommends explicit-mode-only or
   versioned output; fan-in should record that compatibility choice.
4. The completed A2A driver revalidation exception is current compatibility
   behavior but is unusually specific. Preserve it in Phase 1 and review its
   retirement separately.

## validation_refs

- `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_priority_gate_policy.py`
  - passed: 2 tests.
- `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_next_action_report.py`
  - passed: 7 tests.
- `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_promotion_evidence_intake.py`
  - passed: 92 tests.
- `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json`
  - reproduced `productCodeAllowed=false`, P1 first gate, `New Evidence
    Required`, and `accepted_safe_defer`.
- `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json`
  - passed with zero issues.
- `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json`
  - failed as expected with exactly nine missing transient drafts.

## residual_risk

- The plan and current source disagree operationally about whether transient
  safe-defer JSON is available evidence; strict automation will remain
  non-reproducible until that evidence lifecycle is resolved.
- Adding a mode parameter in three CLIs can accidentally drift default JSON,
  markdown, exit status, or guidance semantics unless legacy no-argument
  snapshots remain explicit tests.
- The intake validator has both candidate-static and live-gate decision checks;
  downgrading the wrong layer could over-open P3/P4 or fail to open P1/P2.
- Support-mode simulation cannot prove runtime safety. Runtime owner postures,
  scoped activation, rollback, and production rejection remain later owner
  work.
- Shared-worktree dependency state changed during review, so environment
  snapshots must include observation time and must not be promoted to product
  findings without a fresh command result.

## no_product_edits

- No product, runtime, public contract, root configuration, governance, or plan
  code was edited.
- The only written artifact is this assigned Phase 0 finding packet.
