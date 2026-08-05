# EM3 Agent Runtime Mode Contract Independent Re-Review

## Verdict

`PASS-INACTIVE` — the B1 semantic capability-decision finding and B2 empty-evidence
finding from `20-independent-review.md` are corrected. The transition boundary now
re-derives the target mode's canonical capability decision from validated capability
requests and workspace state, accepts only an exact semantic match, and returns the
canonical immutable zero-grant snapshot. Empty capability evidence fails closed.

EM3 remains additive and inactive. This verdict does not authorize Gateway activation,
public export or transport changes, positive workspace-authority activation,
provider/tool/worker execution, legacy-selector removal, or EM4-D5 implementation.

## Review Identity And Scope

- `run_id`: `20260805-em3-runtime-mode-contract-independent-re-review`
- `reviewer`: `/root/em3_independent_review`
- `reviewed_revision`: `02c5fbcbf40cc714f9ce530f85752cdcc5ac3187`
- `reviewed_owner_report`: `10-implementation-report.md`
- `return_report`: `20-independent-review.md`
- `active_plan`:
  `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`
- `frozen_owner_contract`:
  `../20260805-em1-owner-contract/80-owner-contract-fan-in.md`
- `product_source_modified_by_reviewer`: `no`
- `commit_created`: `no`

The re-review was limited to the seven new Agent Runtime EM3 product/test files and the
EM3 evidence packet. Concurrent Conversation/EM2 changes were not edited, formatted,
staged, reverted, or included.

## Return Finding Resolution

### B1. Semantic capability-decision validation

Status: `RESOLVED`.

The corrected transition input carries target `capabilityRequests`, `workspace`, and the
supplied `capabilityDecision` as unknown boundary material. Before transition policy is
evaluated, `validateRuntimeCapabilityDecision()` now:

1. validates the complete supplied decision shape and `zeroGrant: true` marker;
2. rejects duplicate capability IDs within a bucket;
3. rejects capability membership shared across allowed, degraded, and denied buckets;
4. rejects duplicate or malformed action entries and unknown stop-condition values;
5. re-derives the canonical decision through `RuntimeModePolicyCatalog` using the
   requested target mode, capability requests, and workspace state;
6. rejects target-mode-unsupported capability requests during canonical derivation;
7. compares decision kind, every capability bucket, required actions, and stop condition
   against the canonical result; and
8. returns the canonical decision rather than the caller-owned snapshot.

This closes the original forged-state paths:

- `external.destructive` cannot be forged into allowed or degraded; canonical derivation
  keeps it denied with owner-decision and `before_external_edge` semantics, and a required
  destructive capability blocks the transition;
- `allow`, `allow_degraded`, `require_approval`, or `block` cannot be paired with
  non-canonical bucket/action/stop material;
- workspace read/write degradation cannot omit or replace the canonical required action
  and stop edge;
- workspace or agent capabilities cannot be moved between buckets;
- an agent-worker capability cannot be admitted for `single_task`; and
- array order is non-authoritative, while membership and cardinality must remain exactly
  canonical.

The target budget is independently validated against the requested mode's immutable
maximum and may only narrow it. The profile catalog used for decision derivation is the
same versioned mode catalog used by profile derivation, so capability and budget material
remain correlated to the requested mode without duplicating policy in the transition
class.

The newly supplied workspace state is consumed validation material, not issued authority.
The policy creates no root or `authorityRef`, returns no workspace authority, and keeps the
transition and canonical decision `zeroGrant` with required final-edge enforcement.
Positive authority remains a D3/Gateway-owner responsibility and is not activated here.

### B2. Empty capability evidence

Status: `RESOLVED`.

`isValueFreeRefArray()` now requires `value.length > 0` in addition to a plain array and
non-blank string entries. A capability request with `evidenceRefs: []` therefore fails
closed as `capability_material_invalid` with `wouldBlock: true`. The focused suite includes
both the general malformed-material case and a dedicated assertion for this boundary.

Evidence remains value-safe references; the correction introduces no prompt, workspace
path, credential, secret, or authority value into evidence.

## Preserved EM3 Contract

- `RuntimeModeProfile` remains distinct from the unchanged legacy
  `RuntimeExecutionProfile` class.
- The four modes, six canonical workstreams, and eight normalization-only aliases are
  unchanged.
- Alias normalization cannot select a mode, topology, gate posture, workspace, authority,
  provider, tool, agent, or route.
- `development_open` remains orthogonal to profile and capability decisions.
- Workspace absence degrades at the exact read/write stop edge without fabricating a
  workspace or authority.
- Budgets remain bounded, narrow-only, fail-closed, and deeply immutable.
- The 16 mode pairs, cancelled/expired/closed sessions, loop re-evaluation, and
  loop-to-deep-loop reason/fresh-budget rules remain covered.
- Returned envelopes, profiles, transitions, decisions, arrays, checks, budgets, and
  evidence are deeply frozen.
- No Conversation, Gateway, React, provider, tool, MCP, network, sandbox, filesystem,
  workspace writer, cancellation/session, or final-edge implementation changed.
- No package export map, root facade, `inbound.ts`, `read-model.ts`, package manifest, root
  workspace, or public transport surface changed.

## Independent Validation

### Focused EM3 tests

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 1 file, 49 tests.

The 15 tests added after the first review cover empty capability evidence,
duplicate/cross-bucket membership, decision/bucket/action/stop inconsistencies,
destructive allow/degrade forgeries, workspace read/write action or stop omission,
target-mode-unsupported capability, and privileged workspace/worker bucket forgeries.

### Package typecheck and lint

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run lint
```

Result: `PASS` for both commands.

### Architecture fitness

```sh
PYTHONPYCACHEPREFIX=/tmp/orca-em3-rereview-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Format and diff integrity

```sh
npx prettier --check \
  apps/components/core-domain/agent-runtime/domain/execution-mode \
  apps/components/core-domain/agent-runtime/application/derive-runtime-execution-profile.ts \
  apps/components/core-domain/agent-runtime/application/evaluate-runtime-mode-transition.ts \
  apps/components/core-domain/agent-runtime/test/runtime-mode-contract.test.ts \
  tmp/harness/execution-mode-routing/20260805-em3-runtime-mode-contract/10-implementation-report.md \
  tmp/harness/execution-mode-routing/20260805-em3-runtime-mode-contract/20-independent-review.md
git diff --check
```

Result: `PASS`.

## Reviewed Source Provenance

| File                            | SHA-256                                                            |
| ------------------------------- | ------------------------------------------------------------------ |
| `runtime-mode-policy.ts`        | `af4da9cfd3b9b1b5f76406a506e9e0548cfe22ce56ee155cccf99afa2f11bafb` |
| `runtime-mode-transition.ts`    | `984ad389835a3f35f1966c731875df77ed46d3bd5ed74fd79ed87b59ad18b611` |
| `runtime-mode-contract.test.ts` | `05572da98b5bba46161777dda91bc7e1f63e3a91147cea7b5efeeaa0816174af` |

These hashes match the remediated owner report.

## Next Boundary

EM3 may be checkpointed as its own inactive source slice. EM4 shadow mapping is the next
allowed consumer step only after the EM2 checkpoint is also independently accepted.
Gateway integration must continue to treat Runtime as the mode/profile policy owner and
must not treat mode, workstream, alias, posture, workspace path, or a zero-grant envelope
as authority.
