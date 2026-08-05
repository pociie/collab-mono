# EM3 Agent Runtime Mode Contract Implementation Report

## Verdict

`PASS-INACTIVE / RETURN-REMEDIATED` — the additive Agent Runtime mode contract is
implemented and owner-verified. The independent review's B1 semantic-decision and B2
empty-capability-evidence findings have been corrected without Gateway activation or
public surface changes. Independent re-review is still required before EM3 is
checkpointed as independently PASS.

This result does not authorize effective routing, public mode input or observation,
`development_open` campaign changes, positive workspace authority, provider/tool/worker
activation, or legacy selector removal. EM4 shadow integration remains the next allowed
consumer slice after owner review and checkpoint commit.

## Run Identity

- `run_id`: `20260805-em3-runtime-mode-contract`
- `task_ref`: `/root/em1_runtime_review`
- `executor`: `Codex Agent Runtime implementation owner`
- `completed_at`: `2026-08-05T22:18:45+09:00`
- `branch`: `judangs/orca-harness-plugin`
- `observed_revision`: `02c5fbcbf40cc714f9ce530f85752cdcc5ac3187`
- `owner_contract`: `../20260805-em1-owner-contract/80-owner-contract-fan-in.md`
- `owner_contract_sha256`: `9ed5cdbedc862cfbb45440e307702d919947d116c3e4dca2827fc6d97f23925a`
- `commit_created`: `no`

The fan-in freezes baseline `241771a`; the observed HEAD contains later planning/evidence
commits but no pre-existing Agent Runtime EM3 source. Concurrent EM2 Conversation changes
were visible in the shared worktree and were not modified, formatted, staged, reverted, or
included in this implementation.

## Independent Review Remediation

The first independent review in `20-independent-review.md` returned EM3 for two blocking
findings. That review record remains unchanged and its `RETURN` verdict is not represented
as an independent PASS.

- B1 is remediated by validating a supplied transition capability decision at the
  `unknown` boundary, re-deriving the canonical decision from the requested target mode,
  capability requests, and workspace state, and accepting only an exact semantic match.
- Decision parsing now rejects duplicates within buckets, cross-bucket overlap, unknown
  capabilities/actions/stops, duplicate required actions, and malformed `zeroGrant`
  material before canonical comparison.
- Canonical re-derivation rejects target-mode-unsupported capabilities and preserves
  destructive denial/owner-decision/stop semantics plus workspace read/write
  degradation action and stop semantics. The transition returns the canonical snapshot,
  never the caller-owned object.
- B2 is remediated by requiring at least one non-blank value-free evidence reference on
  every capability request.
- Fifteen focused adversarial cases were added, raising the focused suite from 34 to 49
  tests. They cover empty capability evidence, duplicate/cross-bucket membership,
  decision/bucket/action/stop inconsistencies, destructive allow/degrade forgeries,
  workspace read/write action or stop omission, target-mode-unsupported capability, and
  privileged workspace/worker semantic forgeries.

## Files Written

Product source and tests:

- `apps/components/core-domain/agent-runtime/domain/execution-mode/harness-execution-mode.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-mode/runtime-mode-policy.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-mode/runtime-mode-transition.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-mode/index.ts`
- `apps/components/core-domain/agent-runtime/application/derive-runtime-execution-profile.ts`
- `apps/components/core-domain/agent-runtime/application/evaluate-runtime-mode-transition.ts`
- `apps/components/core-domain/agent-runtime/test/runtime-mode-contract.test.ts`

Evidence:

- `tmp/harness/execution-mode-routing/20260805-em3-runtime-mode-contract/10-implementation-report.md`

No `package.json`, export map, root facade, `inbound.ts`, `read-model.ts`, Chat Gateway,
Conversation, React, governance, provider, tool, sandbox, filesystem, or final-edge source
was changed by the EM3 owner.

## Implemented Contract

### Mode And Profile

- Added the closed `communication`, `single_task`, `loop`, and `deep_loop` vocabulary with
  fail-closed unknown-mode validation.
- Added the required non-colliding `RuntimeModeProfile` name. The legacy route-derived
  `RuntimeExecutionProfile` remains unchanged and compatibility-only.
- Added immutable per-mode model tier, reasoning effort, workflow shape, workspace
  requirement, context/token, cost, worker, retry, loop, and parallelism limits.
- Added `runtime-mode-policy-v1` policy version binding. Unknown explicit versions fail
  closed.
- Personal/caller budget input can only narrow each maximum. Widening and inconsistent
  worker/parallelism material are rejected.

### Workstream And Alias Boundary

- Added canonical `planning`, `design`, `implementation`, `frontend_implementation`,
  `backend_implementation`, and `review` workstreams.
- `communication` accepts no specialist workstream; `single_task` accepts at most one;
  `loop` and `deep_loop` accept unique phase/orchestration workstream sets.
- Added a pure `legacy_capability_field` normalizer:
  - `develop`, `development`, `developer` -> `implementation`;
  - `front`, `frontend` -> `frontend_implementation` only;
  - `back`, `backend` -> `backend_implementation` only;
  - `ui` -> `design` only;
  - canonical values remain canonical;
  - unknown values remain unrecognized.
- Normalization returns policy provenance, deprecation state, and `zeroGrant: true`. It has
  no mode, topology, gate, workspace, authority, provider, tool, agent, route, target, or
  prompt input/output and cannot dispatch work.
- `workspace_edit_plan` and `front` are rejected as canonical workstream inputs. Generic
  implementation is never expanded into frontend plus backend.

### Capability And Workspace Decision

- Added typed model, session-artifact, workspace read/write, local-read-tool, reviewer,
  worker, and destructive-external capability requests.
- Mode support rejects unsupported dispatch, such as worker dispatch in `single_task`.
- Workspace capability is an explicit consumed state. A workspace request with
  `not_requested` or a non-workspace request with any resolved workspace state is rejected.
- Missing read/write authority produces `allow_degraded` with an exact stop edge; it does
  not fabricate a workspace root or authority.
- Authorized state can satisfy the capability decision, but the profile/envelope remains
  `zeroGrant` and requires final-edge enforcement.
- Required destructive external capability remains `block` under both `enforced` and
  `development_open`.

### Transition

- Added a versioned transition record containing prior/requested/effective mode, reason,
  session state, capability decision, bounded budget, re-evaluation checks, and value-free
  evidence refs.
- A transition must carry the target profile's capability requests and workspace state.
  Its supplied decision is runtime-validated and compared with the decision freshly
  derived from the canonical target-mode policy; a mismatch fails closed as
  `transition_material_invalid`.
- Every one of the 16 prior/requested mode pairs is covered under valid bounded evidence.
- Cancelled, expired, and closed sessions remain on their prior mode and block.
- Automatic `communication -> single_task` blocks when privileged capability is present.
- Entry into `loop` or `deep_loop` requires context, capability, budget, and cancellation
  re-evaluation.
- `loop -> deep_loop` additionally requires an explicit deep-loop reason and fresh positive
  worker/cost budget.
- A blocking capability decision blocks the transition. Missing, malformed, unversioned,
  empty-evidence, inconsistent, or widened material throws `RuntimeModeContractError` with
  `wouldBlock: true`.

### Runtime Immutability And Safety

All returned mode material is immutable at runtime, not only defensively copied or typed
readonly:

- envelope and `RuntimeModeProfile`;
- workstream and capability-request arrays;
- each capability request and nested evidence refs;
- budget and workspace snapshots;
- capability decision and every nested decision/action array;
- transition result, checks, budget, evidence refs, and nested capability decision;
- alias normalization snapshot.

`Object.freeze` is applied at every listed level. Tests verify `Object.isFrozen` and verify
that array push and property assignment throw `TypeError`.

Every profile, envelope, capability decision, and transition records `zeroGrant: true`.
Profiles, envelopes, and transitions also record `hardSafety: 'preserved'` and
`finalEdgeEnforcement: 'required'`. No current provider, host, SDK, MCP, tool, network,
sandbox, route-session, cancellation, workspace writer, or final-edge implementation was
modified.

## Public And Dependency Audit

`PASS`:

- New domain code imports only the existing Runtime enforcement-posture type and sibling
  pure domain contracts.
- New application use cases depend on the new Runtime domain policy; they import no
  concrete adapter.
- No Conversation, Gateway, React, NestJS, SDK, filesystem, path, environment, or transport
  import occurs in the new source.
- No root facade, package subpath/export map, public inbound, public read-model, Socket,
  CLI, or React DTO changed.
- Gateway cannot select or activate these contracts yet because they are intentionally not
  exported through a public collaboration surface in EM3.

## Validation

### Focused contract tests

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 1 file, 49 tests. Coverage includes all modes, both postures for every
mode, workstream composition bounds, all eight retained aliases, canonical/unrecognized
labels, workspace degradation and explicit authorization states, destructive hard block,
budget narrowing/widening, runtime freeze behavior, all 16 transition pairs, invalid
session states, loop/deep-loop requirements, blocking capabilities, malformed material,
and the B1/B2 adversarial cases described above.

### Package typecheck

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Result: `PASS`.

### Package lint

```sh
npm --prefix apps/components/core-domain/agent-runtime run lint
```

Result: `PASS`.

### Package full regression

```sh
npm --prefix apps/components/core-domain/agent-runtime run test
```

The first sandboxed run reached 101 passing files and 1,026 passing tests but the existing
`runtime-host-invocation-admission.test.ts` loopback cases failed with `listen EPERM:
operation not permitted 127.0.0.1` (13 failed tests and 9 related unhandled errors). This
was an execution-environment restriction and not an EM3 assertion failure.

The exact package command was rerun with loopback permission outside that restriction.
Result: `PASS` — 102 files, 1,063 tests.

### Architecture fitness

```sh
PYTHONPYCACHEPREFIX=/tmp/orca-em3-remediation-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Format and diff checks

```sh
npx prettier --check \
  apps/components/core-domain/agent-runtime/domain/execution-mode \
  apps/components/core-domain/agent-runtime/application/derive-runtime-execution-profile.ts \
  apps/components/core-domain/agent-runtime/application/evaluate-runtime-mode-transition.ts \
  apps/components/core-domain/agent-runtime/test/runtime-mode-contract.test.ts
git diff --check
```

Result: `PASS`. The scoped Prettier check covers every EM3 product/test file. The shared
worktree status also shows concurrent EM2 Conversation files, which remain outside this
owner's change set.

## Source Provenance

| File                                  | SHA-256                                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| `harness-execution-mode.ts`           | `6bdaf385c82844768607d5d7b96b0ac10941ae4c691aba0e43729d629517b905` |
| `runtime-mode-policy.ts`              | `af4da9cfd3b9b1b5f76406a506e9e0548cfe22ce56ee155cccf99afa2f11bafb` |
| `runtime-mode-transition.ts`          | `984ad389835a3f35f1966c731875df77ed46d3bd5ed74fd79ed87b59ad18b611` |
| `domain/execution-mode/index.ts`      | `1127a072d6bd740020b62a523e59927268d95466a571867d01bbcde471a9d368` |
| `derive-runtime-execution-profile.ts` | `f1d17f6b826a628912821930dae9f5ed6b86c137938c14265499de32f65d70e1` |
| `evaluate-runtime-mode-transition.ts` | `e9c47884b74120e833771e4dbb81afc79b6450fd51321d4fc64d4af63382fc14` |
| `runtime-mode-contract.test.ts`       | `05572da98b5bba46161777dda91bc7e1f63e3a91147cea7b5efeeaa0816174af` |

These hashes bind the final formatted EM3 source and test bytes used by the successful
validation commands above.

## Residual Risk And Next Gate

- The contracts are intentionally internal. EM4 must define the approved public/package
  collaboration path before Gateway can consume them; this report does not imply an export.
- Existing broad route/work-area/flow inputs and legacy alias materialization remain active
  compatibility behavior. EM3 does not remove or reinterpret them.
- Existing `development_open` remains workspace-root-bound. D2 is still required for any
  request/session-scoped workspace-less campaign behavior.
- Positive workspace authority remains unavailable and blocked by D3.
- Pattern/loop/task/agent observation remains report-only until D5.
- Fixed numeric v1 budgets are conservative policy defaults. Any later tuning must stay
  versioned, immutable, bounded, and unable to widen hard safety or authority.

Stop and return if EM4 attempts to treat mode, workstream, alias, posture, workspace path,
or this zero-grant envelope as authority; duplicates Runtime profile derivation in Gateway;
changes effective behavior without shadow evidence; or bypasses current final-edge checks.
