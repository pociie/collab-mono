# Conversation Owner Contract Finding — Phase 2A

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`
- task_or_agent_ref:
  `task_540a6ef5d131` / `ctx_a855083176f1`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T12:15:47+09:00`
- run_kind: read-only owner-contract review
- files_written:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/10-conversation-contract-finding.md`
- authorization: no product, plan, public-contract, root-config, or Phase 2
  implementation edits were authorized

## evidence_reviewed

### run authority and architecture

- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/00-shared-evidence.md`
- `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`,
  especially Phase 2A, Phase 2C, G2, global stop conditions, and completion
  criteria
- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs`
- `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/20-runtime-owner-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/30-gateway-readiness-finding.md`

### conversation owner sources and surfaces

- `apps/components/core-domain/conversation/README.md`
- `apps/components/core-domain/conversation/package.json`
- `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
- `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-contract.ts`
- `apps/components/core-domain/conversation/domain/execution/route-control-plane.domain-policy.ts`
- `apps/components/core-domain/conversation/application/ports/inbound/route-instruction-request.ts`
- `apps/components/core-domain/conversation/application/use-cases/route-instruction-request-use-case.ts`
- `apps/components/core-domain/conversation/composition/instruction-routing.ts`
- `apps/components/core-domain/conversation/composition/index.ts`
- `apps/components/core-domain/conversation/{index.ts,inbound.ts,read-model.ts}`
- focused route contract, use-case, read-model, and control-plane tests

### adjacent consumer evidence

- Chat Gateway imports conversation route inputs through
  `@collab/feature-conversation/inbound`, route contracts/projections through
  `@collab/feature-conversation/read-model`, and factories through
  `@collab/feature-conversation/composition`.
- `conversation-module.providers.ts:86-88` currently selects
  `instructionRoutingUseCases().routeInstructionRequest`.
- Gateway route context and expectation projections currently read
  `routeContract.approvalPolicy`, `governanceOutcome`, `toolPolicy`, and
  topology directly. This confirms that changing only an internal conversation
  variable would not provide a usable Phase 2C contract.

## accepted_findings

### decision summary

The smallest safe owner value is a two-mode conversation posture:

```ts
type ConversationRouteGovernancePosture =
  | { readonly mode: 'enforced' }
  | { readonly mode: 'development_open' };
```

`enforced` is the default. The value contains no environment, process-variable,
SDK, provider, credential, gateway, campaign, expiry, or filesystem-root
meaning. Chat Gateway must validate those process and activation concerns
before selecting the owner-native value.

The evaluated decision is the current strict route compilation result. A
separate conversation policy derives the effective decision without mutating
the evaluated result. In this slice, only an ordinary workspace-edit approval
may differ under `development_open`; all hard-safety outcomes remain identical.

### current owner enforcement

| Rule or projection                   | Current behavior                                                                                                          | Owner conclusion                                                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `write-denied-cannot-upgrade`        | Explicit denied write intent lowers write authority to `plan_only`.                                                       | Always hard; posture may never restore write authority.                                                                                              |
| `workspace-write-requires-access`    | Missing workspace path or write access lowers authority; explicit access denial also sets `allowed=false`.                | Always hard; posture may not invent a root or access grant.                                                                                          |
| `agent-config-requires-approval`     | Agent configuration with write authority becomes `configuration_after_approval`.                                          | Hard in Phase 2A because the current vocabulary does not distinguish a harmless local preset from credentials, providers, or external configuration. |
| `high-risk-requires-human-interrupt` | High-risk write becomes `write_after_approval`.                                                                           | Always hard until a narrower owner vocabulary proves the action is local and reversible.                                                             |
| Route outcome projection             | Missing context, approval, human decision, workflow management, recovery, and explicit block become non-ready statuses.   | Only ordinary workspace `needs_approval` is a development-open candidate.                                                                            |
| Route execution policy               | Governed authority produces route-level tool and approval policy.                                                         | Conversation owns this route meaning; agent runtime still owns actual tool and sandbox enforcement.                                                  |
| Control-plane composition            | Approval policy produces permission surfaces; enabled workspace edit produces a visible no-approval coordination surface. | Effective control-plane material must be recomputed by conversation, not patched by gateway.                                                         |

Exact current anchors:

- protections:
  `agent-workflow-route-governance.domain-policy.ts:31-41,107-153`
- strict compilation and outcome:
  `agent-workflow-route-contract.ts:285-359,362-445`
- topology and execution policy:
  `agent-workflow-route-contract.ts:734-812`
- permission/control surfaces:
  `route-control-plane.domain-policy.ts:145-173`
- use-case and composition entry:
  `route-instruction-request-use-case.ts:19-75`;
  `composition/instruction-routing.ts:8-15`
- public surfaces:
  `inbound.ts:6-15`; `read-model.ts:16-162,256-313`;
  `composition/index.ts:1-30`; `package.json` exports

### exact proposed owner shape

The domain-owned evaluation should have this minimum shape:

```ts
type ConversationRouteGovernancePosture =
  | { readonly mode: 'enforced' }
  | { readonly mode: 'development_open' };

type ConversationRouteDisposition =
  | 'allow'
  | 'require_context'
  | 'require_approval'
  | 'require_review'
  | 'block';

interface ConversationRouteDecisionSnapshot {
  readonly disposition: ConversationRouteDisposition;
  readonly authority: AgentWorkflowActionAuthority;
  readonly routeContract: AgentWorkflowRouteContract;
}

interface ConversationRouteRuleEvaluation {
  readonly ruleId: string;
  readonly evaluatedDecision: ConversationRouteDisposition;
  readonly effectiveDecision: ConversationRouteDisposition;
  readonly hardSafety: boolean;
  readonly wouldBlock: boolean;
  readonly reason: string;
}

interface ConversationRouteGovernanceEvaluation {
  readonly posture: ConversationRouteGovernancePosture;
  readonly evaluatedDecision: ConversationRouteDecisionSnapshot;
  readonly effectiveDecision: ConversationRouteDecisionSnapshot;
  readonly wouldBlock: boolean;
  readonly ruleEvaluations: readonly ConversationRouteRuleEvaluation[];
}
```

Semantics:

- `evaluatedDecision` is the original/current strict owner decision.
- `effectiveDecision` is independently derived and never overwrites the
  evaluated snapshot.
- `effectiveDecision.routeContract` is a complete conversation-owned route
  contract, including effective topology, route tool policy, approval policy,
  governance outcome, and recomposed control-plane surfaces. Gateway must pass
  or project it; it must not merge individual fields.
- Top-level `wouldBlock` is true only when the evaluated disposition is not
  `allow` and the effective disposition is `allow`.
- Each rule evaluation records its own original/effective decision and hard
  classification even when another hard rule still prevents execution.
- Arrays and nested snapshots are copied so evidence cannot be mutated through
  the effective contract.

Disposition mapping remains owner-owned:

| `RouteGovernanceOutcomeStatus` | Disposition        |
| ------------------------------ | ------------------ |
| `ready`                        | `allow`            |
| `needs_context`                | `require_context`  |
| `needs_approval`               | `require_approval` |
| `review_required`              | `require_review`   |
| `blocked`                      | `block`            |

### bounded development-open transition

The only accepted differing transition for the first implementation slice is:

```text
routeKind = workspace_edit_plan
and evaluated approvalKind = workspace_edit
and evaluated authority = write_after_approval
and evaluated allowed = true
and missing context is empty
and user writePermission is not denied
and workspace path exists
and hasWriteAccess is true
and risk is not high

evaluated: require_approval / workspaceEdit=approval_required
effective: allow / workspaceEdit=enabled
wouldBlock: true
```

Conversation must recompute the effective route contract from the effective
authority. For the accepted transition this removes the approval requirement,
restores the judgement's non-interrupt topology, produces `ready`, and emits
the existing workspace-edit visibility surface with
`recommendedAction=resume_without_approval`.

The effective evidence may state that a validated development posture removed
an ordinary route approval. Actor, campaign, environment, expiry, and rollback
evidence are later gateway-owned activation/projection inputs; they do not
belong in this domain value.

### hard-safety rules

The following remain unchanged in both decisions:

1. Explicit user write denial, including denial that already caused the
   incoming judgement to be read-only and therefore produced no current policy
   adjustment.
2. Missing workspace path, missing required context, or
   `hasWriteAccess=false`.
3. Any current `allowed=false` route governance outcome.
4. High-risk approval and human-interrupt topology.
5. Agent configuration approval until a separate typed capability can exclude
   credentials, providers, remote tools, and external configuration.
6. Approval-flow, workflow-management, failure-recovery, or another route that
   requires a human/reviewer decision.
7. Any route other than the specifically accepted ordinary
   `workspace_edit_plan` transition.
8. Unknown posture. The domain constructor/parser must reject it rather than
   defaulting an unknown value to open.

The evaluation must record `write-denied-cannot-upgrade` as a hard rule even
when authority was already read-only and the legacy `policyAdjustments` array
is empty. This closes an evidence gap without changing the evaluated route
contract.

### owner and non-owner boundaries

Conversation owns:

- posture vocabulary and default;
- route rule classification;
- original/effective authority, topology, route tool policy, approval policy,
  governance outcome, and control-plane material;
- route-level `wouldBlock` and rule evidence;
- preservation of explicit user denial.

Conversation does not own:

- `process.env`, production/local/test detection, startup validation, campaign
  id, expiry, rollback command, or selected workspace paths;
- model SDKs, provider-native tools, MCP, credentials, filesystem sandboxing,
  runtime grants, driver execution, or host enforcement;
- Socket.IO/CLI event mapping or gateway internal evidence transport.

Chat Gateway may:

- validate process and campaign configuration;
- map the validated mode to the exact conversation posture value;
- invoke the conversation composition contract;
- use `effectiveDecision.routeContract` and retain/project both decisions.

Chat Gateway must not:

- infer which approval is relaxable;
- reconstruct an effective route contract;
- upgrade denial, access, high-risk, agent configuration, or review outcomes;
- treat support-lane readiness as route authority.

Agent runtime consumes the effective conversation route meaning but continues
to enforce its own hard safety. A conversation effective allow is not a runtime
grant.

### internal versus composition-facing decision

The policy implementation and value types can remain internal to the
conversation package, but the capability cannot remain wholly internal.
Phase 2C needs both an input seam for the validated posture and an output seam
for the owner-produced effective route.

Use the existing `instructionRoutingUseCases` composition export. Do not add a
package subpath, root export, neutral shared contract, or fields to
`AgentWorkflowRouteContract`, `RouteInstructionRequestOutput`, or public socket
payloads.

The smallest additive composition shape is:

```ts
interface GovernedRouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): {
    readonly route: RouteInstructionRequestOutput;
    readonly routeGovernance: ConversationRouteGovernanceEvaluation;
  };
}

interface InstructionRoutingUseCases {
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly governedRouteInstructionRequest: GovernedRouteInstructionRequest;
}

function instructionRoutingUseCases(input?: {
  readonly routeGovernancePosture?: ConversationRouteGovernancePosture;
}): InstructionRoutingUseCases;
```

Compatibility requirements for this shape:

- `instructionRoutingUseCases().routeInstructionRequest` is the existing
  strict use case and returns the exact existing output.
- Omitted posture means `{mode: 'enforced'}`.
- The new governed use case returns the current strict result under `route`
  and the two-decision envelope under `routeGovernance`.
- No new named export is added to `composition/index.ts`; the already allowed
  `instructionRoutingUseCases` export exposes the additive bundle shape.
- The change is still a public composition-signature change and therefore
  requires explicit conversation-owner/G2 acceptance. It is not an internal
  refactor.

## compatibility

- Default/omitted and explicit `enforced` must be deeply equal to current route
  output, including route kind, topology, policies, governance outcome,
  control-plane surfaces, trace ids, and ordering.
- Existing `routeInstructionRequest` remains unchanged for conversation E2E and
  any non-gateway caller.
- Existing `AgentWorkflowRouteContract`, inbound, read-model, package exports,
  root facade, and composition export names remain unchanged.
- Current policy rule ids and Korean reason strings remain stable in the
  evaluated contract.
- `development_open` never mutates the evaluated contract, intent, judgement,
  or policy adjustment arrays.
- Gateway must opt into `governedRouteInstructionRequest`; no process-wide
  implicit open behavior is introduced by installing the conversation change.
- Existing conversation read-model projections continue to describe the
  contract supplied to them. Phase 2C must deliberately choose evaluated or
  effective material rather than relying on an ambient mode.

## accepted_behaviors

- Add the internal owner posture and two-decision evaluation.
- Preserve strict route compilation as the evaluated/original decision.
- Permit only an ordinary non-high-risk workspace edit approval to become an
  effective allow under a validated `development_open` posture.
- Produce a complete owner-built effective route contract.
- Preserve hard-rule evidence even when no legacy authority adjustment was
  necessary.
- Extend the existing composition bundle additively after owner/G2 acceptance.

## rejected_behaviors

- Rejected: put `NODE_ENV`, `COLLAB_GATE_ENFORCEMENT_MODE`, campaign, provider,
  SDK, root-path, or socket vocabulary in conversation domain/application code.
- Rejected: make `development_open` the default or treat an unknown posture as
  enforced/open silently.
- Rejected: rewrite `routeContract` in place and lose the strict result.
- Rejected: let gateway merge strict contract fields into an effective route.
- Rejected: downgrade explicit denial, missing/access-denied workspace,
  high-risk, agent configuration, review, recovery, or workflow-management
  decisions.
- Rejected: treat every `needs_approval` as equivalent.
- Rejected: overload agent-runtime `strict|guided|loosePersonal` tool profiles.
- Rejected: add `shared/gate-contracts`, a new package subpath, public socket
  fields, or root configuration in this slice.
- Rejected: infer product P1-P4 authorization from this finding.

## smallest_implementation_file_set

The bounded owner implementation should touch only:

1. New internal
   `domain/execution/conversation-route-governance-posture.domain-policy.ts`
   for posture validation, hard-rule classification, disposition mapping, and
   evaluated/effective snapshots.
2. `domain/execution/agent-workflow-route-contract.ts` only as needed to expose
   an internal compilation material/result seam that can build complete
   evaluated and effective contracts without duplicating route semantics.
3. `application/use-cases/route-instruction-request-use-case.ts` to compose the
   existing strict route result with the internal evaluation use case while
   keeping the existing factory behavior unchanged.
4. `composition/instruction-routing.ts` for the optional posture input and
   additive `governedRouteInstructionRequest` collaboration.
5. `test/agent-workflow-route-contract.test.ts` for policy/evaluation rules.
6. `test/route-instruction-request-use-case.test.ts` for default parity,
   composition opt-in, and complete effective-contract behavior.

Do not touch:

- `package.json`, `index.ts`, `inbound.ts`, `read-model.ts`, or
  `composition/index.ts`;
- `module-boundary-map.mjs`, root workspace/TypeScript/Turbo/CI files;
- Chat Gateway or agent-runtime in the conversation-owned implementation
  slice;
- public socket/CLI payloads or the selected plan.

If implementation cannot satisfy the contract with this file set, stop and
open a public-contract decision rather than expanding opportunistically.

## focused_tests

Required Phase 2A tests:

1. Omitted posture and explicit `enforced` return current strict output exactly.
2. All existing focused route tests remain unchanged and pass.
3. Ordinary workspace approval under `development_open` preserves evaluated
   `needs_approval` and produces effective `ready`, `workspaceEdit=enabled`,
   no approval, restored non-interrupt topology, and `wouldBlock=true`.
4. Explicit user denial remains disabled in both decisions, including when a
   supplied judgement asks for `write_granted`.
5. Explicit denial already represented as read-only still emits hard-rule
   evaluation evidence.
6. `hasWriteAccess=false` and missing workspace context remain blocked/non-ready
   in both decisions.
7. High-risk and agent-configuration approval remain required in both
   decisions.
8. Review, workflow-management, failure-recovery, and approval-flow remain
   non-ready.
9. Unknown posture construction fails closed.
10. Evaluated/effective snapshots and arrays do not alias.
11. The existing `routeInstructionRequest` composition property has unchanged
    behavior; only the governed property exposes posture evaluation.
12. Strict composition-surface fitness still sees the same named exports.

Validation commands for the implementation slice:

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test -- \
  test/agent-workflow-route-contract.test.ts \
  test/route-instruction-request-use-case.test.ts \
  test/route-execution-expectation-read-model.test.ts \
  test/route-control-plane-domain-policy.test.ts
node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
```

Run the full conversation package test suite before owner acceptance. Run wider
gateway tests only in the later Phase 2C consumer slice.

## validation_refs

Review-time baseline validation used Node `v22.23.1` and npm `10.9.8`:

```text
npm --prefix apps/components/core-domain/conversation run typecheck
Result: pass.

npm --prefix apps/components/core-domain/conversation run test -- \
  test/agent-workflow-route-contract.test.ts \
  test/route-instruction-request-use-case.test.ts \
  test/route-execution-expectation-read-model.test.ts \
  test/route-control-plane-domain-policy.test.ts
Result: 4 files passed, 45 tests passed.

node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
Result: pass.
```

These commands validate the current strict baseline and public composition
surface only. No proposed Phase 2A implementation exists yet.

## unresolved_decisions

1. Conversation owner and G2 must accept the additive signature of the existing
   `instructionRoutingUseCases` composition contract before implementation.
2. Phase 2C must decide the gateway-local adapter/token shape that consumes the
   governed composition result without redefining conversation meaning.
3. Agent configuration remains hard until an owner vocabulary can distinguish
   bounded local presets from credential/provider/external changes.
4. High-risk remains hard until risk classification can distinguish local
   reversible edits from external or irreversible actions.
5. The current gateway does not pass `hasWriteAccess` in its opening or
   structured route requests. Phase 2C must supply real owner input rather than
   relying on the current compiler default that treats a workspace path as
   write access.
6. Whether per-rule evidence needs a stable policy version is a G2/fan-in
   decision; absence of a version must not delay strict-parity implementation,
   but it must veto rollout claims that require replay compatibility.

## stop_conditions

Stop Phase 2A implementation or G2 acceptance if:

- owner acceptance for the existing composition-signature change is absent;
- a new public subpath, named composition export, route-contract field, inbound
  field, read-model field, or root-governance edit becomes necessary;
- strict/omitted output changes;
- `development_open` enters through environment or gateway vocabulary in
  conversation domain/application code;
- gateway would need to reconstruct the effective route;
- explicit denial, workspace access/context, high-risk, agent configuration,
  or review/recovery behavior can be widened;
- the effective decision lacks complete original/effective/rule evidence;
- unknown posture, production activation, campaign scope, or expiry can fail
  open at the eventual gateway mapping;
- conversation effective allow is treated as an agent-runtime grant;
- tests require updating existing strict expectations instead of adding
  posture-specific expectations;
- product P1-P4 work, public socket changes, SDK/provider activation, or other
  non-selected scope is pulled into the slice.

## residual_risk

- Conversation currently treats an available workspace path as write access
  when `hasWriteAccess` is omitted. The posture must not hide that existing
  caller gap.
- Current high-risk classification and route capability vocabulary are not
  precise enough to safely open agent configuration or generic approvals.
- Gateway has several direct readers of strict route contract fields. Phase 2C
  needs a deliberate evaluated/effective handoff and cannot assume one
  projection controls every consumer.
- A composition-only result avoids public route/socket changes but is still a
  collaboration contract; compatibility tests and owner acceptance are
  mandatory.
- This review proves current strict behavior, not development-open runtime
  safety. Agent-runtime host enforcement gaps remain independent stop
  conditions.

## no_product_edits

This review wrote only the assigned finding packet. It did not edit product
source, plan source, public contracts, package exports, root configuration,
tests, gateway code, agent-runtime code, CI, deployment, or any other packet.
