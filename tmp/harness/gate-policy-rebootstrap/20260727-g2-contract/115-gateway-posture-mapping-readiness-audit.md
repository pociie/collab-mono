# Gateway Posture Mapping Readiness Audit

## Verdict

**PASS-READY-BOUNDED — the next Track A slice may proceed under public
decision packet `90` and approval record `93` without a new public-contract
decision, provided it remains a mapping-only, nonactivating Gateway slice.**

The approved slice may parse the already inventoried immutable startup
configuration, narrow it per request, hand the resulting posture to the
Conversation and Agent Runtime owners, retain only redacted private evidence,
and prove strict rollback. A matched local/test campaign may be represented to
the owners as `development_open`, but both current owner implementations have
an empty relaxation allowlist and must return the same effective route, tool
policy, sandbox, guardrail, and host authority as strict evaluation. That is
posture mapping evidence, not G3 activation.

This audit does **not** authorize positive workspace-write authority,
provider/tool/MCP/skill/hook enablement, a grant, a public evidence field, a
Socket.IO or CLI change, Track B/P1-P4, or behavior-changing
`development_open`. Any such requirement stops this slice and requires a new
explicit decision.

## Audit provenance

- Audit date: `2026-08-05`
- Selected plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Current predecessor: corrected A4 fan-in `113` and independent PASS review
  `114`
- Public decision: packet `90`, independent review `92`, explicit approval
  record `93`
- Method: read-only source, plan, and run-local evidence inspection
- Product source edits: `none`
- Plan edits: `none`
- Artifact written by this audit: this file only

## Current-state findings

### No Gateway posture mapping exists yet

The current Gateway is still entirely on the strict omission path:

- `composition/conversation-module.providers.ts` binds
  `instructionRoutingUseCases().routeInstructionRequest`. It does not select
  `governedRouteInstructionRequest` and does not pass a Conversation posture.
- `PromptRunOpeningReadiness` and `resolveStructuredPromptRoute` both consume
  that legacy route operation. They do pass the same authority-grade
  `WorkspaceWriteAccessEvidence.hasWriteAccess`, but receive no
  original/effective owner result.
- `runtimeExecutionPreparationInput(...)` does not set `runtimeAccess`.
  Agent Runtime therefore normalizes omission to enforced posture.
- No `gate-enforcement-configuration.ts`, gate provider, private gate recorder
  port, or in-memory gate recorder exists.
- No production source reads `COLLAB_GATE_ENFORCEMENT_MODE`,
  `COLLAB_GATE_ENVIRONMENT`, or `COLLAB_GATE_DEVELOPMENT_CAMPAIGN`.

The existing `NODE_ENV` / `CHAT_GATEWAY_TEST_RUNTIME` check is unrelated. It
only prevents the deterministic test runtime from being selected in
production. It is not a gate posture, campaign, grant, or policy input.

### Owner contracts are ready and nonactivating

Conversation already owns:

- optional `ConversationRouteGovernancePosture` with `enforced` and
  `development_open` modes;
- `instructionRoutingUseCases({ routeGovernancePosture })`;
- `governedRouteInstructionRequest.conduct(...)`; and
- a frozen `ConversationRouteGovernanceEvaluation` containing complete
  evaluated/effective decisions, rule evaluations, and `wouldBlock`.

Its current implementation constructs distinct evaluated/effective snapshots
but preserves the same disposition and complete route contract in both modes.
The ordinary workspace-edit candidate remains observation-only.

Agent Runtime already owns:

- optional `RuntimeAccessPreparationInput` on `PrepareRuntimeExecution`;
- strict omission normalization;
- local/test-only `RuntimeEnforcementPostureInput` validation;
- workspace-root equality and approved-root checks;
- a frozen `RuntimeAccessPreparationSnapshot` containing posture,
  evaluations, effective tool policy, sandbox, and effective blocking
  guardrail; and
- the A4 route/full compatibility session consumed at final execution edges.

Its current `development_open` rule is explicitly
`runtime.posture.development_open_empty_allowlist`. It does not synthesize an
approval, open a tool, alter the sandbox, relax a guardrail, or create a grant.

### Current write authority remains strict-unavailable

`UnavailableWorkspaceWriteAuthoritySourceService` and
`WorkspaceWriteAccessReadiness` always produce frozen, reference-free
`hasWriteAccess: false` evidence. A candidate workspace path may be retained as
the route/root fact, but it is not write authority. This mapping slice must not
add a positive or reference-bearing source and must not infer authority from
path presence, `fs.access`, a campaign, or a local/test environment.

## Approved configuration boundary

The startup adapter may consume only the three process inputs already
inventoried for this slice:

- `COLLAB_GATE_ENFORCEMENT_MODE`
- `COLLAB_GATE_ENVIRONMENT`
- `COLLAB_GATE_DEVELOPMENT_CAMPAIGN`

The campaign value is JSON matching the plan's
`DevelopmentCampaignEnvelope`. The adapter receives the environment and clock
as injected inputs and resolves one immutable process configuration at startup.
It never logs or stores the raw environment or raw JSON.

### Deterministic startup rules

| Input case                                                                              | Required result                                       |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Mode and campaign omitted                                                               | `enforced`, source `default`                          |
| Explicit `enforced`, campaign omitted                                                   | `enforced`, source `explicit`                         |
| Campaign present while mode is omitted or enforced                                      | startup failure                                       |
| Unknown mode, `shadow`, or `warn`                                                       | startup failure                                       |
| Unknown environment                                                                     | startup failure                                       |
| `development_open` without explicit environment or campaign                             | startup failure                                       |
| Open with process or campaign environment `production`                                  | startup failure                                       |
| Open while `NODE_ENV=production`                                                        | startup failure                                       |
| Malformed JSON, extra/missing field, mismatched mode/environment                        | startup failure                                       |
| Missing/blank owner, reason, expiry, rollback, scope, module, capability, or path scope | startup failure                                       |
| Non-finite/non-positive budgets or expired campaign                                     | startup failure                                       |
| Allowed/denied capability contradiction                                                 | startup failure                                       |
| Capability/module outside Track A envelope                                              | startup failure                                       |
| External action or public-contract widening                                             | startup failure                                       |
| Valid bounded local/test campaign                                                       | immutable candidate mapping; no capability activation |

For this slice, `externalActions` and `publicContractChanges` must both be
`deny`. Accepting `approval_required` would create a future coordination
surface that this mapping-only slice neither owns nor exercises.

### Request narrowing

The startup campaign is an upper bound. Immediately before every owner
handoff, the Gateway clock and request facts narrow it by intersection:

1. current time is before `expiresAt`;
2. the fixed owner module is present in `allowedModules`;
3. the fixed Track A mapping capability is present in
   `allowedCapabilities` and absent from `deniedCapabilities`;
4. an exact campaign activation-scope reference matches a request or
   normalized workspace scope; and
5. the normalized workspace root is inside an allowed prefix using a path
   boundary comparison, never naive string prefix matching.

The current common owner inputs expose `requestRefId` and `workspacePath`, so
the first slice can safely recognize only request and workspace scope refs.
Team/project/session/scenario scope that cannot be proven from both owner
handoffs is a scope miss and maps to enforced. It must not cause a Socket/CLI
field addition.

Unknown root, missing root for a path-scoped campaign, scope miss, or expiry
maps that request to enforced and records a stable reason code. Malformed or
contradictory process configuration fails startup rather than becoming an
enforced fallback, because silently accepting it would hide an operator error.

## Exact owner handoffs

### Conversation carrier

The Gateway provider selects the existing owner operation:

```text
validated per-request mapping
  -> exact ConversationRouteGovernancePosture
  -> instructionRoutingUseCases({ routeGovernancePosture })
  -> governedRouteInstructionRequest.conduct(owner input)
  -> exact owner routeGovernance result
```

Both deterministic opening and structured rerouting must use the same provider
adapter. The adapter may project the owner route output to the existing
Gateway route shape only by retaining every owner route field and using the
exact object returned as
`routeGovernance.effectiveDecision.routeContract`. It must not spread, patch,
merge, compare, or independently derive fields inside that contract.

The private recorder receives the exact owner governance result. The public
route workflow trace continues to receive only its existing route contract and
execution expectation. No governance or campaign field is added.

### Agent Runtime carrier

The Gateway provider wraps only the existing composition-owned
`prepareRuntimeExecution` operation:

```text
existing RuntimeExecutionPreparationInput
  + mapped RuntimeAccessPreparationInput
      posture
      workspaceRoot / artifactRoot / sessionRoot / tempRoot
      execution surface
  -> owner PrepareRuntimeExecution.conduct(...)
  -> exact RuntimeExecutionPreparation.runtimeAccess
```

For a matched local/test request, the activation maps as follows:

- `campaignId`: exact validated campaign id;
- `actor`: validated campaign owner;
- `reason`: validated campaign reason, never recorded verbatim;
- `scopeRefs`: exact matched scope refs;
- `approvedWorkspaceRoots`: the exact normalized matched request root, not an
  unverified prefix and not write authority;
- `activatedAt`: immutable process-configuration resolution time;
- `expiresAt`: parsed campaign expiry in epoch milliseconds; and
- `rollbackRef`: validated rollback reference, never exposed publicly.

For omission, explicit enforced, scope miss, or expiry, the wrapper passes an
explicit enforced owner posture plus the same raw normalized root/surface
facts. It never creates an effective policy or sandbox.

The exact owner `runtimeAccess` result must be retained on the internal
manifest-preparation result. Final driver execution consumes
`runtimeAccess.effectiveToolPolicy`, `runtimeAccess.sandbox`, and
`runtimeAccess.effectiveBlockingGuardrail` directly. The existing Gateway
tool-policy and sandbox projections may continue to supply pre-owner raw facts
for this strict-parity slice, but they may not override or replace the owner
result at a driver or interruption boundary.

Missing or malformed owner results fail before driver creation. There is no
Gateway fallback policy.

## Private evidence boundary

The approved recorder is process-private and in-memory only. It is injected
only into the two owner-handoff adapters and is not injected into a publisher,
run store, session persistence adapter, socket adapter, CLI runner, RSC
component, or runtime inspection service.

One record is upserted by `requestRefId`; the runtime handoff adds `runId` and
runtime evaluations to the same logical record. Production retention must be
bounded, for example by a fixed-capacity FIFO with immutable snapshots. It has
no filesystem writer and no public read port.

Allowed private fields are:

- schema/policy version;
- request/run refs;
- requested/effective mode;
- opaque campaign id;
- scope status and stable reason codes;
- owner rule ids, strengths, evaluated/effective decision codes,
  `wouldBlock`, and timestamps; and
- stable grant/configuration refs already present in owner evidence.

The recorder must project and redact at the boundary. It must not retain the
whole owner objects when those objects include sandbox roots or activation
prose. Prohibited values include raw environment/campaign JSON, prompt content
or excerpts, paths, commands, arguments, credentials, approval prose,
provider material, tool results, attachments, history, secrets, activation
reason, approved roots, and rollback path.

The following existing public/persistent boundaries remain unchanged:

- `chat_trace_event` and `run_trace_event`;
- reply, status, runtime-inspection, coordination, and component events;
- Socket.IO inbound DTOs and event labels;
- CLI arguments, JSON output, and harness evidence output;
- run/session stores and handoff artifacts; and
- package exports, manifests, dependencies, and boundary map.

## Rollback contract

Rollback is configuration rollback plus process restart, never deletion or
bypass of A4 checks.

Default rollback uses a clean process environment:

```sh
env -u COLLAB_GATE_ENFORCEMENT_MODE \
  -u COLLAB_GATE_ENVIRONMENT \
  -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run start
```

Explicit rollback uses `COLLAB_GATE_ENFORCEMENT_MODE=enforced`, no campaign
value, and a process restart. A stale campaign alongside enforced mode is a
startup error, not an ignored latent configuration.

After restart, the same deterministic and structured scenarios must produce
strict owner outputs, no `wouldBlock` transition, and byte-compatible public
event labels and payloads. The in-memory private recorder naturally starts
empty. A4 session admission, cancellation, final-edge checks, and the strict
unavailable workspace authority source remain installed.

## Minimal implementation file set

The current topology permits a smaller consumer slice than the historical
finding while remaining inside packet `90`'s authorized Gateway families.

### New production files

- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-configuration.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement.providers.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-gate-evaluation-recorder.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.ts`

### Existing production files

- `apps/components/generic-sub-domain/chat-gateway/composition/conversation.providers.ts`
  — install the internal configuration/recorder providers.
- `apps/components/generic-sub-domain/chat-gateway/composition/conversation-module.providers.ts`
  — select the governed Conversation owner operation and adapt only its exact
  effective route contract to the existing route output.
- `apps/components/generic-sub-domain/chat-gateway/application/ports/inbound/chat-conversation-use-case-ports.ts`
  — derive the governed owner result type from the existing Conversation
  composition export; do not duplicate the owner shape.
- `apps/components/generic-sub-domain/chat-gateway/composition/runtime-collaboration.providers.ts`
  — add the mapped `runtimeAccess` input around the existing owner operation,
  record the owner result, and return the preparation unchanged.
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation.ts`
  — retain the exact owner `runtimeAccess` result and use its effective
  blocking guardrail for the existing interruption settlement.
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts`
  — use the retained owner effective tool policy and sandbox at the final
  driver input without cloning or recomputation.

No change is required to `main.ts`, `cli.ts`, WebSocket adapters, socket event
builders, `package.json`, root configuration, owner packages, A1/A2/A3/A4
files, or the workspace authority source.

If implementation proves that any additional production carrier is necessary,
the coordinator must first compare it with packet `90`'s exact authorized path
families. A file outside them is a decision stop, not an opportunistic edit.

### Focused tests

New focused tests should be paired with the new files:

- `composition/gate-enforcement-configuration.test.ts`
- `composition/gate-enforcement.providers.test.ts`
- `adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.test.ts`

Existing focused tests to extend:

- `composition/prompt-run.providers.test.ts`
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts`
- `application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts`
- `application/use-cases/chat-prompt/runtime-manifest/runtime-manifest-preparation-recording.test.ts`
- `application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.test.ts`
- `adapters/outbound/socket/chat-prompt-client-publisher.service.test.ts`
- `adapters/inbound/websocket/chat.gateway.test.ts`
- `adapters/inbound/cli/chat-prompt-cli-request.test.ts`
- `adapters/inbound/cli/chat-prompt-cli-runner.test.ts`

Tests may be added without modifying public adapter production files.

## Deterministic validation matrix

| Requirement                         | Deterministic evidence                                                                                                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Omitted strict                      | no gate variables -> both owner postures enforced; current route/runtime output deep-equal; public events byte-equal                                                               |
| Explicit strict                     | explicit enforced with no campaign -> same owner outputs as omission                                                                                                               |
| Unknown/malformed                   | unknown, `shadow`, `warn`, malformed JSON, extra/missing keys, contradiction -> provider construction/startup throws stable value-free error                                       |
| Production fail-closed              | process or campaign production, or production `NODE_ENV` -> startup failure before owner/host calls                                                                                |
| Local/test mapped but nonactivating | matched campaign reaches both owners as exact mapped postures; all evaluated/effective decisions remain equal; no synthetic approval; zero new provider/tool/MCP/write/grant calls |
| Scope miss                          | module/capability/request/workspace miss -> explicit enforced handoff and stable private scope-miss code                                                                           |
| Expiry                              | valid at startup but expired before owner handoff -> enforced; no grace period                                                                                                     |
| Owner result no recompute           | Conversation effective route-contract object identity and Agent Runtime `runtimeAccess`/tool-policy/sandbox object identity survive Gateway handoff                                |
| No fallback                         | missing/malformed owner result -> existing pre-execution failure; driver factory and stream call count zero                                                                        |
| Private original/effective evidence | one immutable redacted record has both evaluated/effective decision codes; forbidden-value recursive scan returns zero                                                             |
| Strict write authority              | deterministic and structured routing receive the same `hasWriteAccess: false`; evidence refs remain empty                                                                          |
| Public stability                    | CLI/socket labels and payload key snapshots unchanged; no gate/campaign/evaluation keys in trace, status, inspection, reply, or component output                                   |
| Restart rollback                    | mapped run, clean-env restart, same scenario -> strict owner results and byte-compatible public events; recorder empty on restart                                                  |
| Developer ready                     | clean-env build + deterministic CLI + health + Socket.IO same-run smoke remains green                                                                                              |

The local/test row is invalid evidence if any effective owner decision differs
from its evaluated decision in this slice. Such a difference is G3 activation
and must stop immediately.

## Required validation commands

Run focused tests first, then the package and boundary checks:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  composition/gate-enforcement-configuration.test.ts \
  composition/gate-enforcement.providers.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.test.ts
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm run typecheck
npm run fitness
git diff --check
```

The developer-ready smoke must run with all three gate variables removed so it
proves the strict default. A separate mapped-process/clean-restart pair proves
rollback. Sandbox loopback restrictions must be reported as environment
limitations and cannot be converted into PASS evidence.

## Decision disposition

Approval record `93` is sufficient because packet `90` explicitly authorizes:

- immutable startup configuration from injected environment/clock inputs;
- local/test scope and expiry narrowing;
- the approved Conversation and Agent Runtime owner posture/result handoffs;
- Gateway-private original/effective evidence;
- unchanged Socket/CLI contracts; and
- rollback by configuration removal or explicit enforced plus restart.

The three environment keys are an internal process-configuration adapter for
that already approved slice. They do not require a new public Socket/CLI or
owner TypeScript decision. This conclusion is conditional on making no CLI
flag, root `.env`/manifest/config schema, package export, dependency, or public
payload change. A fourth operator-visible input or a changed campaign schema
returns to a new decision.

## Stop conditions

Stop and request a new explicit decision if implementation would:

- make any owner evaluated/effective decision differ;
- add a nonempty relaxation allowlist or synthetic approval;
- enable positive/reference-bearing workspace write authority;
- enable a provider, provider-native tool, MCP, local tool, executable skill,
  hook, grant, credential, external action, or distributed worker;
- add or change a Socket.IO/CLI/RSC/status/trace/reply/component field or label;
- persist private evidence to run/session/filesystem storage;
- retain raw prompts, paths, campaign JSON, reason prose, credentials, or
  secrets in evidence;
- recompute/patch an owner route, policy, sandbox, guardrail, grant, or
  compatibility result;
- use path presence as authority or naive prefix matching as scope proof;
- weaken or bypass A1/A2/A3/A4 or the current strict-unavailable authority;
- require a production file outside packet `90`'s authorized Gateway path
  families; or
- require a new environment key, CLI option, root configuration, package
  export, dependency, manifest, lockfile, or boundary-map edit.

## Final disposition

The coordinator may dispatch one serialized Gateway writer for the exact
mapping-only file set above, followed by a different read-only validator. G2
remains deferred until that implementation, rollback evidence, and the final
G2 safety fan-in pass. G3 `development_open` activation remains not started.
