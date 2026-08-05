# Phase 0 Fan-In Report — Harness Gate Policy Rebootstrap

## Decision

- Gate: `G0`
- Result: `pass`
- Next bounded slice: `Phase 1 — Harness support evidence/enforcement split`
- Track authorization:
  - Track A: selected
  - Track B P1-P4 product features: `not_selected`
  - Track C policy reintroduction: evidence planning only
- Product/runtime authorization from this report: none

Phase 1 may make a valid Harness promotion lane effectively available in an
explicit local/test development campaign. It must not claim that runtime
filesystem, tool, hook, grant, provider, network, or external-action controls
have been opened.

## Execution Provenance

| Lane                   | Task                | Dispatch           | Executor                                    | Finding                           | Result    |
| ---------------------- | ------------------- | ------------------ | ------------------------------------------- | --------------------------------- | --------- |
| Harness support        | `task_3718b9c2d1d0` | `ctx_3c05d3e82df9` | `term_902be2fb-f491-418b-99af-962d7375325f` | `10-harness-policy-finding.md`    | completed |
| Runtime owners         | `task_d5fbef5f7277` | `ctx_e774224f817b` | `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9` | `20-runtime-owner-finding.md`     | completed |
| Chat Gateway readiness | `task_b2b0216df0a2` | `ctx_416fcd4d476b` | `term_47d959cf-6885-4dbb-98d3-9ba9405cab01` | `30-gateway-readiness-finding.md` | completed |

All three tasks were executed through the live Orca runtime against
`6e86d98054b9519833d67aa66eeb4f639274bfb1`. Each worker wrote only its assigned
finding packet.

## Baseline Evidence

- The strict no-argument Harness next-action report currently returns
  `productCodeAllowed=false`.
- Current P1-P4 evidence states remain unchanged.
- Harness priority-policy, next-action, intake, and fitness focused checks pass.
- Listed-draft validation finds nine missing transient
  `tmp/harness/**/promotion-intake.json` paths. This is unavailable generated
  evidence, not permission to weaken validation or open product scope.
- With the repository-required Node 22/npm 10 toolchain, Chat Gateway build,
  typecheck, 256 test files/648 tests, health, deterministic CLI prompt, and a
  real Socket.IO prompt/reply smoke pass.
- The current Chat Gateway CLI help contains a stale package path, and the
  deterministic dependency/env/socket smoke setup is not yet maintained as a
  source-managed developer-ready contract.

## Accepted Findings

### 1. Evidence and enforcement are independent

The source evidence state remains the evaluated/original state. An enforcement
mode may change only the effective support-lane decision and must retain
`wouldBlock` evidence.

### 2. Development-open is bounded by candidate semantics

`development_open` does not turn every candidate into every promotion type.
It makes each candidate's already-declared static promotion lanes effective:

| Candidate                               | Effective development-open decisions                    |
| --------------------------------------- | ------------------------------------------------------- |
| `runtime_phase_requirement_consumption` | feature, patch, user decision, safe defer               |
| `artifact_component_promotion`          | feature, patch, user decision, safe defer               |
| `downstream_websocket_parity`           | patch, user decision, safe defer                        |
| `a2a_runtime_behavior`                  | feature, lifecycle hardening, user decision, safe defer |

This preserves P3 patch semantics and P4 lifecycle semantics while removing
the current evidence-state block from valid development lanes.

### 3. Explicit activation contract

Phase 1 uses these support-tool flags:

```text
--enforcement-mode development_open|shadow|warn|enforced
--activation-environment local|test|production
```

Rules:

- Omitting both flags preserves the current strict behavior and legacy output.
- `development_open` requires `local` or `test`.
- `development_open` with a missing, unknown, or `production` environment
  fails closed.
- Unknown enforcement modes fail closed.
- `shadow`, `warn`, and `enforced` initially preserve the evaluated decision;
  their differentiated runtime behavior belongs to later bounded slices.
- No hidden environment-variable switch may activate the mode.

### 4. Mode-aware support evidence

Explicit-mode report/intake output may add:

- enforcement mode and activation environment
- original/evaluated decisions
- effective decisions
- `wouldBlock`
- `runtimeStatus: runtime_not_evaluated`

The no-argument/default JSON and CLI behavior remain compatible. The support
tool must never emit a runtime grant or describe the runtime as safe/open.

### 5. Hard safety stays enforced

No Phase 1 decision may bypass or synthesize approval for:

- conversation-owned explicit write/route denial
- filesystem root, sensitive-pattern, or symlink rules
- required handoff and bounded lifecycle controls
- invalid/private network access
- secrets, real credentials, remote MCP/provider access
- external messaging, payment, deployment, deletion, or irreversible actions
- grant-kind boundaries or approval-required grant provenance

## Rejected Findings

- Rejected: change current P1-P4 evidence states to make development appear
  ready.
- Rejected: let Harness Python produce runtime permissions or grants.
- Rejected: use `loosePersonal` as a gate-enforcement mode.
- Rejected: open every promotion decision for every candidate.
- Rejected: weaken candidate-static, schema, owner, impact, public-contract,
  lifecycle, safety, or minimum-packet validation.
- Rejected: select or implement P1-P4 product features because the support gate
  is open.
- Rejected: change public socket payloads, package exports, root workspace
  configuration, CI, deployment, or external-provider access in Phase 1.

## Exact Phase 1 Slice

Owned source files:

- `artifacts/loop-architecture/package/harness-engineering/scripts/harness_priority_gate_policy.py`
- `artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py`
- `artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py`

Owned tests are the focused tests for those three scripts. The implementation
must:

1. Add an explicit support enforcement evaluation without changing the
   existing strict evidence mapping.
2. Preserve candidate-static allowed decisions.
3. Preserve no-argument/default compatibility.
4. Fail closed for invalid development-open activation.
5. Expose original/effective/`wouldBlock` only for an explicit mode-aware path.
6. Mark runtime as not evaluated.
7. Add characterization tests for strict compatibility and the bounded
   development-open behavior.

No product TypeScript, runtime module, Chat Gateway, public contract, root
configuration, or Track B file is in this slice.

## Validation Required For Phase 1

- Focused priority-policy tests
- Focused next-action-report tests
- Focused promotion-intake tests
- Harness engineering fitness
- Legacy no-argument JSON snapshot/shape compatibility
- Explicit development-open local/test positive cases
- Missing/production/unknown activation negative cases
- Candidate-static negative cases, especially P3 feature and P4 patch
- `runtime_not_evaluated` assertion
- `git diff --check`

An independent validator must review the completed slice before G1 passes.

## Deferred To Later Gates

- `G0B`: the current strict Chat Gateway baseline is accepted. Formal
  developer-ready closure still requires a source-managed deterministic
  dependency, socket smoke, honest env loading, stale CLI help correction,
  and a tested Phase 3 development-open configuration/rollback path.
- `G2`: the proposed agent-runtime composition contract remains unresolved and
  is not authorized by this fan-in.
- `G3`: a scoped local/test runtime campaign may activate only after hard-safety
  owner contracts and rollback are proven.
- `G3.5`: any expansion of capability, path, public surface, external access,
  or budget requires a new scope decision.

## Stop Conditions

Stop the slice if it requires product/runtime edits, changes an evidence state,
weakens a semantic validator, alters a default output contract, relies on a
hidden activation variable, or treats a support effective decision as runtime
authority.
