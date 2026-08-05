# EM4-P1 Chat Gateway Private Shadow Implementation Report

## Verdict

`PASS-BOUNDED` — EM4-P1 is implemented as an additive, process-private, zero-grant shadow
beside the unchanged legacy prompt opening path. Conversation still owns purpose,
Agent Runtime still owns mode/profile/capability policy, and Gateway owns only conservative
selection, sanitation, compatibility comparison, and bounded private recording.

This owner verdict is ready for independent review. It does not authorize P2 continuation
binding or cancellation lifetime work, D1 activation, D2/D3 gate or authority changes, D4
public mode input, D5 workflow observation/UI output, or EM6 legacy deletion.

Post-review correction: the initial verdict and validation claims are superseded by the
independent `RETURN` in `20-independent-review.md` and the remediation evidence in
`30-return-remediation-report.md`. In particular, the original report overstated integrated
auto-route comparison, one-step rollback, recorder admission, Runtime safety-marker
preservation, policy-version drift handling, and complete changed-file Prettier coverage.

## Authority And Scope

- baseline commit: `90b065e`
- authoritative fan-in:
  `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- Gateway design:
  `../20260805-em4-shadow-boundary/20-gateway-shadow-integration-review.md`
- policy/security boundary:
  `../20260805-em4-shadow-boundary/30-policy-security-compatibility-review.md`
- compatibility baseline: `05-compatibility-baseline.md`
- product owners edited: Chat Gateway only
- Conversation/Agent Runtime source edited: no
- commit created: no

## Implemented Boundary

### Conversation purpose and Runtime collaboration

- `DECIDE_CONVERSATION_PURPOSE` is a Gateway-private token bound from
  `instructionRoutingUseCases().decideConversationPurpose`.
- The existing governed `ROUTE_INSTRUCTION_REQUEST` provider remains the sole effective
  legacy route and retains its posture/evaluation parity checks.
- `chat-runtime-use-case-ports.ts` is the sole Gateway application boundary for the
  Runtime-owned derive, transition, and legacy-normalizer inbound roles.
- `runtime-mode-shadow.providers.ts` constructs one private `runtimeModeUseCases()` bundle
  and projects the three roles by DI.
- P1 invokes profile derivation only. Transition and normalizer roles are intentionally
  wired but inactive; no P2 binding/transition or legacy-alias selection was pulled forward.

No Gateway application/domain file imports Runtime or Conversation implementation,
domain, application, read-model, or composition paths. Composition alone imports the
approved owner composition surface.

### Conservative shadow selection

`PromptRunShadowModeSelector` implements a closed, pure selection candidate:

- Conversation `communication -> communication`;
- `task -> single_task`;
- `loop -> loop`;
- `workflow_control -> communication` fallback because P2 binding does not yet exist;
- low/non-finite confidence -> communication fallback;
- trusted private input may narrow but cannot widen the purpose candidate;
- `deep_loop` is rejected until an accepted Runtime transition exists in P2.

The selector has no content, history, attachment, provider, model, reasoning, path, route,
target, work-area, posture, gate, or public transport input. Prompt wording such as
`deep loop`, `front`, `back`, `design`, or `development_open` reaches only the
Conversation purpose owner and cannot directly select mode or workstream.

Trusted mode, workstream, and capability readers are composition-private and empty by
default. Workstream evidence must be non-empty value-free refs. Runtime derivation remains
the owner validation for workstream cardinality, capability support, immutable profile,
budget, capability decision, and zero-grant markers.

### Domain purity and local material

Pure selector, mismatch, workspace projection, and sanitation vocabulary live under
`domain/prompt-run/shadow-mode/**` and are exported through `domain/prompt-run/index.ts`.
They import neither application code nor owner packages.

The local closed mode/workstream/capability types are anti-corruption and recorder
sanitation projections only. They do not contain or reproduce Runtime model-tier tables,
reasoning policy, topology policy, budgets, capability decisions, transition rules,
normalizer aliases, provider/tool admission, authority, or policy catalog behavior. The
injected Runtime derive use case remains the only profile/policy computation.

### Workspace and posture

Shadow workspace projection is pure and has no authority collaborator:

- no workspace capability -> `not_requested` and `authorityLookupExpected: false`;
- workspace capability without a candidate -> `unavailable`;
- workspace capability with a candidate -> `present_untrusted`.

It never calls `WorkspaceRootResolver`, `WorkspaceWriteAccessResolver`, authority source,
`bindRun`, `consume`, approval, filesystem, or mutation. The already-computed legacy
candidate may be passed to Runtime as `present_untrusted`; its root is never recorded.
`read_authorized` or `write_authorized` returned to shadow causes private unavailable
degradation rather than recording or activation.

A private posture reader reuses `GatewayGatePostureMapper` for owner module
`agent-runtime` and returns only `enforced | development_open`. Posture is passed
orthogonally to Runtime derivation and recorded as an enum. Tests prove changing posture
does not change mode, workstream, capability, workspace status, or authority expectation.
No campaign, root, actor, reason, scope, or gate-rule material is retained.

The effective opening still calls its legacy workspace root/access resolvers once in the
same order before deterministic routing. P1 neither skips nor duplicates that call.

### Closed mismatch and private recorder

The classifier emits only the exact accepted categories:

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

Legacy status/front/back/design/agent facts are one-way diagnostic comparison only. They
never feed the selector, trusted readers, Runtime derivation input, or effective route. The
auto-route category is reserved and covered only by the pure classifier in P1: opening has
no trusted legacy auto-route fact and imports neither the later runtime claim nor route
readiness. `25-auto-route-mismatch-deferral-decision.md` defers integrated emission and
differential evidence to the legacy compatibility/removal slice; D1 remains closed until
that evidence exists.

`InMemoryPromptRunShadowModeObservationRecorder`:

- is process-private and has no publisher or read port;
- is fixed-capacity with oldest-record eviction;
- reconstructs an explicit allowlisted projection instead of spreading caller objects;
- recursively freezes records and nested arrays;
- accepts only exact own data keys/descriptors, closed enum/count values, a server-issued
  `req-*` correlation, and bounded value-free owner policy-version syntax;
- excludes prompts, history, attachments, paths, principals, provider/model values,
  reasoning, credentials, campaign/gate material, authority refs, tools, and Runtime/legacy
  aggregate objects;
- pins rollback owner `chat-gateway-compatibility` and disposition
  `disable-shadow-observer`.

Both concrete recorder failure and replacement observer failure are swallowed at the
shadow/opening boundary, so neither enters legacy failure handling. Production composition
injects the stable private observer token. `COLLAB_PROMPT_RUN_SHADOW_MODE=disabled` selects
a frozen no-op in one process configuration step; absent or exact `enabled` preserves the
default rollout, while any invalid value fails closed to the no-op.

## Effective And Public Compatibility

`PromptRunOpeningSnapshot` retains exactly:

1. `workspacePath`
2. `workspaceWriteAccess`
3. `routedPrompt`
4. `requestRef`
5. `workflowContext`
6. `routeWorkflowExpectation`

Shadow data is derived and recorded inside readiness, then discarded. It is not attached
to route collaboration, runtime material, provider/model preparation, structured routing,
route execution, tool admission, workspace execution, cancellation, session lifetime,
failure response, trace, status, inspection, or client publishers.

Enabled, disabled, and throwing observer variants produce the same snapshot keys/values,
continuation memory, and legacy order:

```text
workspace-root -> request-ref -> workspace-write-access -> deterministic-route -> remember
```

Public compatibility evidence:

- `SubmitPromptRequest`, WebSocket, RSC, status, inspection, trace, React, and event source
  files were not modified;
- WebSocket continues to delegate its untyped request verbatim; no new validator/error
  behavior was introduced;
- CLI continues to reject unknown `--execution-mode`; no mode option/help text was added;
- the six `RunGatewayPublisherService` envelopes are tested exactly and recursively
  negative for mode/shadow/profile/workstream/capability/posture keys;
- RSC and effective route/prepared/socket source scans contain no P1 shadow field;
- no public publisher receives the private recorder.

Provider, model, reasoning, tool, worker, MCP, shell, network, filesystem, authority, and
mutation call counts cannot increase from P1: the shadow dependency graph contains none of
those ports. Opening parity additionally proves the only existing effective workspace
access call remains exactly once. Runtime route-session/cancellation files are unchanged;
P2 close-once work is absent.

## Files And Slices

### Contracts and pure domain

- local Conversation/Runtime inbound DI roles
- private trusted-mode/workstream/capability/posture/recorder ports
- `domain/prompt-run/shadow-mode/**` selector, workspace, mismatch, and sanitation material
- prompt-run domain index exports

### Application and adapters

- `PromptRunShadowModeReadiness`
- opening observer collaborator and fail-safe private invocation
- bounded in-memory recorder

### Composition

- Conversation purpose provider
- Runtime mode composition provider
- empty private reader and posture/recorder providers
- opening collaboration/submission wiring
- package README collaboration note

### Tests

- selector and exact mismatch vocabulary
- workspace/profile/posture/readiness and prompt isolation
- recorder capacity, deep freeze, allowlist, and recursive value absence
- opening on/off/throwing parity and exact snapshot keys
- purpose/Runtime/private provider graph and empty defaults
- CLI negative public mode input
- exact run publisher public envelopes

## Validation

### Focused P1

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- <9 focused files>
```

Result: `PASS` — typecheck; 9 files, 32 tests.

### Compatibility baseline

The exact 11-file baseline command from `05-compatibility-baseline.md` passed after P1.

Result: `PASS` — 11 files, 46 tests.

### Full package and owner checks

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Result: `PASS` — Gateway 276 test files / 827 tests; all other commands passed.

### Architecture and public surfaces

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict
node governance/public-surfaces/package-public-import-fitness.mjs --strict
node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p1-pycache node governance/governance-fitness.mjs
```

Result: `PASS` for every command. The explicit cache prefix avoids the managed sandbox's
host Python cache path and does not change product behavior.

### Source negatives and formatting

- no new owner deep import in the P1 diff;
- no application or owner-package import under the pure shadow domain;
- `runtimeModeUseCases` production use occurs only in the composition provider;
- no shadow/mode field in RSC, effective route/prepared, Socket publisher, or public request
  source;
- no changed product file under WebSocket, RSC, public socket publishers,
  `SubmitPromptRequest`, React, Runtime, or Conversation;
- the original incomplete targeted Prettier check missed seven changed files and is
  superseded by the complete changed-file check in `30-return-remediation-report.md`;
- `git diff --check` passes.

The pre-existing whole Gateway tree is not globally Prettier-clean (the unmodified baseline
reports hundreds of warnings), so no unrelated bulk formatting was performed.

## Stop Conditions Rechecked

- no public input/output or UI change;
- no shadow-to-effective route/provider/model/reasoning/tool/workspace link;
- no mode/workstream elevation from prompt, legacy route, label, or alias;
- no front/back/design/develop expansion in the selector/readers;
- no positive authority, provider/tool/worker, or mutation call;
- no value-bearing private observation;
- no Conversation/Runtime owner-source edit or deep import;
- no continuation binding, transition activation, cancellation lease, or close-once P2 edit;
- no legacy deletion.

## Handoff

Dispatch an independent EM4-P1 policy/security/compatibility review. P2 remains stopped
until this implementation, public differential evidence, rollback behavior, and value-free
recorder receive an independent PASS.
