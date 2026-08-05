# EM4 Runtime Collaboration Surface Review

## Verdict

`PASS-INACTIVE` — EM4 Gateway shadow integration can consume the Agent Runtime-owned
`RuntimeModeProfile` derivation and transition policy through the existing
`@collab/feature-agent-runtime/inbound` and
`@collab/feature-agent-runtime/composition` subpaths. No new package subpath, package
export-map entry, root-facade edit, read-model export, Runtime implementation-class export,
Gateway policy catalog, or authority source is required.

This verdict approves only the minimum collaboration-surface shape described below. It
does not activate effective routing, change Socket/CLI/RSC input or output, publish mode
observations, enable positive workspace authority, relax `development_open`, invoke a
provider/tool/worker, or remove legacy routing. Those remain governed by D1-D5 and the EM4
shadow stop conditions.

## Review Identity And Scope

- `run_id`: `20260805-em4-shadow-boundary-runtime-collaboration-surface-review`
- `task_ref`: `/root/em1_runtime_review`
- `reviewer_role`: Agent Runtime collaboration-surface reviewer
- `reviewed_revision`: `50dc7ccef2ef296e88c647df914e921ac6887028`
- `reviewed_at`: `2026-08-05T22:37:09+09:00`
- `active_plan`:
  `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`
- `frozen_owner_contract`:
  `tmp/harness/execution-mode-routing/20260805-em1-owner-contract/80-owner-contract-fan-in.md`
- `em2_acceptance`:
  `tmp/harness/execution-mode-routing/20260805-em2-conversation-purpose/50-independent-acceptance-review.md`
- `em3_acceptance`:
  `tmp/harness/execution-mode-routing/20260805-em3-runtime-mode-contract/30-independent-re-review.md`
- `product_source_modified`: `no`
- `governance_modified`: `no`
- `commit_created`: `no`

The review read the Agent Runtime inbound, composition, root facade, manifest, EM3
application/domain contracts, the feature composition governance, the Gateway feature
import rules and existing Runtime providers, and the active EM4/owner-contract evidence.
Concurrent source changes were not edited, formatted, staged, reverted, or included.

## Current Boundary Facts

1. `@collab/feature-agent-runtime/inbound` already exists and is the approved type-only
   use-case collaboration surface. It currently exposes no EM3 mode use case.
2. `@collab/feature-agent-runtime/composition` already exists. Gateway imports this subpath
   only from `chat-gateway/composition/**`, which matches
   `chat-gateway-port-boundary-fitness.mjs`.
3. `feature-agent-runtime` already has an exact `compositionSurfacePolicy.allowedExports`
   list. A new bundle must be added to that list or governance will reject it.
4. `package.json` already exports `./inbound` and `./composition`. A new subpath is neither
   necessary nor allowed for this slice.
5. The Agent Runtime root already has `export type * from './inbound.js'` and
   `export * as agentRuntimeComposition from './composition/index.js'`. Consequently new
   inbound types and composition members are transitively reachable through those existing
   root namespace statements even when `index.ts` is byte-for-byte unchanged. This is an
   existing facade characteristic, not authorization to edit or broaden the root facade.
6. Gateway governance permits `@collab/feature-agent-runtime/inbound` only at the existing
   explicit boundary port
   `application/ports/inbound/chat-runtime-use-case-ports.ts`. Creating a second Gateway
   feature-boundary port would require another governance exception and is not minimal.
7. Gateway feature composition imports are required to stay under
   `chat-gateway/composition/**`. Application/domain code must receive injected ports and
   must not import the Runtime composition bundle.

## Selected Minimum Runtime Surface

### 1. Inbound port contracts: type-only

Use dedicated application port files so the public surface never points at the files that
contain implementation classes.

| File                                                                                 | Public type-only symbols                                                                                                                                                                                          | Purpose                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `agent-runtime/application/ports/inbound/derive-runtime-execution-profile.ts`        | `HarnessExecutionMode`, `RuntimeCapabilityId`, `RuntimeCapabilityRequest`, `RuntimeWorkstreamCapability`, `DeriveRuntimeExecutionProfileInput`, `DerivedRuntimeExecutionProfile`, `DeriveRuntimeExecutionProfile` | Closed owner vocabulary plus the derive request/result/use-case roles. `DerivedRuntimeExecutionProfile` is an application-port alias for the immutable `EffectiveHarnessExecutionEnvelope`; `RuntimeModeProfile` itself is not directly exported. |
| `agent-runtime/application/ports/inbound/evaluate-runtime-mode-transition.ts`        | `EvaluateRuntimeModeTransitionInput`, `EvaluatedRuntimeModeTransition`, `EvaluateRuntimeModeTransition`                                                                                                           | Transition request/result/use-case roles. The request remains runtime-validated unknown material at the owner boundary.                                                                                                                           |
| `agent-runtime/application/ports/inbound/normalize-runtime-workstream-capability.ts` | `NormalizeRuntimeWorkstreamCapabilityInput`, `NormalizedRuntimeWorkstreamCapability`, `NormalizeRuntimeWorkstreamCapability`                                                                                      | Zero-grant compatibility normalization without exposing the domain normalizer. Input contains only `value: unknown`; the implementation fixes the source to `legacy_capability_field`.                                                            |

The two existing implementation files should import their interfaces and request/result
aliases from these ports:

- `agent-runtime/application/derive-runtime-execution-profile.ts` keeps
  `DeriveRuntimeExecutionProfileUseCase` internal;
- `agent-runtime/application/evaluate-runtime-mode-transition.ts` keeps
  `EvaluateRuntimeModeTransitionUseCase` internal.

Add an internal implementation file
`agent-runtime/application/normalize-runtime-workstream-capability.ts` containing
`NormalizeRuntimeWorkstreamCapabilityUseCase`. It delegates to the existing Runtime-owned
normalizer and supplies the fixed `legacy_capability_field` source. It must not accept a
route, target, prompt, topology, mode, posture, path, agent, tool, or authority input.

`agent-runtime/inbound.ts` should add only:

```ts
export type * from './application/ports/inbound/derive-runtime-execution-profile.js';
export type * from './application/ports/inbound/evaluate-runtime-mode-transition.js';
export type * from './application/ports/inbound/normalize-runtime-workstream-capability.js';
```

There must be no value export from `inbound.ts`. In particular, the three implementation
classes, policy catalog, transition policy, validators, cloning helpers, constants, and
domain normalizer remain private.

### 2. Composition bundle: two public names

Add `agent-runtime/composition/runtime-mode.ts` with this public shape:

```ts
export interface RuntimeModeUseCases {
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly evaluateRuntimeModeTransition: EvaluateRuntimeModeTransition;
  readonly normalizeRuntimeWorkstreamCapability: NormalizeRuntimeWorkstreamCapability;
}

export function runtimeModeUseCases(): RuntimeModeUseCases;
```

The factory constructs the three internal use-case implementations and returns one frozen
bundle. It takes no caller-supplied catalog, policy, validator, authority, adapter, clock,
provider, tool, workspace resolver, or override bag. Gateway tests replace the injected
Gateway ports; they do not inject or replace Runtime owner policy.

`agent-runtime/composition/index.ts` should export only:

```ts
export { runtimeModeUseCases } from './runtime-mode.js';
export type { RuntimeModeUseCases } from './runtime-mode.js';
```

This bundle shape follows the existing `*UseCases`/`*UseCases()` convention and avoids the
governance-forbidden `create*UseCase` and factory-bag public patterns.

### 3. Boundary-map delta

In `config/project-structure/module-boundary-map.mjs`, add exactly these two names to
`feature-agent-runtime.governance.compositionSurfacePolicy.allowedExports`:

```text
RuntimeModeUseCases
runtimeModeUseCases
```

No other boundary-map field needs to change. In particular:

- do not add a package export;
- do not relax either Conversation/Runtime context-map prohibition;
- do not allow deep domain/application imports;
- do not add a Gateway composition-import exception;
- do not permit a root import as the implementation path.

The exact allowlist already rejects every unlisted class or policy symbol, so no duplicate
governance exception is needed.

## Selected Gateway Binding

### Existing feature boundary port

Extend the existing
`chat-gateway/application/ports/inbound/chat-runtime-use-case-ports.ts`; do not introduce
the plan candidate `application/ports/outbound/runtime/runtime-mode-policy-catalog.ts`.
That candidate would create a second feature boundary, require a governance allowlist edit,
and invite a Gateway-owned policy abstraction that duplicates Runtime semantics.

Add type imports/re-exports for the three Runtime inbound ports and their application-role
request/result types. Add these Gateway injection tokens:

```ts
export const DERIVE_RUNTIME_EXECUTION_PROFILE = Symbol('DERIVE_RUNTIME_EXECUTION_PROFILE');
export const EVALUATE_RUNTIME_MODE_TRANSITION = Symbol('EVALUATE_RUNTIME_MODE_TRANSITION');
export const NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY = Symbol(
  'NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY',
);
```

Application use cases import these local port contracts/tokens, never
`@collab/feature-agent-runtime/composition` and never Runtime implementation files.

### Composition wiring

Add the private token `RUNTIME_MODE_COMPOSITION` to
`chat-gateway/composition/chat-gateway.tokens.ts` and add
`chat-gateway/composition/runtime-mode.providers.ts`.

The provider set should:

1. call `runtimeModeUseCases()` once and bind the returned `RuntimeModeUseCases` bundle to
   `RUNTIME_MODE_COMPOSITION`;
2. bind `DERIVE_RUNTIME_EXECUTION_PROFILE` to
   `bundle.deriveRuntimeExecutionProfile`;
3. bind `EVALUATE_RUNTIME_MODE_TRANSITION` to
   `bundle.evaluateRuntimeModeTransition`;
4. bind `NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY` to
   `bundle.normalizeRuntimeWorkstreamCapability`.

Only `runtime-mode.providers.ts` imports values/types from
`@collab/feature-agent-runtime/composition`. Add its provider list to
`chat-gateway/composition/runtime.providers.ts`. No Runtime composition object crosses into
Gateway application or domain code.

This placement requires no change to
`governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs`: the feature
inbound types use the already-approved `chat-runtime-use-case-ports.ts`, and the composition
import remains under the already-approved Gateway composition directory.

## Owner-Correct Shadow Invocation

The Gateway shadow path may select a requested mode from trusted precedence and translate
Conversation purpose/evidence, but it must invoke Runtime rather than reproduce profile
policy.

```text
Conversation purpose + trusted private binding/configuration
  -> Gateway requested-mode and evidence mapping
  -> Runtime normalize use case for explicit legacy capability fields only
  -> Runtime derive use case
  -> immutable zero-grant target envelope
  -> Runtime transition use case using the target envelope's own correlated material
  -> private Gateway shadow comparison with unchanged legacy effective execution
```

For transition evaluation, Gateway must pass the derived target material without
reconstructing it:

- `requestedMode` from `target.execution.mode`;
- `policyVersion` from `target.execution.policyVersion`;
- `capabilityRequests` from `target.execution.capabilityRequests`;
- `workspace` from `target.workspace`;
- `capabilityDecision` from `target.capabilityDecision`;
- `budget` from `target.execution.budget`.

Gateway supplies only its session state, transition reason/check evidence, prior bound
mode, and value-free evidence references. Copying bucket contents into a Gateway policy
table, changing an action/stop condition, widening a budget, or converting a degraded
decision to allow must fail the Runtime transition boundary.

The EM4 shadow mapper may own a purpose-to-requested-mode mapping because selection is a
Gateway responsibility. It may not own a mode-to-model, mode-to-reasoning,
mode-to-workflow, mode-to-budget, mode-to-capability-decision, or mode-to-workspace policy
table. Legacy `design`/`front`/`back` material can only pass through the Runtime normalizer
as explicit legacy capability-field evidence; prompt text, route kind, target, and work-area
fallbacks cannot be normalization inputs.

## Explicit Non-Exposure Contract

The following symbols must not be exported from `inbound`, `composition`, the Runtime root,
or a Gateway wrapper:

- `DeriveRuntimeExecutionProfileUseCase`;
- `EvaluateRuntimeModeTransitionUseCase`;
- `NormalizeRuntimeWorkstreamCapabilityUseCase`;
- `RuntimeModePolicyCatalog` and its mode templates;
- `RuntimeModeTransitionPolicy`;
- `RuntimeModeContractError` and parser/validation helpers;
- `validateRuntimeCapabilityDecision` and `capabilityDecisionFor`;
- `cloneEnvelope`;
- `normalizeRuntimeWorkstreamCapability` as a direct domain function;
- `RuntimeModeProfile` as a directly exported domain aggregate name;
- positive workspace-authority issuers, sources, handles, grants, refreshers, or resolvers;
- provider, SDK, tool, worker, sandbox, filesystem, network, secret, or final-edge adapters.

The application-port result aliases expose only immutable zero-grant decision material
needed by the private shadow consumer. They are not public transport DTOs and must not be
re-exported from Gateway events, Socket/CLI contracts, RSC props, or React. In EM4, Gateway
may supply only `not_requested`, `unavailable`, or `present_untrusted` workspace material.
`read_authorized`/`write_authorized` input remains blocked until D3 and is never inferred
from a path, mode, posture, alias, or prior result.

## Root-Facade Nuance

No change to `agent-runtime/index.ts` is allowed. Because that existing file already
wildcards inbound types and namespaces the complete composition entry, the new type-only
port names and the two approved composition names will be technically reachable through
the existing root namespace. EM2 acceptance already treats additive inbound type
reachability under the unchanged wildcard as a public-surface nuance rather than a new
transport or root value export.

EM4 implementation must nevertheless import only the explicit `/inbound` and
`/composition` subpaths. If “no root facade expansion” is later interpreted as “no new
transitively reachable namespace member,” stop and return: satisfying that stronger rule
would require a separate root-facade redesign and compatibility review outside EM4.

## Shadow Safety And Stop Conditions

- Shadow output is private, value-free evidence only; it does not enter current public
  events or the D5 workflow observation contract.
- Legacy routing remains the sole effective execution input throughout EM4.
- A shadow mismatch records category, owner, policy version, refs, and rollback category;
  it never blocks or rewrites the effective route before D1.
- Prompt text cannot directly elevate a mode. Public explicit mode input remains D4.
- The Runtime envelope is zero-grant and cannot serve as provider/tool/worker/workspace
  authority.
- Workspace lookup becomes capability-conditional in shadow only; no synthetic root or
  authority is created.
- Cancellation, expiry, close-once route-session behavior, and the current final-edge
  enforcement remain unchanged.
- Stop and return if the implementation needs a new subpath, root edit, read-model export,
  policy injection option, deep import, positive authority, public event field, or effective
  behavior change.

## Current Validation Evidence

The following read-only checks pass on the reviewed tree:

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

These are baseline boundary checks, not proof that EM4 product behavior has been
implemented. The implementation slice must add focused Runtime public-surface tests,
Gateway provider/ownership tests, private shadow parity tests, package typecheck/test/build,
and full governance fitness before it can claim EM4 PASS.

## Implementation Acceptance Checklist

EM4 Runtime collaboration wiring is acceptable only when all of the following are true:

1. Agent Runtime inbound exports types only and composition exports exactly the two bundle
   names.
2. The boundary-map composition allowlist gains exactly those two names.
3. Gateway composition is the only consumer of the Runtime composition value.
4. Gateway application code consumes injected Runtime inbound ports through the existing
   `chat-runtime-use-case-ports.ts` boundary.
5. The derived Runtime envelope, not a Gateway table, supplies profile, capability,
   workspace decision, and budget semantics.
6. The transition receives the unchanged correlated target-envelope material.
7. Legacy alias normalization is invoked only through the zero-grant Runtime use case.
8. No authority, implementation class, policy object, transport DTO, public observation,
   provider/tool/worker activation, or effective route change is introduced.

Under these conditions, the minimum collaboration surface is structurally consistent with
the active plan, the EM1 ownership contract, the accepted EM2/EM3 slices, and current
governance.
