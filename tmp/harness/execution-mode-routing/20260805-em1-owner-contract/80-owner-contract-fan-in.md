# EM1 Owner Contract Fan-In

## Verdict

`PASS` — D0 owner contract is accepted for additive, inactive EM2 and EM3 implementation.
No effective mode routing, public payload, workspace authority, gate relaxation, or legacy
deletion is authorized by this fan-in.

## Bound Evidence

- baseline revision: `241771a`
- EM0 shared evidence: `../20260805-em0-baseline/00-shared-evidence.md`
- EM0 consumer inventory: `../20260805-em0-baseline/01-consumer-inventory.md`
- EM0 validation: `../20260805-em0-baseline/90-em0-validation-report.md`
- Conversation finding: `10-conversation-owner-finding.md` — `PASS`
- Gateway finding: `20-gateway-owner-finding.md` — `PASS`
- Agent Runtime finding: `30-runtime-owner-finding.md` — `PASS`
- policy/security finding: `40-policy-security-finding.md` — `PASS-BOUNDED`

## Execution Matrix

| Role                         | Execution mode           | Executor/task ref                     | Artifact                           | Status                 |
| ---------------------------- | ------------------------ | ------------------------------------- | ---------------------------------- | ---------------------- |
| Conversation owner reviewer  | `codex_subagent`         | `/root/em1_conversation_review`       | `10-conversation-owner-finding.md` | `completed`            |
| Chat Gateway owner reviewer  | `codex_subagent`         | `/root/em1_gateway_review`            | `20-gateway-owner-finding.md`      | `completed`            |
| Agent Runtime owner reviewer | `codex_subagent`         | `/root/em1_runtime_review`            | `30-runtime-owner-finding.md`      | `completed`            |
| policy/security reviewer     | `local_coordinator_only` | `/root`, `em1-policy-security-review` | `40-policy-security-finding.md`    | `coordinator_executed` |
| fan-in owner                 | `local_coordinator_only` | `/root`                               | this report                        | `coordinator_executed` |

All role outputs are materially distinct and were inspected by the fan-in owner. No worker
completion claim is counted without its artifact.

## Frozen Ownership

| Contract                      | Owner                                                            | Accepted responsibility                                                                         | Forbidden responsibility                                              |
| ----------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `ConversationPurposeDecision` | Conversation                                                     | purpose, confidence/evidence, request/task/control/continuation meaning                         | model, provider, agent, topology, workstream, gate posture, authority |
| `HarnessExecutionMode`        | Agent Runtime                                                    | four-mode vocabulary and invariants                                                             | request classification and transport                                  |
| `RuntimeModeProfile`          | Agent Runtime                                                    | AI tier constraints, reasoning bounds, workflow shape, workspace requirement, immutable budgets | concrete transport mapping or authority grant                         |
| `RuntimeWorkstreamCapability` | Agent Runtime                                                    | canonical planning/design/implementation/frontend/backend/review vocabulary                     | route, mode, gate, or authority selection from an alias               |
| runtime capability decision   | Agent Runtime owner policy                                       | allowed/degraded/denied capability set                                                          | workspace authority issuance                                          |
| mode selection and binding    | Chat Gateway                                                     | trusted precedence, session binding, transition invocation, anti-corruption mapping             | deriving Runtime policy internals or widening the effective profile   |
| `GateEnforcementPosture`      | existing owner policies, mapped by Gateway                       | `enforced`/`development_open` policy evaluation                                                 | execution mode, topology, or workstream selection                     |
| `WorkspaceCapabilityState`    | authority owner and Gateway boundary                             | explicit state and conditional resolution                                                       | path/presence as authority                                            |
| workflow observation          | Agent Runtime read model, Gateway projection, React presentation | owner state then D5 value-safe transport and UI                                                 | React inference of owner semantics                                    |

## Frozen Contract Vocabulary

### Conversation purpose

```ts
type ConversationPurpose = 'communication' | 'task' | 'loop' | 'workflow_control';

interface ConversationPurposeDecision {
  readonly purpose: ConversationPurpose;
  readonly confidence: number;
  readonly evidence: readonly string[];
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly control?: 'approve' | 'reject' | 'cancel' | 'resume' | 'recover' | 'inspect_status';
}
```

Conversation may refine the evidence type into owned value objects. It may not import
Runtime types or encode model/topology/agent/tool/authority decisions. Ambiguous purpose
must not elevate authority or runtime intensity. EM2 dual-projects this decision beside the
unchanged legacy route contract.

### Runtime mode and workstream

```ts
type HarnessExecutionMode = 'communication' | 'single_task' | 'loop' | 'deep_loop';

type RuntimeWorkstreamCapability =
  | 'planning'
  | 'design'
  | 'implementation'
  | 'frontend_implementation'
  | 'backend_implementation'
  | 'review';
```

The new profile is named `RuntimeModeProfile`. Agent Runtime already exports a class named
`RuntimeExecutionProfile`; creating a second type with that name is forbidden. EM3 may
later deliberately migrate the old class only through complete consumer evidence, not in
the additive slice.

`develop` normalizes to `implementation`; front/backend/design aliases normalize to a
single canonical workstream only when explicit capability evidence supports it. No alias
selects mode, topology, gate posture, or authority, and generic implementation never
expands to frontend plus backend by default.

### Workspace and decisions

```ts
type WorkspaceCapabilityState =
  | { readonly status: 'not_requested' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'present_untrusted'; readonly root: string }
  | { readonly status: 'read_authorized'; readonly root: string; readonly authorityRef: string }
  | { readonly status: 'write_authorized'; readonly root: string; readonly authorityRef: string };

type ModeGateDecision =
  | 'allow'
  | 'allow_degraded'
  | 'require_context'
  | 'require_approval'
  | 'block';
```

EM3 may define these as Runtime-consumed immutable snapshots but cannot mint authority.
`not_requested` is used only when the selected capability set does not request workspace
access; it is not a bypass or an authorization.

### Transition and evidence

Every mode transition records prior/requested/effective mode, reason, policy version,
capability decision, bounded budget, cancellation/session state, and value-free evidence.
`loop -> deep_loop` requires a new worker/cost budget and explicit reason. Missing,
malformed, cancelled, expired, or closed material fails closed. Prompt wording cannot
directly elevate mode or capability.

## Keep / Move / Compatibility / Remove Synthesis

### Keep

- Conversation request/control/correlation/continuation and explicit user decisions.
- Agent Runtime provider/tool/sandbox/model admission, dynamic workflow and hard final edge.
- Gateway transport conversion, principal/correlation, cancellation, close-once session
  lifetime, private observation, and compatibility coordination.
- strict posture defaults, production denial, unavailable workspace authority, and public
  non-leakage.

### Move

- topology, selected agent, model/reasoning, worker/budget, and runtime capability policy
  from Conversation to Agent Runtime.
- mode selection precedence, session binding, conditional workspace lookup, and
  compatibility mapping to Gateway.

### Compatibility-Only

- broad Conversation route/inbound/read-model contract and current route/topology traces;
- current Socket/CLI/run events;
- legacy work-area aliases and team flow declarations;
- workspace-root-bound development posture until D2;
- static React workflow fallback until D5.

### Remove After Consumer Migration

- `DesignAlternativeNeed` as automatic UI/design routing authority;
- target type to topology selection;
- `requestedWorkAreas()` route-to-plan/front/back expansion;
- route-derived agent claim and global `autoRoute` authority;
- Conversation runtime governance/model/tool/agent/topology fields;
- React static graphs as live execution truth.

## Resolved Disagreements

1. Profile name collision: resolved as new `RuntimeModeProfile`; the existing
   `RuntimeExecutionProfile` remains compatibility material.
2. Alias retention: resolved as Runtime normalization-only with a named compatibility
   consumer; aliases cannot be routing authority.
3. Design gallery: generic user decision meaning may remain temporarily, but automatic
   artifact/agent/UI selection is removed after migration.
4. Public mode observation versus input: D4 controls inbound explicit mode; D5 controls
   outbound workflow observation. Neither is part of EM2/EM3.
5. Workspace-less execution: D0 accepts `not_requested` semantics, but D2 remains required
   for development-open request/session campaign scope.

## Deferred Decisions That Do Not Block D0

- exact purpose evidence thresholds and route compatibility adapter names: EM2 tests;
- effective selection precedence implementation and shadow mismatch taxonomy: EM4;
- request/session development-open campaign material: D2;
- positive workspace authority: D3 and fresh Decision B review/decision;
- explicit public mode input: D4;
- workflow snapshot/delta DTO and React test harness: D5.

No deferred item may be filled with a permissive default.

## D0 Conditions And Stop Rules

D0 is PASS only for these next source slices:

1. EM2 additive Conversation purpose projection, dual-projected beside unchanged legacy
   output.
2. EM3 additive Agent Runtime mode/profile/workstream domain, inactive and not selected by
   Gateway.

Stop and return if either slice:

- changes effective runtime behavior or public transport;
- imports Conversation from Runtime or Runtime from Conversation;
- requires a new root facade/export-map without separate approval;
- deletes a legacy field or consumer;
- treats mode/workstream/posture/path as authority;
- changes provider/tool/MCP/network/sandbox/filesystem behavior;
- weakens cancellation, session closure, expiry, or final-edge checks;
- starts D2-D5 work implicitly.

## Selected Next Action

Dispatch EM2 and EM3 in parallel to disjoint module owners. Validate and commit them as
separate source slices. Gateway integration remains blocked until both outputs are reviewed
and EM4 shadow mapping is the selected next slice.
