# Phase 1 Harness Support Enforcement Validation

## execution_provenance

- Validation role: independent Phase 1 validator; review-only for the six-file
  Harness support enforcement slice.
- Orca task: `task_fb126b990cc9`.
- Orca dispatch: `ctx_2067b7b3515d`.
- Worker terminal:
  `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`.
- Coordinator terminal:
  `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Branch: `judangs/orca-harness-plugin`.
- Reviewed commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Validation timestamp: `2026-07-27T03:26:39Z`.
- Toolchain: Python `3.9.6`, Node `v22.23.1`, npm `10.9.8`.
- Repository instructions read:
  - `AGENTS.md`
  - `docs/operations/agent-workflow.md`
- Selected plan read in full:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`.
- Phase 0 fan-in read:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/80-fan-in-report.md`.
- The `orca-cli` and `orchestration` skill guidance was loaded for the
  dispatched-worker protocol and provenance reporting.

## validation_scope

The implementation review was limited to the requested six Phase 1 files and
their working-tree diff:

1. `artifacts/loop-architecture/package/harness-engineering/scripts/harness_priority_gate_policy.py`
2. `artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py`
3. `artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py`
4. `artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_priority_gate_policy.py`
5. `artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_next_action_report.py`
6. `artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_promotion_evidence_intake.py`

The scoped diff is `937 insertions, 31 deletions` across exactly those six
files. No product source, plan, public contract, root configuration, or Phase 1
implementation/test file was edited during validation. This report is the only
file materialized by this validator.

## commands_and_results

### Focused Python tests

| Command | Result |
| --- | --- |
| `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_priority_gate_policy.py` | PASS, exit `0`, 5 tests |
| `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_next_action_report.py` | PASS, exit `0`, 10 tests |
| `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | PASS, exit `0`, 98 tests |

### Harness fitness and diff hygiene

| Command | Result |
| --- | --- |
| `source "$HOME/.nvm/nvm.sh"; nvm use 22; node governance/harness/harness-engineering-fitness.mjs` | PASS, exit `0`, `[harness fitness] ok` |
| `git diff --check` | PASS, exit `0`, no whitespace errors |
| Scoped `git diff --stat` / `git diff --name-only` | PASS, exactly the six reviewed files |

### Byte-for-byte legacy compatibility

The pre-change versions were executed directly from `git show HEAD:<path>`
with the same working tree and arguments; output was streamed into SHA-256 so
no comparison artifact was written.

| Surface | Current | `HEAD` baseline | Result |
| --- | --- | --- | --- |
| Next-action, true no-argument Markdown | `342181449acea7f7c57cc0d38e2feabc173570114737076b4d35fab5e5ef299d`, exit `0` | same hash, exit `0` | byte-identical |
| Next-action, legacy `--format json` with no mode flags | `fcebccd5acaef58ce29a8d7aaec7b20e6cb89a3fe5b421b2e1ad77e94fe0e617`, exit `0` | same hash, exit `0` | byte-identical |
| Intake `schema`, no mode flags | `df793dd8e6d2dd8582c00a5052c10ab0dd558a2754b227b5be0bad3eb68fadc5`, exit `0` | same hash, exit `0` | byte-identical |
| Intake `validate`, no mode flags, P1 feature fixture | `82751a64869c3802a5f7ba61a6afba181bbc5d796572855f15224937229555dc`, exit `1` | same hash, exit `1` | byte-identical |

The legacy JSON path also omits `enforcementMode`, `runtimeStatus`, and
`wouldBlockCandidates`, preserving its original shape.

### Representative next-action CLI matrix

Commands used
`python3 .../harness_next_action_report.py --format json` with the following
explicit options:

| Mode / environment | Exit | Effective result |
| --- | ---: | --- |
| `development_open` / `local` | `0` | `productCodeAllowed=true`; 3 changed candidates; repeat result `opened_module_feature_slice`; runtime not evaluated |
| `development_open` / `test` | `0` | same bounded development-open result |
| `shadow` / unspecified | `0` | evaluated equals effective; zero `wouldBlockCandidates`; product code remains closed |
| `warn` / unspecified | `0` | evaluated equals effective; zero `wouldBlockCandidates`; product code remains closed |
| `enforced` / unspecified | `0` | evaluated equals effective; zero `wouldBlockCandidates`; product code remains closed |
| `development_open` / missing | `2` | argparse configuration error; fail closed |
| `development_open` / `production` | `2` | argparse configuration error; fail closed |
| unknown mode | `2` | argparse invalid-choice error; fail closed |
| unknown activation environment | `2` | argparse invalid-choice error; fail closed |

### Representative intake CLI matrix

A temporary test-only plan and P1 fixture were created outside the repository
from the focused test helpers and removed automatically.

| Mode / environment | Exit | Validation result |
| --- | ---: | --- |
| omitted / omitted | `1` | strict live-gate mismatch remains an error; byte-identical to `HEAD` |
| `development_open` / `local` | `0` | 0 issues, 1 live-gate warning, requested feature `wouldBlock=true` |
| `development_open` / `test` | `0` | 0 issues, 1 live-gate warning, requested feature `wouldBlock=true` |
| `shadow` / unspecified | `1` | 1 live-gate issue, 0 warnings, evaluated equals effective, `wouldBlock=false` |
| `warn` / unspecified | `1` | 1 live-gate issue, 0 warnings, evaluated equals effective, `wouldBlock=false` |
| `enforced` / unspecified | `1` | 1 live-gate issue, 0 warnings, evaluated equals effective, `wouldBlock=false` |
| `development_open` / missing | `2` | configuration error; fail closed |
| `development_open` / `production` | `2` | configuration error; fail closed |
| unknown mode | `2` | invalid-choice error; fail closed |
| explicit mode on `schema` | `2` | explicitly rejected as validate-only, rather than accepted and ignored |

The focused suite performs the same validate-only rejection check for
`schema`, `template`, `guide`, `validate-runners`, and
`validate-listed-drafts`.

### Validator severity probe

Starting from the accepted development-open P1 fixture, independent mutations
verified that only the live status mismatch moves to `warnings`. Each of the
following stayed in `issues`, kept `ok=false`, and would make the CLI exit `1`:

| Validator class | Mutation | Result |
| --- | --- | --- |
| schema | remove `selectedArchitecturePattern` | 1 issue, 1 live-gate warning |
| owner | make `ownerModule` differ from `typescriptHandoffTarget` | 1 issue, 1 live-gate warning |
| impact | use `runtimeImpact=lifecycle_hardening` for a feature slice | 1 issue, 1 live-gate warning |
| safety/minimum perspective packet | reduce `perspectiveFindings` to one unsynthesized reviewer | 3 issues, 1 live-gate warning |

Source review confirms the same control flow for changed artifact, execution
flow, scenario, test scope, validation command, public contract, lifecycle,
grant, external-action, and candidate-specific safety validators: only
`validate_priority_gate_decision_semantics(...)` is routed to `warnings` in
`development_open`; every other validator still appends to `issues`.

## requirement_results

| Requirement | Result | Evidence |
| --- | --- | --- |
| Strict no-argument output and exit compatibility | PASS | Current and `HEAD` Markdown/JSON hashes and exit codes match exactly |
| P3 feature remains invalid | PASS | Candidate-static P3 decisions exclude `open_module_feature_slice`; focused negative test returns an issue and `wouldBlock=false` |
| P4 patch remains invalid | PASS | Candidate-static P4 decisions exclude `open_patch_evidence_task`; focused negative test returns an issue and `wouldBlock=false` |
| Local/test development-open positive cases | PASS | Both environments open the candidate-static P1 feature support lane and intake exits `0` |
| Missing/production/unknown activation fails closed | PASS | Direct policy, parser, next-action CLI, and intake CLI checks reject them |
| Evaluated/effective decisions remain distinct and correct | PASS | P1/P2 gain only candidate-static feature; P3 stays patch-only; P4 stays feature/lifecycle-only; shadow/warn/enforced remain parity |
| `wouldBlock` is correct for the current Phase 1 evidence/modes | PASS | Current changed sets are P1/P2/P4 in development-open; non-open modes report none; intake is requested-decision-specific |
| Mode-aware decision fields do not contradict | PASS | `decisionGateSummary`, `decisionStateFingerprint`, and `repeatStopRecommendation` all use the effective summary; development-open consistently reports allowed/opened, while non-open modes consistently retain the strict result |
| No accepted-but-ignored CLI flags | PASS | Next-action consumes both flags; intake consumes them only on `validate` and rejects them on every other subcommand |
| Only live gate mismatch becomes a warning | PASS | Source control flow, focused tests, CLI outcome, and independent validator probes agree |
| `runtime_not_evaluated` is explicit | PASS | Present in policy evaluation, explicit next-action JSON/Markdown, and explicit intake JSON/Markdown |
| No runtime authority | PASS | Support-only module language, simulation warning, no runtime imports or grant production, and explicit denial of filesystem/tool/hook/grant/provider/network/external-action authorization |

## findings_by_severity

### critical

None.

### high

None.

### medium

None blocking G1.

### low / informational

1. The explicit next-action payload deliberately retains strict live-plan
   evidence alongside the effective support decision. Consequently historical
   fields such as `workItem.currentResult`, individual
   `priorityGateStatus.nextEvidenceAction` strings, the root legacy
   `guardrail`, and legacy guidance commands can still contain “closed” wording
   or omit explicit mode flags. The decision-driving mode-aware fields are
   internally consistent and Markdown labels the selected work item as
   evaluated plan evidence, so this does not fail Phase 1; however, downstream
   consumers should use `decisionGateSummary`,
   `decisionStateFingerprint`, `repeatStopRecommendation`, and each row's
   evaluated/effective fields rather than interpreting retained prose as the
   effective decision.
2. `SupportGateEvaluation.would_block` is currently calculated as any
   evaluated/effective tuple inequality. This is correct for the current P1-P4
   evidence combinations and all required CLI cases, where every reported
   change represents a formerly blocked candidate-static move becoming
   effective. If a future live evidence state would allow a move that the
   candidate-static lane removes, tuple inequality would also report
   `wouldBlock=true`; later schema work should define whether that field means
   directional “strict would have blocked this effective move” or generic
   “decision sets differ.”

## compatibility_evidence

- Current P1-P4 evidence-state strings are not rewritten.
- Strict `allowedPromotionDecisions` remain present and unchanged; explicit
  mode output adds separately named `evaluatedPromotionDecisions` and
  `effectivePromotionDecisions`.
- The default resolver is `enforced` but does not add fields unless a mode or
  environment option is explicit.
- `development_open` is explicit and limited to `local`/`test`; there is no
  environment-variable activation path.
- `shadow`, `warn`, and `enforced` are intentionally equivalent in Phase 1 and
  preserve evaluated decisions.
- Intake exit semantics remain based on errors, not warnings: live mismatch
  alone exits `0` only in bounded development-open; any hard validator issue
  exits `1`.
- Candidate-static compatibility is evaluated before the live-gate warning
  downgrade, preventing development-open from turning P3 into a feature lane
  or P4 into a patch lane.
- Unknown evidence state produces empty evaluated and effective decisions,
  `wouldBlock=false`, and therefore fails closed.
- Every explicit report warns that the result is support-lane simulation only
  and does not authorize product or runtime behavior.

## G1_recommendation

**PASS G1.**

The completed six-file Phase 1 slice satisfies the Phase 0 fan-in contract:
strict behavior is byte-compatible, explicit development-open is bounded and
candidate-static, only the live readiness mismatch becomes a warning, every
hard validator remains an error, and all runtime meaning remains explicitly
unevaluated. The informational presentation and future-directionality risks
above do not authorize Phase 2 runtime activation and are not blocking defects
in the current support-only slice.

## residual_risk

- A consumer that ignores the explicit evaluated/effective distinction could
  misread retained strict plan prose as the effective mode-aware instruction,
  or conversely misread `productCodeAllowed=true` as runtime authority. Keep
  the support simulation warning and explicit-field contract mandatory.
- Phase 1 does not differentiate `shadow`, `warn`, and `enforced` beyond
  evidence output. Their runtime semantics remain deferred.
- Phase 1 does not evaluate conversation denial, filesystem/symlink/sensitive
  path policy, runtime grants, hooks, provider/network access, external
  actions, approval provenance, or lifecycle authority. None may be inferred
  from this G1 pass.
- Future evidence-state/candidate combinations should add a directional
  `wouldBlock` characterization test before relying on aggregate
  `wouldBlockCandidates` for rollout metrics.
- The known missing transient listed-draft evidence from Phase 0 remains an
  evidence reproducibility concern; this slice neither weakens nor
  reclassifies that validator.
