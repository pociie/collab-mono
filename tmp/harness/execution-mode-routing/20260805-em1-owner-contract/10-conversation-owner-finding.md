# EM1 Conversation Owner Finding

## Verdict

`PASS` for D0 owner-contract fan-in. Conversation can expose a narrow purpose/control
decision while legacy route output remains unchanged for Gateway compatibility. This PASS
does not authorize effective mode selection, public Socket/CLI changes, gate relaxation,
or workspace mutation. It is conditional on the move/remove boundaries and vetoes below
being preserved by EM2-EM6.

## Provenance

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_conversation_review`
- `task_or_agent_ref`: `em1_conversation_review`
- `reviewed_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `started_at`: `2026-08-05T21:34:00+09:00`
- `completed_at`: `2026-08-05T21:38:00+09:00`
- `evidence_inspected`:
  - EM0 packets `00-shared-evidence.md`, `01-consumer-inventory.md`, and
    `90-em0-validation-report.md`;
  - active execution-mode-routing plan, module operating model, agent workflow runbook,
    and module boundary map;
  - Conversation route contract, judgement, governance, control-plane, correlation,
    continuation, coordination, halt, inbound, composition, and public read-model sources;
  - Gateway production consumers of the Conversation inbound and read-model surfaces;
  - eight focused Conversation test files covering route compilation, control surfaces,
    public projections, request routing, halt, approval, and coordination rejection.
- `files_written`: this finding only
- `provenance_check`: no product source or test file was changed; the focused suite passed
  with 8 files and 70 tests

## Reviewed Current State

The current `AgentWorkflowRouteContract` combines conversation meaning with runtime
decisions. It exposes route kind, topology, selected agents, model/provider, context,
tool policy, approval policy, governance outcome, control plane, and trace in one object
(`agent-workflow-route-contract.ts:100-139`). Its compiler consumes workspace path/write
access, available agents, provider/model, and structured runtime judgement
(`agent-workflow-route-contract.ts:262-277`) and emits runtime decisions
(`agent-workflow-route-contract.ts:301-377`).

This is active behavior, not dead code:

- UI/workspace edit targets choose `orchestrator_worker`; other edit targets choose
  `evaluator_optimizer`, and review chooses `parallel`
  (`agent-workflow-route-contract.ts:537-548`).
- agent selection and the `runtime-dynamic` fallback are Conversation-owned
  (`agent-workflow-route-contract.ts:692-750`).
- model tier, tool policy, workspace edit capability, and approval policy are compiled by
  Conversation (`agent-workflow-route-contract.ts:356-364`, `783-830`).
- the public read model projects topology, selected agents, model tier, tool policy, and
  execution readiness (`read-model.ts:16-63`) and a topology-derived workflow expectation
  (`read-model.ts:65-161`).
- Gateway imports these contracts through the intended `inbound`, `read-model`, and
  `composition` subpaths, but at least fourteen non-test Gateway files still depend on the
  broad route types or projections. `PromptRouteContext` copies topology, agents, model,
  approval, and context into runtime snapshots
  (`prompt-route-context.ts:40-73`), while execution authority is derived from route/tool
  policy and control surfaces (`route-execution-authority-assessment.ts:41-165`).

The current source therefore supports a strangler migration, not immediate removal.

## Accepted Conversation Contract

Conversation owns what the request means and what user-controlled conversation action is
being taken. The EM2 contract must preserve the following semantic separation:

```ts
type ConversationPurpose = 'communication' | 'task' | 'loop' | 'workflow_control';

type ConversationControlKind =
  | 'none'
  | 'inspect_status'
  | 'continue'
  | 'approve'
  | 'reject'
  | 'cancel'
  | 'recover';

interface ConversationPurposeDecision {
  readonly requestRef: ConversationRequestRef;
  readonly purpose: ConversationPurpose;
  readonly control: ConversationControlKind;
  readonly confidence: number;
  readonly evidenceIds: readonly string[];
  readonly continuation: ContinuationSignal;
  readonly userWriteConstraint: 'granted' | 'denied' | 'ask_first' | 'not_applicable';
}
```

Names may be mechanically refined during EM2, but the field responsibilities are frozen:

- `purpose` describes communication, bounded task, planned loop, or workflow-control
  meaning; it is not `HarnessExecutionMode`.
- `control` describes the requested conversation transition. Approval/rejection/cancel
  remain explicit and cannot be inferred later from a runtime topology.
- confidence and evidence belong to purpose classification and cannot contain provider,
  model, topology, agent, tool, gate-posture, path, or authority decisions.
- `userWriteConstraint` records the user's expressed constraint. It is not workspace
  authority and cannot be upgraded by Gateway or Runtime.
- request and continuation refs preserve correlation; Runtime session binding remains a
  Gateway responsibility.

EM2 should expose this as a pure domain decision, an inbound use case, and an immutable
read model. It must dual-project the existing `RouteInstructionRequestOutput` unchanged
during the compatibility window rather than adding an inbound `executionMode` field.

## Keep / Move / Compatibility / Remove Classification

| Current concern or field                                                  | Disposition                   | Required boundary                                                               |
| ------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------- |
| request content signals, target evidence, confidence, purpose reasoning   | keep/narrow                   | Conversation purpose evidence only                                              |
| `requestRef`, task correlation, continuation signal                       | keep                          | Conversation meaning; Gateway binds runtime session                             |
| status, continue, approval, rejection, cancel, recovery meaning           | keep                          | narrow `ConversationControlKind` and settlement contracts                       |
| explicit write denial/ask-first/grant language                            | keep as constraint            | never represent effective authority                                             |
| coordination open/resolved/rejected/expired state and user settlement     | keep                          | Conversation-owned coordination meaning                                         |
| `routeKind` and `AgentWorkflowPrimaryIntent`                              | compatibility-only            | Gateway anti-corruption input until purpose consumers migrate                   |
| `workflowTopology`, complexity used to choose topology                    | move                          | Agent Runtime execution profile                                                 |
| `selectedAgentIds`, `selectedAgents`, `AgentRoutingCapability`            | move                          | Agent Runtime capability and agent selection                                    |
| model tier, provider id, model id                                         | move                          | Agent Runtime owner policy; Gateway carries trusted config                      |
| required runtime capabilities, context budget/readiness                   | move                          | Agent Runtime; Gateway resolves external context capability                     |
| workspace path and `hasWriteAccess` route inputs                          | move                          | Gateway/authority owner; a path is not authority                                |
| action authority, workspace/tool/web/local-tool policy                    | move                          | owning policy and Runtime final edge                                            |
| effective approval/gate decision and `ConversationRouteGovernancePosture` | move/remove                   | owner policies mapped by Gateway; Conversation keeps only user decision meaning |
| governance stop/readiness projection based on legacy route fields         | compatibility-only            | replace with owner-specific capability/gate evidence                            |
| broad `controlPlane`                                                      | split then compatibility-only | generic user coordination stays; runtime permission/design/UI projection moves  |
| route trace classifier/reasoning/policy ids                               | compatibility-only            | retain only purpose confidence/evidence in Conversation                         |
| `RoutingObservation` topology/tool recommendations                        | move/remove                   | Runtime/Gateway quality owner; no Conversation topology recommendation          |

## Design Automatic Routing Disposition

`DesignAlternativeNeed` is a route trigger and must be removed after the compatibility
consumer is migrated. It currently treats UI target plus plan/edit evidence as sufficient
to require three images from `ui_designer_subagent`
(`route-control-plane.domain-policy.ts:69-107`). The focused tests make that behavior an
explicit current contract (`route-control-plane-domain-policy.test.ts:149-180` and
`route-instruction-request-use-case.test.ts:351-378`).

The accepted disposition is:

1. Remove UI target or prompt wording as an automatic design worker, artifact count, or
   topology selector.
2. Remove `producedBy: 'ui_designer_subagent'` and the fixed count of three from
   Conversation-owned routing.
3. Allow an explicit `design` workstream, selected only after execution mode resolution,
   to supply an output requirement from Agent Runtime.
4. Let Gateway project that requirement to a user coordination contract and React own
   gallery presentation. Conversation may retain generic choice, reject, clarification,
   and scope-settlement meaning, but not SVG preview generation, image-gallery UI
   presentation, or design-agent selection.
5. Keep the legacy `design_alternative_gallery` shape compatibility-only while Gateway's
   `RouteCoordinationPlan` still branches on it
   (`route-coordination-plan.ts:54-99`). Delete it only after search and compatibility
   tests show no remaining consumer.

The same rule applies to UI/workspace target topology. The deterministic mapping at
`agent-workflow-route-contract.ts:541-545` is removal-bound; topology must come from the
selected Runtime mode, not `targetType`.

## Public And Dependency Compatibility

- `@collab/feature-conversation/inbound` publicly exposes
  `RouteInstructionRequestInput/Output`; the output includes the broad route contract
  (`application/ports/inbound/route-instruction-request.ts:14-37`). Its existing fields and
  behavior remain unchanged in EM2.
- `@collab/feature-conversation/read-model` publicly exports the broad route, judgement,
  topology, agent, control-surface, and projection types (`read-model.ts:256-285`). They are
  compatibility-only, not the destination contract.
- Gateway currently consumes Conversation and Agent Runtime, which is the correct
  anti-corruption direction (`chat-gateway/package.json:25-38`).
- Conversation and Agent Runtime are explicitly forbidden from depending on one another
  (`module-boundary-map.mjs:19-28`, `99-108`). The new purpose contract must not import a
  Runtime mode/profile type, and Runtime must not import `ConversationPurposeDecision`.
- No Socket/CLI/request `executionMode` field is necessary for EM2. If implementation
  requires one, D0 must RETURN and the work must wait for D4.

Compatibility removal is permitted only after Gateway consumers have moved to a
Gateway-owned compatibility adapter and searches, focused tests, package typechecks, and
public boundary checks show that the corresponding old field has no effective consumer.

## Stop And Veto Semantics

The migration must preserve these Conversation-owned controls:

- explicit cancel maps to workflow-control meaning; halt calls the processor, marks the
  execution halted, cancels the exchange, reopens the channel, and records a notice
  (`halt-execution-use-case.ts:19-42`, `execution-halt-settlement.ts:38-59`);
- approval rejection remains distinct from approval resolution
  (`coordination-approval.ts:1-13`, `73-116`);
- `reject_and_cancel` settles coordination as rejected, not completed
  (`coordination-request.ts:212-231`);
- closed coordination ignores later proposals, responses, or resolutions
  (`coordination-request.ts:194-213`);
- user write denial remains a non-upgradeable constraint even after runtime ownership
  moves.

Conversation vetoes D0 or a dependent source slice if:

- Conversation must import Agent Runtime, or Runtime must import Conversation;
- purpose output contains topology, model/provider, selected agent, tool policy, gate
  posture, workspace path, or effective authority;
- the first source slice changes public transport payloads or effective runtime behavior;
- legacy runtime fields are deleted before Gateway compatibility consumers migrate;
- UI/design wording can still independently select a worker or topology after EM6;
- cancellation, rejection, expiration, missing context, or human-decision states collapse
  into success or automatic continuation;
- a workspace path or expressed write grant is treated as positive write authority.

## Accepted, Rejected, Unresolved, And Residual Risk

### Accepted

- Conversation owns a four-value purpose decision and explicit workflow-control meaning.
- EM2 adds a side-effect-free purpose projection and dual-projects the unchanged legacy
  route contract.
- Generic coordination and user settlement remain Conversation language.
- Runtime topology/model/agent/tool selection moves to Agent Runtime, with Gateway as the
  anti-corruption mapper.
- Design/front/back are workstream capabilities, never Conversation routes or topologies.

### Rejected

- Renaming the current `routeKind` to `mode` while retaining its runtime decisions.
- Keeping `LlmRouteJudgement` as the owner of topology, model tier, agents, or authority.
- Using UI target, workspace presence, or prompt wording as mode/topology/agent authority.
- Moving Conversation purpose rules into Gateway or importing Runtime types into
  Conversation for convenience.
- Deleting the broad public route contract in EM2.

### Unresolved For EM2 Evidence, Not D0 Ownership

- The exact deterministic/structured evidence thresholds distinguishing `task` from
  `loop`; current deterministic intent primarily distinguishes control, denial, and
  workspace-change signals and is not sufficient evidence of loop intensity.
- The exact compatibility adapter name and per-consumer removal order in Gateway.
- Whether the generic design-choice settlement remains in a narrowed Conversation control
  type or is projected entirely by Gateway. In either case, design artifacts, agent
  choice, and UI presentation cannot remain in Conversation.

### Residual Risk

- Gateway has a wide compile-time dependency on the broad route read model, so a nominally
  additive EM2 change can accidentally change behavior if the old compiler is rewritten
  instead of dual-projected.
- Current tests assert obsolete topology, selected-agent, model, tool, design-gallery,
  and route governance behavior. They are compatibility tests during migration, not proof
  that those responsibilities should remain in Conversation.
- The current Conversation `development_open` policy intentionally preserves strict
  parity, but its name may be mistaken for future gate authority. It must be removed from
  the Conversation owner boundary after Gateway/owner-policy migration.
- Existing generic control-plane types mix user coordination with permission and UI
  presentation, so splitting them requires explicit consumer evidence rather than a bulk
  move.

## Validation

Executed at revision `241771a`:

```sh
npm --prefix apps/components/core-domain/conversation run test -- \
  test/agent-workflow-route-contract.test.ts \
  test/route-control-plane-domain-policy.test.ts \
  test/route-execution-expectation-read-model.test.ts \
  test/route-instruction-request-use-case.test.ts \
  test/execution-halt-settlement.test.ts \
  test/halt-execution-use-case.test.ts \
  test/coordination-approval.test.ts \
  test/coordination-request.test.ts
```

Result: `PASS` — 8 test files, 70 tests.

## Fan-In Recommendation

Accept the Conversation lane for D0 only if the fan-in records the first implementation
slice as additive, inactive, and dual-projected: Conversation purpose/control contract in
EM2, no effective Runtime change, no public transport change, and no authority widening.
Return the fan-in if another owner requires Conversation to retain runtime decisions or if
removing the legacy contract is required before Gateway consumers have migrated.
