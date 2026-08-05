# Conversation Strict-Parity Owner Contract Implementation Report

## outcome

`PASS`

The approved additive Conversation owner contract is implemented on the
existing `./composition` surface. Omitted posture is normalized to
`{ mode: 'enforced' }`; `{ mode: 'development_open' }` is observable evidence
only. Evaluated and effective authority, disposition, complete route contract,
tool policy, approval policy, topology, governance outcome, and control-plane
material remain behaviorally identical in both modes. No currently blocked,
context-gated, approval-gated, or review-gated route becomes allowed.

## execution_provenance

- Date: `2026-07-27`
- Task / dispatch: `task_479292bbcda7` / `ctx_16fbe9dd7a0e`
- Worker terminal: `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`
- Coordinator terminal: `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Runtime: Node `v22.23.1`, npm `10.9.8`
- Authority read before editing:
  - repository `AGENTS.md`
  - `docs/architecture/module-operating-model.md`
  - `docs/operations/agent-workflow.md`
  - active implementation plan
  - public-contract decision packet `90`
  - independent final review `92`
  - approval record `93`

## changed_paths

Product and focused-test changes are limited to the six authorized
Conversation paths:

1. `apps/components/core-domain/conversation/domain/execution/conversation-route-governance-posture.domain-policy.ts`
2. `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-contract.ts`
3. `apps/components/core-domain/conversation/application/use-cases/route-instruction-request-use-case.ts`
4. `apps/components/core-domain/conversation/composition/instruction-routing.ts`
5. `apps/components/core-domain/conversation/test/agent-workflow-route-contract.test.ts`
6. `apps/components/core-domain/conversation/test/route-instruction-request-use-case.test.ts`

This report is the only additional changed path.

## contract_semantics

### posture and composition

- Added the exact two-value owner posture:
  `enforced | development_open`.
- Omission produces an immutable enforced posture.
- Unknown, malformed, or extended posture objects fail with the stable
  `conversation_route_governance_posture_invalid` error.
- `instructionRoutingUseCases(input?)` preserves the existing
  `routeInstructionRequest` operation and additively returns
  `governedRouteInstructionRequest`.
- No new package export path or named composition export was added.

### governed result

The governed operation returns:

- the unchanged `RouteInstructionRequestOutput` as `route`; and
- owner-produced `routeGovernance` containing posture, evaluated decision,
  effective decision, top-level `wouldBlock`, and per-rule evaluations.

The disposition mapping is owner-owned and exact:

| Existing governance status | Governed disposition |
| --- | --- |
| `ready` | `allow` |
| `needs_context` | `require_context` |
| `needs_approval` | `require_approval` |
| `review_required` | `require_review` |
| `blocked` | `block` |

The compiler now exposes an internal compilation result containing the already
computed governed decision beside the unchanged route contract. This lets the
governed use case carry exact final authority rather than inferring it from
tool or approval projections. The legacy compiler and use-case wrappers still
return their original shapes.

### strict parity and evidence

- `effectiveDecision` is independently constructed from the strict result and
  is deep-equal to `evaluatedDecision` in both modes.
- The evaluated and effective snapshots and every nested route-contract array
  and object are independently cloned and deeply frozen.
- Evaluated and effective snapshots do not alias each other or the legacy
  route output.
- Top-level and rule-level `wouldBlock` are `false` throughout this strict-only
  slice.
- Ordinary, non-high-risk workspace approval is observable as a non-hard
  future candidate, but its effective disposition remains
  `require_approval`, workspace edit remains `approval_required`, and approval
  remains required.
- Explicit user denial is recorded as hard safety even when the input
  judgement was already read-only and the legacy adjustment list is empty.
- Missing workspace/access, high-risk approval, agent configuration,
  missing-context, review, workflow/recovery, and blocked outcomes remain
  strict.
- Evidence reasons are stable owner reason codes and contain no environment,
  campaign, SDK, provider, credential, filesystem root, prompt, or socket
  meaning.

## compatibility_evidence

- The legacy operation returns exactly the pre-existing six keys:
  `intent`, `signalProfile`, `continuationSignal`, `route`, `routeContract`,
  and `requestRef`.
- A focused test executes the same input through the legacy operation and the
  governed result's `route` and proves deep equality.
- The existing `compileAgentWorkflowRouteContract` signature and result remain
  unchanged.
- All 187 package tests pass, including existing deterministic, structured,
  denial, context, approval, high-risk, recovery, topology, tool-policy, and
  control-plane cases.
- Build declarations confirm the existing composition function carries the
  additive input and result without a package-export-map change.

## validation_evidence

All commands used Node 22 and npm 10.

| Command | Result |
| --- | --- |
| `npm --prefix apps/components/core-domain/conversation test -- --run test/agent-workflow-route-contract.test.ts test/route-instruction-request-use-case.test.ts` | PASS, 2 files / 40 tests |
| `npm --prefix apps/components/core-domain/conversation test` | PASS, 32 files / 187 tests |
| `npm --prefix apps/components/core-domain/conversation run typecheck` | PASS |
| `npm --prefix apps/components/core-domain/conversation run build` | PASS |
| `npm --prefix apps/components/core-domain/conversation run lint` | PASS |
| `node governance/public-surfaces/package-export-surface-fitness.mjs --strict` | PASS |
| `node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict` | PASS |
| `node governance/public-surfaces/package-public-import-fitness.mjs --strict` | PASS |
| `node governance/hexagonal-architecture/composition-boundary-fitness.mjs --strict` | PASS |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict` | PASS |
| `git diff --check` | PASS |

The package-wide Prettier check reports the repository's existing Conversation
format drift across hundreds of pre-existing source, generated, and fixture
files. Formatting was therefore confined to the authorized implementation
paths; no unrelated file was changed to address that baseline.

## risks_and_stop_conditions

- `development_open` does not relax a route. Any later change that makes an
  evaluated non-allow disposition effective `allow` requires a separate
  activation decision and validation.
- The legacy behavior that can infer write access from workspace-path presence
  is intentionally unchanged here. Packet `90` assigns the authority-grade
  correction to later Gateway/owner collaboration; this slice does not claim
  to solve it.
- Gateway environment/campaign/root/expiry/rollback validation and private
  evidence remain outside this Conversation posture.
- Any request to add environment, provider, SDK, Gateway, socket, tool,
  credential, MCP, grant, or capability meaning to this posture is a stop
  condition.

## diff_scope

No package index, package export map, dependency, lockfile, boundary map, root
configuration, Agent Runtime, Chat Gateway, A4, provider, MCP, tool, socket,
credential, capability activation, Track B, or P1-P4 file was edited by this
implementation.
