# EM1 Chat Gateway Owner Finding

## Verdict

`PASS` for D0 owner-contract fan-in, bounded to inactive contracts and EM4 shadow
integration. Gateway can own trusted mode selection, prompt-run binding, capability
evaluation orchestration, conditional workspace resolution, compatibility projection, and
private evidence without changing the current public contract or granting authority.

This verdict does not pass D1-D5, activate an effective execution mode, relax
`development_open`, authorize positive workspace writes, or approve a workflow observation
payload.

## Provenance

- `execution_mode`: `codex_subagent`
- `executor`: Codex subagent `/root/em1_gateway_review`
- `task_or_agent_ref`: `/root/em1_gateway_review`
- `reviewed_revision`: `241771ad8444a5e9723f50761f6d9db4a3917c9b`
- `started_at`: `2026-08-05T21:31:00+09:00`
- `completed_at`: `2026-08-05T21:40:00+09:00`
- `evidence_inspected`:
  - active implementation plan;
  - EM0 packets `00-shared-evidence.md`, `01-consumer-inventory.md`, and
    `90-em0-validation-report.md`;
  - prompt opening, structured-route, runtime-claim, preparation, submission, cancellation,
    continuation, gate-posture, workspace, Socket, CLI, status, trace, and run-event source;
  - Agent Runtime opaque route-session contract solely to verify the Gateway binding
    boundary.
- `files_written`: this finding only
- `provenance_check`: no product source, test, configuration, public contract, or commit was
  changed by this reviewer

## Owner Boundary Accepted

Chat Gateway accepts ownership of:

- trusted selection precedence between an approved per-request input, an existing private
  continuation binding, a trusted harness/session default, and Conversation purpose;
- binding one immutable selected mode/profile reference to the prompt-run lifecycle;
- mapping Conversation purpose into Agent Runtime mode/profile input through an
  anti-corruption boundary;
- orchestration of capability evaluation and workspace resolution only when the effective
  capability set requests workspace access;
- compatibility projection while legacy route consumers are migrated;
- private, value-free selection, transition, posture, mismatch, and rollback evidence;
- after D5 only, projection of an owner-supplied Runtime workflow read model into a
  versioned public observation stream.

Gateway does not accept ownership of Conversation purpose classification, Agent Runtime
mode/profile/topology/model/worker policy, workspace authority issuance, final-edge
provider/tool/filesystem enforcement, or React graph inference and presentation.

## Current Gateway Execution Path

The present path resolves a candidate workspace and calls the write-authority resolver
before mode or capability selection. It then obtains a broad Conversation route contract,
optionally asks a model for another structured route judgement, maps the route to work
areas, selects a team agent and `autoRoute` declaration, and passes route/model/work-area
material into runtime preparation.

That path is valid only as legacy behavior during shadow comparison. It cannot become the
new selection design because:

- `requestedWorkAreas()` statically maps `workspace_edit_plan` to `front` and `back`;
- team `autoRoute` declarations can become effective immediately after the claimed agent
  is selected;
- Conversation topology, selected agents, model tier, tool/approval material, and context
  requirements are projected through several Gateway consumers;
- workspace authority is resolved even for model-only requests;
- `development_open` currently requires a workspace root and cannot represent a bounded
  request/session-only scope;
- current events do not form the versioned snapshot/delta observation contract required by
  D5.

## Keep / Move / Compatibility-Only / Remove

| Gateway field or behavior                                                           | Disposition                           | Owner condition                                                                     |
| ----------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------- |
| transport-to-application request conversion                                         | keep                                  | no mode inference in WebSocket, CLI, or RSC adapters                                |
| server-generated request correlation and principal facts                            | keep                                  | mode binding cannot trust a client request ref alone                                |
| prompt-run cancellation registry and close-once cleanup                             | keep                                  | all modes preserve abort and terminal cleanup                                       |
| opaque Agent Runtime `RuntimeRouteSession` carrier                                  | keep unchanged                        | zero-grant A4 lifetime token only; never a mode store or authority                  |
| current strict/default gate configuration and production denial                     | keep                                  | posture stays orthogonal to mode/workstream                                         |
| private gate evaluation recorder                                                    | keep and extend privately             | record IDs/counts/decisions, never prompts, paths, secrets, or authority material   |
| candidate `workspacePath`                                                           | keep as untrusted input               | path presence grants neither read nor write                                         |
| unavailable workspace authority source                                              | keep                                  | positive source remains blocked by D3                                               |
| purpose-to-mode anti-corruption mapping                                             | introduce in Gateway                  | consumes narrow Conversation purpose and Agent Runtime mode contracts               |
| mode/profile/workstream policy definitions                                          | move to Agent Runtime                 | Gateway selects from the owner catalog; it does not redefine policy                 |
| topology, model tier, reasoning default, worker/retry/loop budgets                  | move to Agent Runtime                 | derived from the selected mode/profile                                              |
| `reasoningEffort` inbound option                                                    | compatibility-only                    | may narrow/tune a selected profile; cannot upgrade mode or authority                |
| inbound provider/model overrides                                                    | compatibility-only for this migration | remain subject to Runtime owner selection and cannot act as mode evidence           |
| broad `AgentWorkflowRouteContract` in Gateway                                       | compatibility-only                    | strangler adapter with named consumers and removal checks                           |
| `PromptRoute.runtimeRoute()` one-to-one Conversation route mirror                   | compatibility-only                    | replace downstream use with purpose/mode/capability contracts by category           |
| route workflow expectation and route/topology trace                                 | compatibility-only                    | existing payload preserved; no new mode meaning is added before D5                  |
| Conversation permission/control surfaces                                            | compatibility-only, then narrow       | retain approval/cancel/recovery meaning, remove runtime selection authority         |
| route-contract topology, selected agent, model, tool, and execution approval fields | move/remove from Gateway consumers    | Runtime owner outputs replace them before legacy field deletion                     |
| `requestedWorkAreas(status_query)` to `plan`                                        | remove as a route selector            | planning capability must be explicit inside a selected mode                         |
| `requestedWorkAreas(workspace_edit_plan)` to `front, back`                          | remove                                | canonical capabilities come from explicit task needs                                |
| fallback from empty capability match to all requested legacy areas                  | remove                                | it silently widens specialist selection                                             |
| claimed-agent selection from route-derived work areas                               | remove/replace                        | select against canonical Runtime capabilities only                                  |
| global team `autoRoute` activation after agent claim                                | remove                                | declaration is at most a mode-bounded topology candidate after capability selection |
| dynamic orchestrator flow forced into every runtime claim                           | compatibility-only                    | mode profile, not a constant, must own direct/single/loop topology                  |
| structured LLM topology/model/agent judgement as effective Runtime selection        | remove from effective selection       | structured output may inform Conversation purpose evidence only                     |
| unconditional workspace write-authority resolution during opening                   | remove/replace                        | resolve only after capability state requests workspace read/write                   |
| workspace-root-bound `development_open` request mapping                             | compatibility-only until D2           | no-workspace relaxation needs a separately approved request/session scope contract  |
| current Socket/CLI/run/status event family                                          | compatibility-only                    | preserve labels/shapes through internal migration                                   |
| React reconstruction from current run events                                        | compatibility-only                    | D5 owner projection must replace semantic reconstruction                            |

## Route Consumer Migration Order

Gateway must migrate consumers in bounded slices while legacy execution remains effective:

1. runtime claim and work-area selection;
2. model and reasoning selection;
3. context and workspace readiness;
4. workflow coordination and dynamic materialization;
5. permission, approval, status, response, and quality projections;
6. CLI evidence and Socket parity;
7. remaining route/topology trace compatibility;
8. legacy contract removal after search and aggregate validation.

No slice may delete a legacy field in the same change that first activates its replacement.

## Mode Selection And Session Binding Contract Candidate

The accepted Gateway-owned internal binding must contain, at minimum:

- a server-issued prompt-run/request identity and authenticated team/user principal;
- requested and effective mode;
- selection source: approved explicit input, continuation, trusted default, purpose mapping,
  or fallback;
- immutable Runtime profile policy version/reference;
- selected canonical workstream and capability IDs;
- transition decision and reason refs;
- selected, bound, expiry, cancel, and closed timestamps/states;
- value-free evidence refs and rollback category.

Selection precedence is accepted as:

1. contract-approved trusted per-request mode;
2. existing binding for a valid continuation;
3. trusted harness/session default;
4. Conversation purpose mapped by Gateway;
5. `communication` fallback.

Until D4, item 1 is internal trusted configuration only. `SubmitPromptRequest` currently has
no `executionMode`, and no Socket, CLI, RSC, or public request adapter may add one during
EM2-EM6. Prompt text, `providerId`, `model`, `reasoningEffort`, route kind, target type,
work-area labels, and workspace presence are not trusted mode inputs.

A continuation reuses a binding only when server correlation, principal, lifetime, and
transition policy all match. The existing `ContinuablePromptRequests` map is a useful
lifecycle location but is not sufficient proof by request-ref ID alone. The mode binding
must be private, immutable at evaluation time, cancelled/closed with the run, and rejected
after expiry. It must exist alongside—not inside or in place of—the opaque Agent Runtime
`RuntimeRouteSession`, whose only meaning remains A4 zero-grant compatibility.

EM4 must compute this contract in shadow, compare it with legacy route/profile/work-area
behavior, and have no effect on provider creation, model calls, tools, workspace resolution,
public events, or execution topology.

## Workspace Conditional Resolution Finding

The current opening flow always invokes `WorkspaceWriteAccessResolver.resolve()` before
Conversation routing and before an effective capability set exists. The source currently
returns unavailable evidence, so the baseline remains safe, but the call order cannot prove
the target `not_requested` state.

Accepted target ordering is:

```text
server request identity
  -> Conversation purpose
  -> shadow/effective mode profile
  -> capability request set
  -> workspace state = not_requested when no workspace capability exists
  -> resolve owner authority only for explicit read/write capability
```

An explicit path becomes `present_untrusted` at most. `communication`, model-only
`single_task`, and artifact-only loop phases must not call the workspace authority source.
Without write authority, mutation-capable work stops at the first read/write edge and reports
`allow_degraded` or an owner block; it must not report completion.

## Gate Posture Mapping Finding

The current configuration correctly fails closed for omitted/malformed configuration,
production `development_open`, campaign expiry, module/capability misses, path misses, and
scope misses. Runtime composition also checks exact owner posture/evaluation parity. These
hardening properties are retained.

The current posture mapper is nevertheless workspace-root-bound: missing root produces
`gate_workspace_root_missing`, and an effective open Runtime posture carries an approved
workspace-root array. Therefore:

- keep this behavior as compatibility-only until D2;
- do not synthesize a workspace root for communication or session/artifact work;
- do not let `development_open` select a mode, workstream, topology, provider, or authority;
- any request/session-only campaign material requires D2 security and owner review;
- positive workspace mutation remains blocked until D3 independently passes.

## Public Compatibility: D4 And D5

### D4 — Public Inbound Mode Selection

D4 governs adding an explicit `executionMode` or equivalent control to Socket, CLI, RSC,
or public request DTOs. The current request has provider, model, reasoning, workspace,
history, and task material but no execution mode. EM4 shadow integration must preserve that
shape. An internal effective mode must not be reverse-engineered from a new CLI option,
Socket field, or prompt convention.

### D5 — Public Workflow Observation

D5 separately governs outbound workflow observation. Existing
`orchestrator_run_*`, `sub_agent_run_*`, `run_trace_event`, `run_status_snapshot`,
`runtime_inspection`, and `chat_trace_event` payloads are not a versioned mode/loop/pattern
snapshot-and-delta contract. They remain compatibility-only and must not be expanded with
private shadow mode, campaign, gate, path, prompt, raw reasoning, credential, or authority
material.

After D5, Gateway may publish only a sanitized owner projection with schema version, stream
ID, sequence, full-snapshot replacement, idempotent deltas, gap recovery, reconnect rules,
and explicit loop/task/agent/edge relationships. D5 does not authorize a public inbound
mode field, and D4 does not authorize workflow observation output.

CLI/Socket parity tooling is retained as validation evidence. Any new public diagnostic
field or envelope drift classified as `public_contract_gate_required` is a stop, not a patch
shortcut.

## Accepted Findings

- Gateway is the correct selector, binder, anti-corruption mapper, conditional workspace
  orchestrator, compatibility owner, and private evidence owner.
- Agent Runtime remains owner of mode/profile/workstream/topology semantics.
- Shadow mode selection can be introduced without public payload or effective behavior
  changes.
- Runtime route-session and cancellation lifetimes provide mandatory cleanup boundaries,
  but the route-session capability token must not be repurposed as mode state.
- Existing strict/unavailable workspace behavior can remain while `not_requested` is added
  through capability-conditional resolution.
- D4 inbound mode and D5 outbound observation are independent contract decisions.

## Rejected Findings

- Reusing route kind, topology, target type, prompt text, work-area labels, provider/model,
  or `reasoningEffort` as trusted mode selection.
- Retaining `workspace_edit_plan -> front + back` or status-to-plan expansion.
- Treating team `autoRoute` as a global workflow trigger.
- Treating `development_open` as a development execution mode.
- Calling workspace authority for every prompt or constructing a fake root for a
  workspace-less request.
- Adding mode fields to current traces, Socket events, CLI JSON, or React DTOs before D5.
- Treating existing run timestamps/array order as proof of parallelism or loop relations.

## Unresolved Findings

- Exact names and storage adapter for the private mode binding are deferred to the bounded
  EM4 design, but the identity, precedence, lifecycle, and non-authority semantics above are
  frozen for D0.
- Exact request/session campaign material for workspace-less `development_open` is deferred
  to D2; the current workspace-bound mapping remains enforced meanwhile.
- Exact public observation schema, event names, retention, privacy allowlist, and React test
  harness are deferred to D5.
- Positive workspace authority remains unresolved under Decision B/D3 and is not needed for
  EM2-EM5 model/artifact-only work.

## Residual Risks

- The broad Conversation route contract has many Gateway consumers, so a missed topology,
  model, agent, approval, or context projection can preserve dual authority.
- Existing public traces contain route/topology and sometimes opaque detail; adding shadow
  data without an explicit allowlist could leak private selection or policy material.
- Client-provided request refs and in-memory continuation snapshots are not sufficient alone
  for secure mode rebinding.
- Existing provider/model/reasoning inputs already influence Runtime preparation and can
  conflict with a mode profile unless precedence and narrowing tests are explicit.
- Artifact/session persistence is often workspace-root-based; artifact-only loop support
  must prove its root is isolated from the user workspace.
- `autoRoute` declarations and dynamic orchestrator fallback can silently preserve the old
  topology after static work-area deletion unless separately tested.

## Stop And Veto Conditions

Return the implementation slice immediately if:

- a public inbound mode field changes without D4;
- a public workflow observation field/event changes without D5;
- mode/profile/workstream material enters current public traces during shadow operation;
- a prompt, route kind, legacy label, or client request ref can elevate the effective mode;
- `development_open` changes mode selection or widens hard safety;
- workspace absence is represented by a fake path or synthesized authority;
- workspace authority is called for a capability set marked `not_requested`;
- positive workspace mutation starts without D3;
- cancellation, expiry, continuation identity, or close-once semantics are lost;
- runtime route-session identity is persisted, serialized, copied as authority, or reused
  after close;
- static front/back/design selection or global `autoRoute` remains effective after EM6;
- a compatibility consumer has no owner, removal condition, mismatch category, or rollback
  path.

## Fan-In Recommendation

Accept this Gateway lane for D0 if the Conversation, Runtime, and policy/security findings
also pass and agree that the first source slices are inactive purpose and mode/profile
contracts. EM4 is authorized only as private shadow work after EM2/EM3 outputs exist.
Effective activation still requires D1; workspace-less posture relaxation requires D2;
positive workspace mutation requires D3; public inbound mode requires D4; and public
workflow observation requires D5.
