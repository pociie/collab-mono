# EM4 Gateway Shadow Integration Design Review

## Verdict

`RETURN` — the Gateway shadow design is bounded and implementable, but the source slice
must not start yet. EM3's Runtime mode catalog is additive and accepted as inactive, while
the existing Agent Runtime public surfaces expose neither
`DeriveRuntimeExecutionProfile` nor a composition-owned instance of that use case.

Gateway therefore has no legal way to call the Runtime-owned catalog today:

- importing `application/derive-runtime-execution-profile.ts` or
  `domain/execution-mode/**` would cross the package export and module boundary;
- reproducing the policy table in Gateway would transfer Runtime ownership to the wrong
  module; and
- adding Runtime exports during the Gateway integration slice would violate the selected
  plan's rule that Conversation and Runtime owner files are not modified in that slice.

A separate, inactive Runtime-owner exposure checkpoint is required first. After that
checkpoint passes, the Gateway slice described below is `PASS-DESIGN` and may proceed.
This return does not reopen EM3 semantics and does not authorize D2-D5, effective routing,
legacy deletion, a public mode field, positive workspace authority, or workflow UI events.

## Review Scope And Evidence

- active plan:
  `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`
- frozen Gateway boundary:
  `tmp/harness/execution-mode-routing/20260805-em1-owner-contract/20-gateway-owner-finding.md`
- owner fan-in:
  `tmp/harness/execution-mode-routing/20260805-em1-owner-contract/80-owner-contract-fan-in.md`
- accepted purpose contract:
  `tmp/harness/execution-mode-routing/20260805-em2-conversation-purpose/50-independent-acceptance-review.md`
- accepted inactive Runtime contract:
  `tmp/harness/execution-mode-routing/20260805-em3-runtime-mode-contract/30-independent-re-review.md`
- inspected current Gateway opening, continuation, route collaboration, submission,
  cancellation, workspace, composition, trace, Socket, and CLI boundaries
- product files modified by this review: none
- commit created by this review: no

## Blocking Runtime-Owner Prerequisite

### EM4-P0 — inactive Runtime composition exposure

This is a separate Runtime-owner slice, not part of Gateway integration. It must expose the
already accepted EM3 contract through existing package subpaths without introducing a new
export-map path or changing runtime behavior.

Required owner changes:

| File                                                                                                      | Required symbol/change                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/components/core-domain/agent-runtime/application/ports/inbound/derive-runtime-execution-profile.ts` | Own the `DeriveRuntimeExecutionProfile` inbound interface; the existing use case implements it.                                                                                        |
| `apps/components/core-domain/agent-runtime/inbound.ts`                                                    | Type-export `DeriveRuntimeExecutionProfile` and its input contract.                                                                                                                    |
| `apps/components/core-domain/agent-runtime/read-model.ts`                                                 | Type-export the immutable mode envelope/profile/workstream/capability/workspace snapshots needed by consumers; do not expose the catalog implementation.                               |
| `apps/components/core-domain/agent-runtime/composition/runtime-mode.ts`                                   | Add `runtimeModeUseCases()` returning a frozen `deriveRuntimeExecutionProfile` use-case instance. No provider, tool, worker, model, workspace, or execution adapter may be wired here. |
| `apps/components/core-domain/agent-runtime/composition/index.ts`                                          | Export `runtimeModeUseCases` and its composition interface.                                                                                                                            |
| `config/project-structure/module-boundary-map.mjs`                                                        | Add only the new composition factory/interface names to the existing Agent Runtime composition allowlist.                                                                              |
| `apps/components/core-domain/agent-runtime/test/runtime-mode-composition-contract.test.ts`                | Prove the public inbound/read-model/composition path, immutable clone semantics, zero-grant markers, and absence of execution side effects.                                            |

The implementation class may remain at
`application/derive-runtime-execution-profile.ts`, but it must implement the inbound port
owned under `application/ports/inbound/`. The composition factory is the only concrete
construction surface Gateway may use. Do not export `RuntimeModePolicyCatalog`, internal
mode templates, alias tables, or transition implementation classes.

EM4-P0 validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-contract.test.ts \
  test/runtime-mode-composition-contract.test.ts
npm --prefix apps/components/core-domain/agent-runtime run lint
node governance/governance-fitness.mjs
git diff --check
```

EM4-P0 must receive a Runtime-owner review and an independent `PASS-INACTIVE` checkpoint.
Gateway source work remains stopped until that evidence exists.

## Accepted Gateway Shadow Flow After EM4-P0

```text
server request identity
  -> private continuation-binding lookup
  -> Conversation purpose decision
  -> Gateway-owned precedence selection
  -> trusted canonical workstream/capability evidence
  -> capability-conditional shadow workspace projection
  -> Runtime-owned profile derivation
  -> private legacy/shadow mismatch recording
  -> unchanged legacy route/provider/model/tool/workspace execution
  -> shared atomic terminal cleanup for Runtime route session and shadow binding
```

Every value before the final legacy branch is report-only. It cannot be passed to current
route preparation, model client creation, runtime claim selection, dynamic workflow
materialization, tool admission, workspace mutation, Socket/CLI DTOs, or trace publishers.

## Exact Gateway Contracts

### 1. Purpose consumption

Add a Gateway-private token `DECIDE_CONVERSATION_PURPOSE` to
`application/ports/inbound/chat-conversation-use-case-ports.ts`, importing only the
Conversation `DecideConversationPurpose` inbound type and its read-model types. In
`composition/conversation-module.providers.ts`, bind that token to
`instructionRoutingUseCases().decideConversationPurpose`.

The existing `ROUTE_INSTRUCTION_REQUEST` provider stays byte-for-byte semantically
effective, including its gate-posture parity checks and gate evidence recording. Purpose
is evaluated with the server-issued `requestRefId`, prompt content, and optional task ref;
only Conversation owns classification and evidence. Gateway must not duplicate the
classifier.

### 2. Selection precedence, with transport explicit mode excluded

Introduce `PromptRunShadowModeSelector` under
`domain/prompt-run/shadow-mode/prompt-run-shadow-mode-selector.ts`. Its frozen precedence
is:

1. approved composition-private per-request material from
   `PromptRunTrustedModeInputReader`;
2. a valid existing continuation binding;
3. a trusted harness/session default;
4. Gateway's purpose mapping;
5. `communication` fallback.

Item 1 has an absent-by-default in-memory provider keyed by a server-issued request
identity. It is not populated by `SubmitPromptRequest`, Socket, CLI, RSC, prompt text, or
context refs. D4 remains untouched.

Purpose mapping is deliberately narrow:

| Conversation purpose | Shadow mode                                                        |
| -------------------- | ------------------------------------------------------------------ |
| `communication`      | `communication`                                                    |
| `task`               | `single_task`                                                      |
| `loop`               | `loop`                                                             |
| `workflow_control`   | valid binding through precedence item 2, otherwise `communication` |

`deep_loop` is never inferred from purpose or wording. It is available only from approved
internal material or a Runtime-accepted transition with fresh reason and budget evidence.
`providerId`, `model`, `reasoningEffort`, legacy route kind, target type, work-area labels,
workspace presence, and gate posture are forbidden selector inputs.

### 3. Session binding

Add a separate `PromptRunShadowModeBindingRegistry` port and
`InMemoryPromptRunShadowModeBindingRegistry` adapter. This registry is not
`ContinuablePromptRequests` and is not the opaque Agent Runtime `RuntimeRouteSession`.

An immutable binding contains:

- server-issued request identity and private principal identity;
- requested/effective mode and selection-source enum;
- Runtime policy version;
- canonical workstream and capability IDs;
- transition decision/reason refs;
- selected/expiry/cancel/closed lifecycle state;
- value-free evidence refs and rollback category.

A continuation resolves only when request correlation, team/user principal, optional task
correlation, active state, expiry, and Runtime transition policy all validate. A client
request ref alone is insufficient. Missing, malformed, expired, cancelled, closed, or
principal-mismatched material fails closed to normal precedence; it never elevates mode.

`ContinuablePromptRequests.prepareContinuation()` must consult this companion registry
before reusing shadow binding material, while its existing request snapshot behavior
remains effective and unchanged. The binding registry must store copied/frozen data, not a
mutable reference owned by the caller.

### 4. Runtime catalog call

Add a Gateway outbound anti-corruption port
`RuntimeModeProfileDeriver` in
`application/ports/outbound/runtime/runtime-mode-profile-deriver.ts`. Bind it in a new
`composition/runtime-mode-shadow.providers.ts` adapter that calls only
`runtimeModeUseCases().deriveRuntimeExecutionProfile` from EM4-P0.

Gateway supplies selected mode, canonical workstreams, evidence-backed capability
requests, current enforcement posture, and shadow workspace state. Gateway treats the
returned zero-grant envelope as immutable observation. It must not select a model/provider,
grant a tool, dispatch a worker, open a Runtime route session, or mutate workspace from
that envelope.

### 5. Canonical workstream shadow derivation

Add `PromptRunShadowWorkstreamEvidenceReader`, with an empty-by-default provider. Accepted
inputs are already canonical Runtime workstream IDs plus non-empty value-free evidence
refs from trusted internal task/phase configuration.

Rules:

- purpose alone selects no workstream;
- the initial default is `[]`;
- `task` may carry at most one explicit canonical workstream;
- loop modes may carry only the bounded phase workstreams accepted by Runtime policy;
- `develop`, `development`, `front`, `back`, `ui`, prompt wording, target, route kind,
  `workspace_edit_plan`, team scopes, claimed-agent areas, and `autoRoute` are never inputs;
- if legacy alias material must later be observed, normalization occurs through a
  Runtime-owned public normalizer in a separate compatibility slice, never through a
  Gateway alias table; and
- generic `implementation` never expands to frontend plus backend.

The existing
`domain/prompt-run/runtime/prompt-run-runtime-claim-projection.ts#requestedWorkAreas`
continues to drive legacy effective behavior during EM4. Shadow code may compare its
output but cannot consume it as a shadow selector. Deletion belongs to EM6.

### 6. Value-free mismatch categories

Add `PromptRunShadowMismatchClassifier` and a separate
`PromptRunShadowModeObservationRecorder`. Do not extend
`PromptRunGateEvaluationRecorder` or current public traces.

The closed category vocabulary is:

- `aligned`
- `legacy_status_planning_expansion`
- `legacy_workspace_edit_front_back_expansion`
- `legacy_design_without_explicit_capability`
- `legacy_specialist_claim_without_canonical_workstream`
- `legacy_auto_route_without_mode_authority`
- `legacy_topology_differs_from_shadow_workflow`
- `legacy_model_tier_differs_from_shadow_profile`
- `legacy_workspace_resolution_when_not_requested`
- `shadow_selection_rejected`
- `shadow_profile_derivation_unavailable`

The recorder stores only server correlation, enum/category, policy version, counts,
selection source, workspace-state enum, lifecycle state, and value-free evidence refs. It
must not store content, paths, user values, provider/model names, raw reasoning, secrets,
credentials, authority refs, or positive authority material. Each non-aligned category has
owner `chat-gateway-compatibility`, rollback `disable-shadow-observer`, and the named EM6
removal target. Recorder failure is fail-safe for effective legacy execution but produces
a private `shadow_profile_derivation_unavailable` observation when possible.

### 7. Capability-conditional workspace shadow

Add `PromptRunShadowWorkspaceProjection` in the shadow readiness path:

- no `workspace.read`/`workspace.write` request -> `not_requested`,
  `authorityLookupExpected: false`;
- workspace capability with no candidate -> `unavailable`,
  `authorityLookupExpected: true`;
- workspace capability with a candidate path -> `present_untrusted`,
  `authorityLookupExpected: true`.

The shadow projector never calls `WorkspaceWriteAccessResolver`, creates a root, or mints
authority. The current opening flow still performs its one unconditional legacy resolver
call, so effective behavior and call count remain unchanged. Shadow records
`legacy_workspace_resolution_when_not_requested` when the new plan would have skipped
that call. A later activation slice, after the relevant gate decision, may reorder the
effective resolver; EM4 may not.

If current legacy evidence unexpectedly contains positive read/write authority, EM4 stops
instead of importing it into shadow. Positive authority remains D3. A path is
`present_untrusted` at most.

### 8. Cancellation and close-once

Extend the internal `PromptRunCancellationSessionRegistry.register()` input with an
optional, idempotent `terminalCleanup` lease. The in-memory implementation must atomically
claim the record once, abort once, close the existing Runtime route session once, and close
the shadow binding lease once in nested `finally` blocks. Cancellation and normal
settlement race through the same existing `claim()` boundary.

`PromptRunSubmissionWorkflow` owns pre-registration failure cleanup. Once registration
succeeds, the cancellation registry owns terminal cleanup. A route-unavailable response,
opening failure, preparation failure, normal completion, cancellation, duplicate
cancellation, and an exception from Runtime session close must each leave the binding
closed exactly once. The Runtime route-session object is never used as mode storage.

The existing submission `finally` is accepted as terminal only because it currently owns
the Runtime route-session terminal lifetime. If tests show `preparedRouteExecution.start()`
can return while the run is still resumable, stop and bind cleanup to a proven terminal
`RunRegistryService` transition instead; do not guess from promise completion.

## Gateway Source Slice

The post-EM4-P0 Gateway implementation is one additive shadow consumer slice. Expected
files and symbols are:

### New files

- `domain/prompt-run/shadow-mode/prompt-run-shadow-mode-selector.ts`
  - `PromptRunShadowModeSelector`
  - `PromptRunShadowModeSelection`
- `domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.ts`
  - `PromptRunShadowMismatchCategory`
  - `PromptRunShadowMismatchClassifier`
- `application/ports/outbound/runtime/runtime-mode-profile-deriver.ts`
  - `RuntimeModeProfileDeriver`
- `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`
  - `PromptRunShadowModeBindingRegistry`
  - `PromptRunShadowModeBindingLease`
- `application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.ts`
  - `PromptRunShadowModeObservationRecorder`
- `application/ports/outbound/run/prompt-run-trusted-mode-input-reader.ts`
  - `PromptRunTrustedModeInputReader`
- `application/ports/outbound/run/prompt-run-shadow-workstream-evidence-reader.ts`
  - `PromptRunShadowWorkstreamEvidenceReader`
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.ts`
  - `PromptRunShadowModeReadiness`
  - `PromptRunShadowWorkspaceProjection`
- `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts`
- `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-observation-recorder.ts`
- `composition/runtime-mode-shadow.providers.ts`

### Existing files with bounded edits

- `application/ports/inbound/chat-conversation-use-case-ports.ts`
  - add the private purpose-use-case token/type only
- `composition/conversation-module.providers.ts`
  - bind purpose use case; preserve legacy route provider
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
  - inject shadow readiness
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
  - prepare and record private shadow snapshot beside unchanged opening data
- `application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.ts`
  - require valid companion binding for shadow reuse
- `application/ports/outbound/run/prompt-run-cancellation-session-registry.ts`
  - add optional internal cleanup lease
- `adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.ts`
  - settle both resources behind one atomic claim
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.ts`
  - transfer or close the shadow lease; no execution input changes
- `composition/prompt-run-submission.providers.ts`
  - wire the shadow collaborators only
- `composition/prompt-run-workflow.providers.ts`
  - instantiate the private registries/recorder
- `composition/chat-gateway.tokens.ts`
  - composition-private shadow tokens
- `app.module.ts`
  - register the additive provider list if current provider aggregation requires it
- `README.md`
  - document the inactive Conversation/Runtime collaboration and public non-contract

Do not edit Socket, CLI, RSC, public event schemas, client publishers, route execution,
model factories, runtime claims, tool policies, workspace writers, Conversation source,
or Agent Runtime source in this Gateway slice.

## Required Focused Tests

New focused tests:

1. `domain/prompt-run/shadow-mode/prompt-run-shadow-mode-selector.test.ts`
   - all five precedence levels;
   - transport/request fields cannot select or elevate mode;
   - control without valid binding falls back to communication;
   - deep-loop is internal/transition-only.
2. `domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.test.ts`
   - every closed category;
   - generic implementation never becomes front/back;
   - no values enter observations.
3. `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.test.ts`
   - purpose consumption and Runtime catalog call;
   - empty default workstreams/capabilities;
   - communication with `front` wording stays communication/no workstream;
   - `workspace_edit_plan` remains only a legacy mismatch;
   - no workspace capability produces `not_requested` without calling authority;
   - requested workspace produces unavailable/present-untrusted only.
4. `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.test.ts`
   - principal, correlation, task, expiry, cancelled, closed, and transition validation;
   - immutable snapshots and idempotent lease close.
5. `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-observation-recorder.test.ts`
   - value allowlist and secret/path/prompt rejection.

Required extensions to existing tests:

- `prompt-run-opening-readiness.test.ts`
  - legacy workspace resolver/route call count and output unchanged;
  - shadow is private and does not change returned public/effective fields.
- `context-evidence-continuation.test.ts`
  - valid binding reuse and every fail-closed invalidation case.
- `prompt-run-submission-workflow.test.ts`
  - pre-registration failure, no-route, normal terminal, and close-exception cleanup.
- `in-memory-prompt-run-cancellation-session-registry.test.ts`
  - completion-first, cancel-first, double cancel, settle-after-cancel, and both cleanup
    resources exactly once.
- `run-cancellation-workflow.service.test.ts`
  - cancel closes both leases without changing reply/event behavior.
- `chat-prompt-cli-request.test.ts`, `chat.gateway.test.ts`,
  `chat-prompt-client-publisher.service.test.ts`, and
  `prompt-run-event-envelope-parity.test.ts`
  - explicit negative assertions that no mode/profile/workstream/shadow field was added.

Package validation after focused tests:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run typecheck
node governance/governance-fitness.mjs
git diff --check
```

## Invariants To Prove Before Review

- `SubmitPromptRequest` has exactly its current field set; no execution mode is added.
- current Socket, CLI, RSC, event, trace, and publisher payloads are unchanged.
- the existing legacy route is still the sole effective route.
- the existing provider/model/reasoning/tool/workspace execution inputs are unchanged.
- the legacy workspace resolver call count is unchanged during shadow.
- shadow code causes zero model, provider, tool, worker, network, filesystem, or workspace
  mutation calls.
- no legacy route/target/work-area/alias becomes a shadow selector.
- Runtime owns every profile/workstream/capability semantic decision.
- `development_open` neither selects a mode nor grants a capability.
- cancellation and normal settlement close Runtime session and shadow binding exactly once.
- shadow evidence is process-private, bounded, value-free, and has owner/rollback metadata.

## Stop And Return Conditions

Stop the Runtime prerequisite if it exports the catalog implementation, changes package
export paths, activates execution, or fails independent owner review.

Stop the Gateway slice immediately if any of the following occurs:

- Gateway deep-imports or reimplements Agent Runtime mode policy;
- Conversation or Runtime owner files are edited in the Gateway slice;
- a Socket/CLI/RSC/public DTO or event changes without D4/D5;
- prompt, provider, model, reasoning, route, target, workspace presence, legacy area, or
  `autoRoute` can elevate mode/workstream/capability;
- `develop` expands to front/back or a static design/front/back table appears;
- shadow output enters effective model/provider/tool/workspace/topology selection;
- the shadow branch calls workspace authority for `not_requested`, performs a second
  legacy resolver call, observes positive authority, or mutates workspace;
- a value-bearing prompt/path/principal/secret/authority enters mismatch evidence;
- a binding can be reused by request ref alone, across principals, after expiry, or after
  cancel/close;
- Runtime route-session or shadow binding cleanup can occur zero or more than one time;
- promise return is used as terminal proof when execution can still resume;
- legacy behavior is deleted or changed before the later activation/removal gates; or
- a mismatch category lacks a compatibility owner and rollback path.

## Handoff Decision

The next permissible action is EM4-P0 under the Agent Runtime owner. Once its focused
tests, governance fitness, and independent `PASS-INACTIVE` review are recorded, dispatch
the Gateway source slice exactly as bounded above. Until then, remain `RETURN`; do not use
a deep import or local policy copy as a shortcut.
