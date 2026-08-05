# Workspace Write Authority Routing Compatibility Validation

## verdict

**PASS**

Packet `62`'s Gateway routing and compatibility slice is independently
validated. Opening resolves workspace-write access exactly once after creating
the request reference and before deterministic Conversation routing; the
deterministic call receives explicit `hasWriteAccess: false` even while the
workspace path is present. The resolver-produced, deeply frozen evidence
object is then passed by reference through submission, route collaboration,
runtime material, routing material, structured readiness, and structured
routing without recomputation.

Structured-route skip and failure/fallback paths retain the deterministic
route and perform no second Conversation route call. A selected structured
route receives the path and explicit false value from the carried evidence,
while workspace-authority evidence references do not enter the structured
model prompt, Conversation input, route collaboration result, trace, socket,
CLI, reply, or status material.

Every packet-`62` regression command was repeated from this terminal. The
focused carrier and public compatibility tests, all three package test suites,
all required typechecks, Gateway build and lint, root typecheck and fitness,
focused boundary checks, and the repository whitespace check pass.

## independent execution provenance

- Validation date: `2026-07-28` in the configured Asia/Seoul timezone
  (`2026-07-27` UTC execution date)
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Starting revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Validator task: `task_78a55328016a`
- Validator dispatch: `ctx_d6f988dd7493`
- Validator terminal: `term_2101959e-5188-4dae-ab2d-b5e3ee986a01`
- W1 writer terminal: `term_2f483d42-6e8f-406e-b71d-f1ea495f01aa`
- W2 writer terminal: `term_dc17608f-cbad-49db-be8d-f2656d8b844c`
- W3 writer terminal: `term_63f7e7bf-7a2e-4877-8207-9198a8098677`
- Runtime: Node `v24.16.0`, npm `11.13.0`
- Packet `62` SHA-256:
  `9d39463107e17826b56cac0d5fee4b18286ea08221ff58ade814aeeb48d23c3d`
- Decision record `64` SHA-256:
  `d9765fcf9bb75fb4d9e989eed1de8b09e4f82434bb2c920b639bd6e6ad334aec`

The validator task, dispatch, and terminal are distinct from every W1, W2, and
W3 writer identity.

## one-call ordering and deterministic result

`PromptRunOpeningReadiness.prepare` has this exact order:

1. resolve the candidate workspace root;
2. create `requestRefId`;
3. await one `WorkspaceWriteAccessResolver.resolve` call;
4. use the returned workspace path as non-authoritative context; and
5. invoke deterministic `RouteInstructionRequest.conduct` with the returned
   path and explicit `hasWriteAccess`.

The focused opening test records the calls as:

```text
workspace-root
request-ref
workspace-write-access
deterministic-route
```

It also proves:

- the resolver is called once;
- the resolver input carries the newly created `req-fixed` reference, exact
  team/user principal, candidate root, and one observed timestamp;
- deterministic routing receives `/workspace/project` together with
  `hasWriteAccess: false`; and
- the opening snapshot retains the exact resolver-returned object and its
  frozen evidence-reference array.

The W3 production carrier files contain no workspace-write resolver or source
token, collaborator, lookup, or call. The only resolver use remains at
opening, so structured routing cannot invoke it again.

## same-object carrier validation

Static source inspection and focused `toBe` assertions establish the carrier:

```text
resolver result
  -> PromptRunOpeningSnapshot.workspaceWriteAccess
  -> PromptRunSubmissionWorkflow route input
  -> PromptRunRouteCollaborationReadiness runtime input
  -> PromptRunRuntimeMaterialReadiness snapshot
  -> PromptRunRoutingMaterialReadiness snapshot
  -> PromptRunStructuredRouteReadiness input
  -> resolveStructuredPromptRoute input
```

No step spreads, reconstructs, refreezes, or replaces the evidence object.
The runtime-artifact and routing-knowledge collaborations receive only its
workspace path where needed. `PromptRunRoutingContextProjection` copies only
the path and boolean into its existing internal workspace shape; with a path
present, the resulting shape is exactly:

```ts
{
  path: '/workspace/project',
  hasWriteAccess: false,
}
```

The route collaboration output intentionally omits
`workspaceWriteAccess`, so private evidence is not retained in the later
execution collaboration or public trace payload.

## structured skip, failure, and selected-route behavior

The structured routing tests independently prove three outcomes:

| Outcome                                        | Validation                                                                                                                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Consultation skipped by deterministic policy   | Returns the identical deterministic `RoutedPromptRequest`; model and Conversation structured calls are both zero.                                                                    |
| Structured judgement malformed/fails admission | `judgeRouteWithStructuredRouter` catches the failure; the deterministic route is retained with a fallback decision and the Conversation structured call is zero.                     |
| Structured route selected                      | Conversation is called once with the carried path and explicit `hasWriteAccess: false`; no workspace-authority evidence reference enters either model or Conversation call material. |

There is no assignment, default, fallback, or path-presence expression that
can turn the carried false value into true. The former
`hasWriteAccess: true` path fallback was removed from
`PromptRunRoutingContextProjection`.

## public compatibility and non-leakage

The W3 dispatch changed exactly the 15 packet-`62`
deterministic-to-structured carrier and paired-test paths. It did not edit:

- Socket.IO or socket publisher adapters;
- CLI request, runner, or output contracts;
- inbound public request/use-case ports;
- reply, status, or public-status domain projections;
- Conversation or Agent Runtime;
- package exports, dependencies, lockfiles, root configuration, or the module
  boundary map.

The submission trace projection still contains only the existing route
workflow expectation, route contract, route execution expectation, request
reference, and task reference. The structured model receives the existing
routing context, which includes path and false but no authority source or
authority evidence references. The synthetic private
`opaque-authority-ref-1` fixture is explicitly absent from both model and
Conversation call captures and appears nowhere in production source.

Nine focused public-shape tests passed across:

- WebSocket ingress;
- CLI request parsing/usage;
- socket client publication and emission;
- reply and public status projections; and
- structured-route and runtime system prompts.

The integrated full Gateway suite also passed all 682 tests. Existing
route-contract trace evidence IDs are a separate pre-existing Conversation
trace concept; this validation does not conflate them with the new private
workspace-authority evidence references.

## scope and concurrent-worktree attribution

Orca's completed W3 dispatch record names exactly the 15 authorized packet
paths and no sixteenth file. The source changes are confined to the eight
carrier/projection files and their seven paired tests named in packet `62`.

The shared worktree also contains older, separately tracked G0B
developer-ready changes to the Chat Gateway README, package script, main/CLI
bootstrap, CLI usage path, test-runtime composition, and smoke script. Orca
attributes those files to completed task `task_8e4091dd4648`, not W1, W2, W3,
or this validator. The package-manifest change adds only that prior
developer-ready smoke script; it does not add a dependency or export.

Accordingly, a whole-worktree `git diff` is not an isolation mechanism for
packet `62`. Dispatch provenance establishes that packet `62` did not create
the older CLI/manifest changes, while the current integrated CLI and public
shape tests prove that the combined worktree remains compatible.

The separately approved packet-`68` correction also added only internal
type-only prompt-run barrel exports and canonical type imports; report `70`
already independently validated their zero-runtime semantics. No package
export or public subpath was added.

Root `package.json`, `package-lock.json`, `tsconfig.json`, `turbo.json`, and
`config/project-structure/module-boundary-map.mjs` have no current diff.
Socket adapters, inbound public use-case ports, and prompt-run reply/status
domain files also have no current diff.

## focused validation

The clean W2/W3 carrier invocation passed:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-structured-route-readiness.test.ts \
  application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts \
  domain/prompt-run/context/prompt-run-routing-context.test.ts
```

Result: **PASS**, 9 files and 18 tests.

The clean public compatibility invocation passed:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  adapters/inbound/websocket/chat.gateway.test.ts \
  adapters/inbound/cli/chat-prompt-cli-request.test.ts \
  adapters/outbound/socket/chat-prompt-client-publisher.service.test.ts \
  adapters/outbound/socket/chat-socket-emitter.service.test.ts \
  domain/prompt-run/reply/prompt-reply.test.ts \
  domain/prompt-run/reply/prompt-run-public-status-view.test.ts \
  application/use-cases/chat-prompt/status-report/status-report-public-status-view.test.ts \
  domain/prompt-run/route/prompt-run-structured-route-prompt.test.ts \
  domain/prompt-run/support/prompt-run-system-prompt.test.ts
```

Result: **PASS**, 9 files and 28 tests.

## full regression commands

All packet-`62` full-regression commands passed:

| Command                                                                      | Result                                                                                         |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`      | PASS; 260 files, 682 tests                                                                     |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | PASS                                                                                           |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`     | PASS                                                                                           |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run lint`      | PASS                                                                                           |
| `npm --prefix apps/components/core-domain/conversation run test`             | PASS; 32 files, 187 tests                                                                      |
| `npm --prefix apps/components/core-domain/conversation run typecheck`        | PASS                                                                                           |
| `npm --prefix apps/components/core-domain/agent-runtime run test`            | PASS; 100 files, 1001 tests                                                                    |
| `npm --prefix apps/components/core-domain/agent-runtime run typecheck`       | PASS                                                                                           |
| `npm run typecheck`                                                          | PASS                                                                                           |
| `npm run fitness`                                                            | PASS; central governance, documentation, plugin-runtime contract, and Turbo fitness entrypoint |
| `git diff --check`                                                           | PASS; no diagnostics                                                                           |

## focused boundary checks

The following independent boundary invocations also passed:

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
node governance/hexagonal-architecture/composition-boundary-fitness.mjs --strict
```

Results:

- Chat Gateway port boundary: **PASS**, zero findings;
- strict component layer dependency: **PASS**;
- strict component hexagonal shape: **PASS**; and
- strict composition boundary: **PASS**.

The carrier respects the module operating model: application orchestration
consumes an outbound port type, the domain routing projection receives only
plain path/boolean values, adapters remain outside domain/application, and
composition owns the unavailable-source binding.

## residual state

- G2 remains deferred pending the separate V1 contract/source validation and
  coordinator fan-in.
- This report validates no production-positive source, capability activation,
  `development_open`, relaxation allowlist, approval lifecycle, canonical root
  verifier, run binding, consumption integration, or write edge.
- Workspace paths remain routing context only; the default production
  authority result remains false/unavailable.
