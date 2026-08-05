# EM4-P0 Agent Runtime Collaboration Surface Implementation Report

## Verdict

`PASS-INACTIVE` — the Agent Runtime-owned collaboration surface required before EM4
Gateway shadow work is implemented and verified. Three type-only inbound ports expose
application roles, one frozen composition bundle wires the internal implementations, and
the exact two-name composition allowlist delta is present.

No mode is activated. No Gateway, Conversation, Runtime root, read-model, package export,
transport, authority, provider, tool, worker, sandbox, filesystem, or final-edge behavior
was changed. Independent Runtime boundary review and a checkpoint commit remain required
before EM4-P1 Gateway product work.

## Run Identity

- `run_id`: `20260805-em4-p0-runtime-collaboration-surface`
- `task_ref`: `/root/em1_runtime_review`
- `executor`: Agent Runtime EM4-P0 owner
- `completed_at`: `2026-08-05T22:49:34+09:00`
- `base_revision`: `42e989d505e06c3e8609a601b0b9736564300c24`
- `boundary_fan_in`:
  `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- `surface_review`:
  `../20260805-em4-shadow-boundary/10-runtime-collaboration-surface-review.md`
- `commit_created`: `no`

## Files Written

Agent Runtime collaboration source:

- `apps/components/core-domain/agent-runtime/application/ports/inbound/derive-runtime-execution-profile.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/evaluate-runtime-mode-transition.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/normalize-runtime-workstream-capability.ts`
- `apps/components/core-domain/agent-runtime/application/derive-runtime-execution-profile.ts`
- `apps/components/core-domain/agent-runtime/application/evaluate-runtime-mode-transition.ts`
- `apps/components/core-domain/agent-runtime/application/normalize-runtime-workstream-capability.ts`
- `apps/components/core-domain/agent-runtime/inbound.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-mode.ts`
- `apps/components/core-domain/agent-runtime/composition/index.ts`

Governance and tests:

- `config/project-structure/module-boundary-map.mjs`
- `apps/components/core-domain/agent-runtime/test/runtime-mode-composition.test.ts`

Evidence:

- `tmp/harness/execution-mode-routing/20260805-em4-p0-runtime-surface/10-implementation-report.md`

The following prohibited surfaces are unchanged from the base revision:

- `apps/components/core-domain/agent-runtime/index.ts`;
- `apps/components/core-domain/agent-runtime/read-model.ts`;
- `apps/components/core-domain/agent-runtime/package.json`;
- all `apps/components/generic-sub-domain/chat-gateway/**` source;
- all `apps/components/core-domain/conversation/**` source.

## Implemented Collaboration Contract

### Type-only inbound ports

The new inbound port files provide these application roles:

- profile derivation:
  - `HarnessExecutionMode`;
  - `RuntimeCapabilityId`;
  - `RuntimeCapabilityRequest`;
  - `RuntimeWorkstreamCapability`;
  - `DeriveRuntimeExecutionProfileInput`;
  - `DerivedRuntimeExecutionProfile`;
  - `DeriveRuntimeExecutionProfile`;
- mode transition:
  - `EvaluateRuntimeModeTransitionInput`;
  - `EvaluatedRuntimeModeTransition`;
  - `EvaluateRuntimeModeTransition`;
- legacy workstream normalization:
  - `NormalizeRuntimeWorkstreamCapabilityInput`;
  - `NormalizedRuntimeWorkstreamCapability`;
  - `NormalizeRuntimeWorkstreamCapability`.

`inbound.ts` uses `export type *` for these three files. It exports no new runtime value.
The derived profile and transition result names are application-port aliases for immutable
Runtime owner snapshots; `RuntimeModeProfile` is not directly exported.

### Internal implementations

The existing `DeriveRuntimeExecutionProfileUseCase` and
`EvaluateRuntimeModeTransitionUseCase` now implement their dedicated inbound ports. Their
owner-policy behavior is unchanged.

The new `NormalizeRuntimeWorkstreamCapabilityUseCase` accepts only `{ value: unknown }`
and always supplies `legacy_capability_field` to the existing Runtime domain normalizer.
The caller cannot choose the source or provide route, prompt, target, mode, posture,
workspace, agent, tool, or authority input.

All three classes remain internal implementation details. None is exported from Runtime
inbound, composition, or the root facade.

### Frozen composition bundle

`runtimeModeUseCases()` takes no arguments and returns one frozen `RuntimeModeUseCases`
bundle containing:

- `deriveRuntimeExecutionProfile`;
- `evaluateRuntimeModeTransition`;
- `normalizeRuntimeWorkstreamCapability`.

The bundle accepts no caller-owned catalog, policy, validator, factory, override,
authority, adapter, provider, tool, worker, or workspace resolver.

`composition/index.ts` adds exactly these public names:

- `RuntimeModeUseCases` as a type;
- `runtimeModeUseCases` as the composition value.

The boundary map adds exactly those two names to
`feature-agent-runtime.governance.compositionSurfacePolicy.allowedExports`. No package,
context-map, root-facade, Gateway-import, or deep-import exception was added.

## Non-Exposure And Inactivity Audit

The composition contract test proves that the composition runtime object contains
`runtimeModeUseCases` but not:

- `DeriveRuntimeExecutionProfileUseCase`;
- `EvaluateRuntimeModeTransitionUseCase`;
- `NormalizeRuntimeWorkstreamCapabilityUseCase`;
- `RuntimeModePolicyCatalog`;
- `RuntimeModeTransitionPolicy`.

Search and diff validation confirms no edit to Runtime root/read-model/package exports,
Gateway, or Conversation. The new surface invokes existing pure Runtime owner policy only;
it registers no adapter and performs no provider, SDK, MCP, shell, network, tool, worker,
filesystem, workspace authority, or final-edge action.

The focused test also passes a freshly derived target envelope directly into transition
evaluation. Policy version, requested mode, capability requests, workspace state,
capability decision, and budget remain correlated owner material rather than a
caller-reconstructed policy snapshot.

## Validation

### Focused Runtime mode contracts

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-composition.test.ts \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 2 files, 53 tests.

The four new composition tests cover frozen/no-override bundle behavior, forbidden runtime
exports, derive/transition use through inbound roles, and fixed-source zero-grant legacy
normalization. The existing 49 EM3 mode-policy tests remain green.

### Agent Runtime package

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run lint
npm --prefix apps/components/core-domain/agent-runtime run test
```

Results:

- typecheck: `PASS`;
- lint: `PASS`;
- full test: `PASS` — 103 files, 1,067 tests.

The full test command was run with loopback permission so the existing Runtime host
invocation tests could execute rather than fail on sandbox `listen EPERM` restrictions.

### Public surface and Gateway boundary

```sh
node governance/public-surfaces/feature-composition-surface-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
```

Results:

- `[feature composition surface] ok`;
- `[package export surface] ok`;
- `[root facade] ok`;
- `Chat gateway port boundary fitness passed`.

### Aggregate governance

```sh
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p0-runtime-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Diff integrity and prohibited-file audit

```sh
git diff --check
git diff --name-only 42e989d505e06c3e8609a601b0b9736564300c24 -- \
  apps/components/core-domain/agent-runtime/index.ts \
  apps/components/core-domain/agent-runtime/read-model.ts \
  apps/components/core-domain/agent-runtime/package.json \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/conversation
```

Result: `PASS` — no whitespace errors and no prohibited-file diff.

## Source Provenance

| File                                                                   | SHA-256                                                            |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `application/ports/inbound/derive-runtime-execution-profile.ts`        | `2f95f2a2c2511f4a664fe9d2b4a4dd3b6a4a2f02f5d60f937b6b6eca696e6968` |
| `application/ports/inbound/evaluate-runtime-mode-transition.ts`        | `88d08b48dfd4c213c56c55ca4cdf52c490ebbed9d3fd3547ea13a18e08a47d1e` |
| `application/ports/inbound/normalize-runtime-workstream-capability.ts` | `d283a235c6384bc152e3b1b4ebcb49889102e1233e1d6bd2042050af0a94a5fa` |
| `application/derive-runtime-execution-profile.ts`                      | `363ff36001bf98deba46b4d73556fad3e6df23fbfbfc8c99e5fcb7449711cdb9` |
| `application/evaluate-runtime-mode-transition.ts`                      | `6b803f3c4d061b9dc8c3102882e3c931c458c53527f9fec8ddd3f52abe93d883` |
| `application/normalize-runtime-workstream-capability.ts`               | `4d303dbf812d320df3d40ce4415a8b3a11e4a0dc05457ad1b49f868f07531adf` |
| `inbound.ts`                                                           | `e487a440e0a31f23ba65796e4137c62a875ec490662d036e3eaa80005fcb70a4` |
| `composition/runtime-mode.ts`                                          | `84177cddf479e9e6abb70bb11c3a6ee7986ea56aa18cc89c5331cd979c593168` |
| `composition/index.ts`                                                 | `03e7e6fb22e8fddcbf01f1b44d014ba6069d0fc1e650b26becf48082a6b4def2` |
| `module-boundary-map.mjs`                                              | `fdbc5da8c41b9947eb73f6d13ca7784eb2d29d09ca3228fc7b361b4de03a5da8` |
| `test/runtime-mode-composition.test.ts`                                | `f5ed70198557c7cefecf64fedc76142035450cda7eaaaae7786cbdefe0b393c8` |

These hashes bind the final source bytes used by the successful validation commands.

## Next Gate

EM4-P0 is ready for a different-agent independent Runtime boundary review. Gateway EM4-P1
must remain stopped until that review returns `PASS-INACTIVE` and this source slice receives
its checkpoint commit.

Return rather than extend this slice if review requires a new subpath, root/read-model
change, public implementation or policy object, caller policy override, authority surface,
Gateway/Conversation edit, or effective behavior activation.
