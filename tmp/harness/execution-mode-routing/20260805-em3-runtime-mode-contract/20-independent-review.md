# EM3 Agent Runtime Mode Contract Independent Review

## Verdict

`RETURN` — the additive EM3 structure, mode/workstream vocabulary, immutable budget
envelope, and non-activation boundary are sound, but the transition boundary does not yet
fail closed for a semantically forged capability-decision snapshot. A second evidence
validation gap also contradicts the implementation report. EM3 must not be checkpointed
as PASS until both findings below are corrected and independently revalidated.

This verdict does not authorize Gateway activation, public export changes, positive
workspace authority, provider/tool/worker activation, legacy-selector removal, or any
EM4-D5 work.

## Review Identity And Scope

- `run_id`: `20260805-em3-runtime-mode-contract-independent-review`
- `reviewer`: `/root/em3_independent_review`
- `reviewed_revision`: `02c5fbcbf40cc714f9ce530f85752cdcc5ac3187`
- `reviewed_owner_report`: `10-implementation-report.md`
- `active_plan`:
  `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`
- `frozen_owner_contract`:
  `../20260805-em1-owner-contract/80-owner-contract-fan-in.md`
- `product_source_modified_by_reviewer`: `no`
- `commit_created`: `no`

The review was limited to the seven new Agent Runtime EM3 product/test files and the owner
report. Concurrent Conversation/EM2 changes were not edited, formatted, staged, reverted,
or included in this review.

## Blocking Findings

### B1. Capability decisions are shape-checked but not semantically validated

Severity: `HIGH` / blocking.

`runtime-mode-transition.ts:189-248` validates that a supplied `unknown`
`capabilityDecision` has known fields and enum values. It rejects duplicates inside each
individual capability array, but it does not validate the decision as an owner-consistent
snapshot:

- `allowedCapabilityIds`, `degradedCapabilityIds`, and `deniedCapabilityIds` need not be
  mutually disjoint;
- `external.destructive` can appear in `allowedCapabilityIds` or
  `degradedCapabilityIds`;
- `decision: 'allow'` can coexist with denied/degraded capabilities, required actions, or
  a stop condition;
- `allow_degraded`, `require_approval`, and `block` need not have the capability/action/stop
  material required by their meaning;
- workspace degradation need not carry its required read/write stop edge;
- a capability unsupported by the requested mode can be supplied as allowed or degraded;
- the supplied decision is not correlated to the requested mode's policy/profile except
  for the separately validated maximum budget.

`runtime-mode-transition.ts:338-340` blocks only when the caller-supplied decision literal
is already `block`. The privileged-capability scan at lines 379-391 is used only for the
special automatic `communication -> single_task` rule. Consequently an explicit
transition can accept an `allow` snapshot whose allowed set contains
`external.destructive`, and can return `decision: 'allow'` with the requested mode as the
effective mode. The literal `zeroGrant`, `hardSafety: 'preserved'`, and
`finalEdgeEnforcement: 'required'` fields do not repair that accepted semantic
inconsistency.

This violates the frozen requirements that malformed transition material fail closed,
destructive capability remain a hard safety floor, the capability decision match the
bounded requested profile, and the final stop edge remain enforceable. The risk exists at
the new application use-case boundary because its input deliberately accepts `unknown`
material; it cannot be dismissed as a TypeScript-only impossible state.

Required correction:

1. Validate cross-array disjointness and complete decision/bucket/action/stop-condition
   consistency before transition evaluation.
2. Reject or hard-block destructive capability unless it is in the denied set with an
   owner-decision outcome and `before_external_edge` stop condition.
3. Require degraded workspace capabilities to carry the correct mutation/read stop edge.
4. Check every supplied capability against the requested mode's supported capability
   catalog without treating that check as an authority grant.
5. Prefer accepting an owner-produced opaque/branded decision or re-deriving the decision
   from validated request material; in either case retain runtime validation at an
   `unknown` boundary.
6. Add negative tests for cross-bucket overlap, duplicate semantic membership,
   destructive allow/degrade, inconsistent decision/arrays/actions/stop condition,
   workspace degradation without a stop edge, and capability unsupported by the target
   mode.

### B2. Empty capability evidence is accepted

Severity: `MEDIUM` / blocking under the frozen evidence contract.

`runtime-mode-policy.ts:448-453` implements `isValueFreeRefArray()` with `Array.every()`
but no non-empty-length check. Therefore a capability request with `evidenceRefs: []` is
accepted and can contribute to an allowed/degraded/denied decision. The focused malformed
material test covers a missing capability-request shape and an empty transition-level
evidence array, but not an empty capability-request evidence array.

This conflicts with the owner report's claim that empty-evidence material fails closed and
with the EM1 requirement that capability and transition decisions carry value-free
evidence. “Value-free” constrains the contents of a reference; it does not make the
evidence set optional.

Required correction:

1. Require at least one non-blank capability evidence reference.
2. Add a focused negative test for `evidenceRefs: []` and retain the existing non-blank
   reference validation.
3. Keep evidence references value-safe; do not replace the missing ref with prompt,
   workspace path, credential, or authority values.

## Confirmed Contract Properties

The following parts match the active plan and EM1 fan-in:

- The new name is `RuntimeModeProfile`; the existing `RuntimeExecutionProfile` class at
  `domain/runtime-session/runtime-execution-plan.ts` is unchanged and there is no name
  collision.
- The four closed modes and the six canonical workstreams are present.
- All eight retained aliases normalize to exactly one canonical workstream. The
  normalization result contains no route, topology, gate-posture, workspace, authority,
  provider, tool, or dispatch output and remains `zeroGrant`/normalization-only.
- Generic implementation does not expand to frontend plus backend, and legacy aliases are
  rejected as canonical workstream input.
- `development_open` is carried orthogonally. The tests establish the same execution and
  capability decision for both postures, and destructive capability remains blocked in
  profile derivation.
- Workspace is represented as consumed explicit state. Missing authority degrades and
  records a stop condition; no workspace root or authority is synthesized by the catalog.
- Mode budgets are bounded, can only narrow, reject widening/inconsistent parallelism,
  and are deeply frozen in returned material.
- The 16 prior/requested mode pairs are exercised. Cancelled, expired, and closed sessions
  stay on the prior mode; loop/deep-loop entry requires re-evaluation; loop-to-deep-loop
  requires an explicit reason and fresh positive worker/cost budget.
- Returned profiles, envelopes, transitions, nested arrays, evidence arrays, workspace
  snapshots, decisions, checks, and budgets are deeply frozen.
- No existing provider, tool, SDK, MCP, network, sandbox, filesystem, route-session,
  cancellation, workspace writer, or final-edge implementation was changed.
- No package export map, root facade, `inbound.ts`, `read-model.ts`, Gateway, Conversation,
  React, or public transport surface was changed by the EM3 owner.
- New domain files depend only on sibling Runtime domain language and the existing Runtime
  enforcement-posture type; new application use cases depend inward on the Runtime domain
  policy and no concrete adapter.

These confirmations are not sufficient for PASS while B1 and B2 remain open.

## Independent Validation

### Focused EM3 test

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 1 file, 34 tests.

The green suite demonstrates the positive contracts listed above, but contains no
negative case for B1's semantic decision inconsistencies or B2's empty capability
evidence.

### Package checks

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run lint
```

Result: `PASS` for both commands.

### Architecture fitness

The first sandboxed command:

```sh
node governance/governance-fitness.mjs
```

reached the harness Python compilation check but failed because the system Python tried to
write bytecode under the host cache path, which is outside the writable sandbox. The same
unchanged governance check was rerun with an isolated cache:

```sh
PYTHONPYCACHEPREFIX=/tmp/orca-em3-pycache node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Format and diff integrity

```sh
npx prettier --check \
  apps/components/core-domain/agent-runtime/domain/execution-mode \
  apps/components/core-domain/agent-runtime/application/derive-runtime-execution-profile.ts \
  apps/components/core-domain/agent-runtime/application/evaluate-runtime-mode-transition.ts \
  apps/components/core-domain/agent-runtime/test/runtime-mode-contract.test.ts
git diff --check
```

Result: `PASS`.

## Re-Review Entry Criteria

Return for independent review after B1 and B2 are corrected without changing public
surfaces or activating the profile. The re-review must repeat the 34 existing focused
tests plus the new negative cases, package typecheck/lint, governance fitness with the
isolated Python cache, Prettier, and `git diff --check`.

Any fix that changes Gateway behavior, public transport, export maps, current final-edge
code, positive workspace authority, provider/tool registration, or Conversation source is
outside EM3 and must stop for a separate gate.
