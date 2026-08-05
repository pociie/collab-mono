# EM4 Shadow Boundary Policy, Security, And Compatibility Review

## Verdict

`PASS-BOUNDED` — EM4 can safely add a private, zero-grant shadow comparison if it follows
the contract in this report. The shadow path must consume the accepted Conversation purpose
decision, delegate all profile and transition policy to Agent Runtime, remain unable to
affect legacy execution, and never publish mode or policy material through an existing
Socket, CLI, trace, inspection, or run-event payload.

This is a design-boundary PASS, not an implementation PASS and not D1 activation. One hard
precondition remains: Agent Runtime must expose the accepted EM3 derive/transition contracts
through an existing approved `inbound` or `composition` collaboration surface in a separate
Runtime-owned additive checkpoint. Gateway must not deep-import Runtime domain/application
source or edit that Runtime surface inside the EM4 Gateway slice. EM4 implementation must
stop until that checkpoint has its owner review and public-surface fitness evidence.

EM2 is no longer a blocker. It received final independent `PASS` in
`../20260805-em2-conversation-purpose/50-independent-acceptance-review.md` and was committed
as `50dc7cc`. EM3 received independent `PASS-INACTIVE` and was committed as `f1fde7b`.

## Review Identity And Scope

- `run_id`: `20260805-em4-shadow-boundary-policy-security-compatibility`
- `execution_mode`: `codex_subagent`
- `executor`: `/root/em1_conversation_review`
- `completed_at`: `2026-08-05T22:36:02+09:00`
- `reviewed_revision`: `50dc7ccef2ef296e88c647df914e921ac6887028`
- `product_source_modified`: `no`
- `commit_created`: `no`
- output: this review only

Reviewed boundaries:

- accepted EM2 purpose/control source, tests, implementation report, and final acceptance;
- accepted EM3 mode/profile/workstream/capability/transition source, tests, report, and
  independent re-review;
- EM1 frozen ownership and the active EM4 plan;
- current Gateway prompt submission, opening readiness, gate-posture mapping, strict
  unavailable workspace authority, public request/event adapters, private gate evidence,
  cancellation registry, and terminal route-session lifetime.

## Current Boundary Findings

### Accepted owner inputs are compatible

Conversation returns a narrow immutable purpose decision with request/task correlation and
optional workflow control. It owns no mode, workstream, provider, model, topology, posture,
workspace path, or authority field. Its evidence strings are value-free classification
labels and must remain diagnostic references, not a policy language parsed by Gateway.

Agent Runtime owns the four modes, six canonical workstreams, immutable bounded profiles,
capability decisions, and transition validation. Every EM3 envelope and transition is
`zeroGrant`, preserves hard safety, and requires final-edge enforcement. Workspace state is
consumed evidence; Runtime does not issue authority. The legacy-alias normalizer also has
`zeroGrant` and cannot select a mode or dispatch work.

These contracts support a safe anti-corruption layer because Conversation provides purpose,
Runtime provides policy, and Gateway only binds trusted request/session context and records
comparison evidence.

### The Runtime consumer surface is not ready yet

The EM3 derive and transition use cases are not currently exported from Agent Runtime's
existing `inbound`, `read-model`, or `composition` entries. The package root intentionally
does not expose domain/application internals. A Gateway deep import would violate the module
operating model; adding the surface during EM4 would overlap the Runtime owner and violate
the plan's one-slice/one-owner rule.

Required predecessor checkpoint:

1. Agent Runtime adds the minimum inbound ports and composition factory needed to derive a
   profile and evaluate a transition.
2. The surface exposes no concrete adapter, provider, authority source, tool, filesystem,
   or transport type.
3. It uses an existing package subpath unless a separate package-export decision approves a
   new one.
4. Runtime tests, typecheck, root-facade fitness, and package-export-surface fitness pass.
5. Gateway consumes only that approved surface.

This is an EM3 collaboration-surface prerequisite, not D4 public mode input.

### Existing Gateway behavior is a compatibility baseline, not shadow policy

`PromptRunOpeningReadiness.prepare()` currently resolves a candidate workspace and calls
`WorkspaceWriteAccessResolver` before the legacy Conversation route is compiled, including
requests without a candidate root. Composition binds the strict
`UnavailableWorkspaceWriteAuthoritySourceService`, so no positive authority is currently
issued. EM4 must not reinterpret this unconditional legacy call as the desired shadow
behavior, and it must not remove or reorder the legacy call in the shadow slice.

The shadow branch needs its own capability-conditional workspace observation. When no
shadow capability requests `workspace.read` or `workspace.write`, it supplies
`{ status: 'not_requested' }` to Runtime and calls neither workspace root/access resolution
nor the authority source. When a workspace capability is requested, EM4 may perform one
bounded lookup only while the shadow composition is pinned to strict-unavailable authority.
It may not call `bindRun()` or `consume()`. An authorized result is out of EM4 scope and is a
veto, not a reason to activate the candidate.

The current public request, CLI parser, WebSocket gateway, reply events, run events, runtime
inspection, and status snapshots contain no execution-mode field. They are the frozen D4/D5
compatibility baseline.

## Required Shadow Safety Contract

### Trusted selection precedence

The Gateway selector must not receive raw prompt text. Its input is limited to an accepted
purpose snapshot, opaque request/task/session correlation, server-owned shadow policy,
structured capability requests, current session state, current gate posture, and the
approved Runtime inbound ports.

Selection order is:

1. A correlated `workflow_control` decision never starts a new mode. Cancel, status,
   approve, reject, resume, and recover remain commands against the existing owner/session
   flow. Missing or stale correlation produces no shadow transition.
2. A live session binding preserves its prior shadow mode unless an explicit Runtime
   transition is evaluated. Cancelled, expired, or closed sessions remain blocked by the
   Runtime transition contract.
3. Server-owned trusted configuration may cap or narrow a candidate. It cannot bypass
   Runtime transition checks, widen hard safety, mint capability, or act as authority.
4. With no bound session or trusted narrowing, purpose maps conservatively:

   | Conversation purpose | Shadow candidate                                      |
   | -------------------- | ----------------------------------------------------- |
   | `communication`      | `communication`                                       |
   | `task`               | `single_task`                                         |
   | `loop`               | `loop`                                                |
   | `workflow_control`   | no new candidate; correlated existing-session command |

5. `deep_loop` is never selected from prompt wording, provider/model/reasoning request
   fields, a legacy route kind, target type, work-area alias, or an EM2 evidence string. It
   requires trusted session/plan complexity evidence plus an Agent Runtime transition with
   fresh context, capability, cancellation, budget, worker, and cost checks.

The public `reasoningEffort`, `providerId`, and `model` fields remain legacy effective input
only. They are not trusted shadow-mode selectors. A user writing “deep loop”, “front”,
“development_open”, or a model name in content cannot elevate the candidate beyond the
Conversation purpose mapping.

### Mode, workstream, posture, capability, and authority remain orthogonal

- Mode answers how work would run. Gateway maps purpose to a candidate and asks Runtime to
  derive the profile; it does not copy Runtime's mode tables or numeric budgets.
- Workstream answers which bounded specialist capability is needed. It is selected after
  mode from structured trusted capability evidence. Missing evidence means an empty
  workstream set. Legacy design/develop/front/back values may be normalized only for
  comparison and never feed the candidate selector.
- Posture remains the existing `enforced` or `development_open` result. It is passed as an
  independent Runtime input after mode selection and cannot select mode, workstream,
  topology, workspace state, or capability.
- Capability requests use Runtime's closed IDs and non-empty allowlisted evidence refs.
  EM2 evidence text must not be parsed to manufacture capability IDs.
- Workspace state is resolved only for a requested workspace capability. A path is
  `present_untrusted`, not authority. Absence is `not_requested` or `unavailable`, never a
  fake root.
- Authority remains owned by Decision B/D3 and final-edge enforcement. A shadow profile,
  mode, workstream, posture, `allow`, `allow_degraded`, path, approval, or zero-grant
  decision is never an authority token.

The shadow result must preserve Runtime's `zeroGrant: true`,
`hardSafety: 'preserved'`, and `finalEdgeEnforcement: 'required'` markers. Gateway may
sanitize the result for recording but must not rewrite these markers or capability buckets.

### Private, value-free observation

The shadow observation is a new composition-private record, not a trace event. It should
contain only:

- schema/policy versions;
- opaque request/task/session correlation refs;
- purpose kind and confidence band, not content;
- candidate mode and transition result;
- canonical workstream and capability IDs;
- posture enum and workspace status enum with roots/authority refs removed;
- zero-grant/hard-safety/final-edge markers;
- allowlisted mismatch category IDs and rollback state.

Recommended mismatch categories are:

- `purpose_vs_legacy_route`;
- `mode_vs_legacy_topology`;
- `canonical_workstream_vs_legacy_work_area`;
- `legacy_implicit_design`;
- `legacy_implicit_frontend`;
- `legacy_implicit_backend`;
- `workspace_capability_vs_legacy_lookup`;
- `shadow_contract_unavailable`.

Each category needs an owner and a rollback disposition. A mismatch is diagnostic only and
does not block, reroute, dispatch, approve, or mutate the legacy execution.

Forbidden observation values include prompt/history/attachment content, request excerpts,
workspace or attachment paths, principal/team/user IDs, provider/model names, credentials,
environment values, campaign scope values, authority refs, internal gate-rule evidence,
private reasoning, tool inputs/outputs, and full legacy or Runtime aggregates.

The existing socket harness evidence capture includes provider, model, and workspace path
for patch diagnostics. It is value-bearing run-local evidence and is not suitable as the
EM4 recorder or public DTO. Likewise, the generic `chat_trace_event`, `run_trace_event`,
runtime inspection, and status publishers are public boundaries; shadow material must not
be sent through them. A separate bounded in-memory recorder may follow the existing private
gate-recorder pattern, but it must be deeply frozen, capacity-bounded, non-exported, and have
no publisher or client read port in EM4.

### Cancellation and session lifetime

EM4 does not create a second Runtime route session, cancellation registry, AbortController,
worker, stream, provider request, or tool session. Shadow binding stores opaque correlation
and sanitized mode state only.

The existing effective order remains:

1. open the legacy Runtime route session;
2. register the single cancellation session after the orchestrator run exists;
3. propagate the one cancellation signal to effective work;
4. on cancel or terminal settlement, atomically claim the record, abort, and close the exact
   route session once;
5. remove the registry record.

Shadow observation failure, mismatch recording failure, conditional workspace observation,
or Runtime contract rejection must not delay cancellation, suppress the user's cancellation
reply, double-close a session, retain a closed session, or turn a cancelled/expired/closed
transition into an active one. Shadow asynchronous work, if any, must use the existing
cancellation signal and settle before its bounded observation state is discarded; it never
owns route-session closure.

### Compatibility and rollback

During EM4:

- the legacy route object remains the only effective route/profile/topology/tool/agent
  input;
- no provider, model, tool, worker, filesystem, workspace edit, approval, or final-edge call
  reads the shadow result;
- shadow errors degrade to a private `shadow_contract_unavailable` record while legacy
  behavior and public errors remain byte-for-byte compatible;
- the shadow feature can be disabled or its provider removed without restoring a different
  legacy selector or changing request/session data;
- rollback removes the Gateway selector/recorder/composition binding only; it does not
  revert EM2, EM3, gate posture, authority, or public contracts.

The implementation must prove an on/off differential: identical request, legacy route,
public event sequence/payloads, authority-source calls on the effective path, provider/tool
calls, cancellation calls, and session-close count with shadow enabled and disabled.

## Decision B And D2-D5 Non-Implication

This review and any EM4 shadow record do not advance these gates:

- D1 remains `not_passed` until the implemented shadow mapping, mismatches, compatibility,
  and rollback tests receive validation PASS.
- D2 remains `not_decided`. The current workspace-root-bound posture mapper still falls
  back to `enforced` without a root; EM4 must not introduce request/session-scoped
  `development_open` relaxation.
- D3 remains governed by the corrected Decision B record and fresh gate-rebootstrap
  decisions. Strict-unavailable authority remains the only EM4 source; no actual workspace
  mutation is authorized.
- D4 remains `not_selected`. `SubmitPromptRequest`, Socket handlers, CLI flags, RSC/request
  schemas, and explicit public mode input are unchanged.
- D5 remains `not_selected`. No mode/mismatch/workflow observation is added to public
  events, traces, status, inspection, component descriptors, React stores, or UI.

D4 and D5 remain independent. Private observation does not authorize a client to request a
mode, and a future public observation decision would not grant execution or workspace
authority. Structural approval of EM4 cannot be reused as a Decision B settlement.

## Required Negative And Compatibility Tests

| Test boundary                  | Required assertion                                                                                                                                   |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| prompt isolation               | selector input has no `content`, history, attachment, provider, model, reasoning, path, route, target, or work-area field                            |
| purpose mapping                | the three non-control purposes map only to communication/single-task/loop; workflow control starts no run                                            |
| deep-loop veto                 | “deep loop” content or high public reasoning does not select `deep_loop`; only trusted session evidence plus a passing Runtime transition can        |
| workstream isolation           | communication plus `front` selects no workstream; generic develop never expands to frontend and backend                                              |
| legacy one-way comparison      | changing legacy route/topology/work-area material changes mismatch categories only, never shadow mode/profile                                        |
| posture matrix                 | both postures derive the same mode/workstream; posture cannot alter capability or workspace authority and production/open remains denied             |
| zero-grant preservation        | every recorded candidate retains zero-grant, hard-safety, and final-edge-required truth                                                              |
| no-workspace capability        | no workspace root/access/authority collaborator is called and Runtime receives `not_requested`                                                       |
| requested workspace capability | exactly one strict-unavailable observation is allowed; no `bindRun`/`consume`, write, or approval activation occurs                                  |
| positive-authority veto        | `read_authorized`/`write_authorized` or an authority ref at the EM4 boundary is rejected/redacted and cannot affect legacy execution                 |
| untrusted path                 | path presence is never converted to authorization or an allowed capability                                                                           |
| evidence privacy               | recursive key/value scan rejects prompt, path, principal, provider/model, credential, authority, campaign, gate-rule, and reasoning material         |
| recorder privacy               | recorder is bounded, deeply frozen, composition-private, and has no socket/CLI/inspection/status publisher                                           |
| public inbound compatibility   | no `executionMode` request key or CLI flag is accepted; existing request keys remain unchanged                                                       |
| public outbound compatibility  | exact existing event names, sequence, and payload snapshots contain no mode, workstream, posture, mismatch, capability decision, or private evidence |
| provider/tool isolation        | shadow enablement causes zero additional model, provider, MCP, shell, network, tool, worker, or filesystem invocations                               |
| shadow failure                 | invalid Runtime version/material and recorder failure yield private unavailable evidence; legacy outcome/public error is unchanged                   |
| cancellation before selection  | cancelled/expired/closed session blocks transition and performs no shadow lookup or dispatch                                                         |
| close-once                     | cancel/normal/failure/throw races still abort and close the exact effective route session once with zero retained records                            |
| rollback differential          | shadow on/off produces the same effective legacy decision, public events, provider/tool calls, authority behavior, and terminal lifetime             |
| mismatch ownership             | every mismatch category is value-free, has one owner/disposition, and cannot become a strict gate in EM4                                             |

The implementation must also retain existing tests for gate-posture expiry/production
rollback, strict unavailable workspace access, CLI unknown-option rejection, WebSocket
handler shape, publisher payloads, and terminal route-session lifetime.

## Veto Conditions

Return EM4 immediately if any of the following is observed:

1. Gateway deep-imports EM3 source or the Runtime collaboration surface is added inside the
   Gateway slice without its separate owner checkpoint.
2. Raw content, public provider/model/reasoning input, route kind, target type, work area,
   legacy alias, posture, path, approval, or an evidence string can elevate mode,
   workstream, topology, capability, or authority.
3. Gateway duplicates Runtime profile, budget, capability, or transition tables.
4. A shadow workspace lookup occurs without an explicit workspace capability, calls
   `bindRun`/`consume`, accepts positive authority, or fabricates a root.
5. A shadow result is consumed by effective execution, provider/tool admission, approval,
   worker dispatch, filesystem mutation, or final-edge enforcement.
6. Shadow data enters any current public Socket/CLI/RSC/request, trace, status, inspection,
   run, component, React, or UI contract without D4/D5.
7. Observation contains raw values or is reachable from a public publisher/read port.
8. Shadow code creates or closes a Runtime route session, changes cancellation order, leaks
   a session, or permits double closure.
9. Shadow failure changes legacy success/error/cancel behavior or lacks a one-step rollback.
10. EM4 is claimed to satisfy D1, D2, D3/Decision B, D4, D5, G3, or positive workspace
    authority before their own evidence and decisions.

## Validation Evidence

Commands executed against the reviewed revision:

```sh
npm --prefix apps/components/core-domain/conversation run test -- \
  test/conversation-purpose.test.ts \
  test/conversation-purpose-use-case.test.ts

npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-contract.test.ts

npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  composition/prompt-run-terminal-lifetime.integration.test.ts \
  composition/gate-enforcement.providers.test.ts \
  composition/gate-enforcement-rollback.integration.test.ts \
  adapters/inbound/websocket/chat.gateway.test.ts \
  adapters/inbound/cli/chat-prompt-cli-request.test.ts \
  adapters/outbound/socket/chat-prompt-client-publisher.service.test.ts

npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
```

Results:

- Conversation purpose: `PASS` — 2 files, 47 tests;
- Agent Runtime mode contract: `PASS` — 1 file, 49 tests;
- Gateway policy/authority/public/cancellation boundaries: `PASS` — 8 files, 68 tests;
- all three package typechecks: `PASS`;
- package-export-surface fitness: `PASS`;
- root-facade fitness: `PASS`.

These checks validate the accepted inputs and compatibility baseline. They do not validate
an EM4 implementation because no EM4 product source exists in this review.

## Final Decision

The shadow architecture is safe to implement only after the Runtime-owned collaboration
surface checkpoint is accepted. Once that predecessor exists, EM4 may change Gateway source
and focused tests under the contract above. D1 remains closed until a separate implementation
report, policy/security review, compatibility differential, package validation, and rollback
evidence all pass.
