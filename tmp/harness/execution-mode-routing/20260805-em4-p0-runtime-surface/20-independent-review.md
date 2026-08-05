# EM4-P0 Agent Runtime Collaboration Surface Independent Review

## Verdict

`RETURN` — the selected inbound and composition names, allowlist delta, root-facade
nuance, and inactive zero-grant behavior match the EM4 boundary fan-in. However, the
composition bundle exposes raw implementation-class instances. The outer bundle is
frozen, but the nested instances reveal mutable policy/catalog fields and their
implementation constructors at runtime. This violates the explicit implementation/policy
non-exposure and no-caller-override contract. Two touched public boundary files also fail
the repository's Prettier check.

EM4-P1 Gateway work must remain stopped. This verdict does not authorize a new subpath,
root/read-model/package change, Gateway or Conversation change, authority surface,
provider/tool/worker activation, or effective execution change.

## Review Identity And Scope

- `run_id`: `20260805-em4-p0-runtime-surface-independent-review`
- `reviewer`: `/root/em3_independent_review`
- `reviewed_base_revision`: `42e989d505e06c3e8609a601b0b9736564300c24`
- `reviewed_owner_report`: `10-implementation-report.md`
- `boundary_fan_in`:
  `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- `surface_review`:
  `../20260805-em4-shadow-boundary/10-runtime-collaboration-surface-review.md`
- `product_source_modified_by_reviewer`: `no`
- `commit_created`: `no`

The review covered the three new inbound port files, the two refactored and one new
internal application implementation, the new Runtime mode composition file, existing
`inbound.ts` and `composition/index.ts`, the two-name boundary-map delta, focused tests,
and the P0 implementation report. Gateway and Conversation source were read only for
prohibited-diff confirmation.

## Blocking Findings

### B1. The frozen bundle leaks raw implementation and policy objects

Severity: `HIGH` / blocking.

`composition/runtime-mode.ts:14-19` freezes only the outer object and places new
`DeriveRuntimeExecutionProfileUseCase`, `EvaluateRuntimeModeTransitionUseCase`, and
`NormalizeRuntimeWorkstreamCapabilityUseCase` instances directly in its public
properties.

The derive and transition implementations use TypeScript `private` constructor
parameters:

- `application/derive-runtime-execution-profile.ts:8-11` stores `catalog`;
- `application/evaluate-runtime-mode-transition.ts:8-11` stores `policy`.

These are not ECMAScript `#private` fields. At runtime they are ordinary own properties on
the exposed instances. The nested objects are not frozen, so a composition consumer can
inspect or replace `catalog`/`policy` through reflection even though the TypeScript port
interface hides them. Each exposed instance also makes its implementation class reachable
through its runtime prototype/constructor. Freezing the outer bundle prevents replacing a
bundle property, but does not prevent mutation or discovery inside that property.

The focused test at `test/runtime-mode-composition.test.ts:14-34` verifies only the outer
freeze and the absence of named module exports. It does not inspect or freeze the nested
port values. Therefore its claim that implementations and policy remain private is
incomplete.

This conflicts with the accepted P0 contract:

- implementation classes, `RuntimeModePolicyCatalog`, and
  `RuntimeModeTransitionPolicy` must not be exposed;
- the public composition surface must not permit caller-owned policy override;
- the frozen bundle must be a stable owner boundary, not a mutable object graph whose
  hidden fields can redirect policy execution.

Required correction:

1. Keep implementation instances in lexical composition scope and expose frozen plain
   port facades containing only `conduct` closures.
2. Deep-freeze every exposed port facade as well as the outer `RuntimeModeUseCases`
   bundle.
3. Do not solve this only with `Object.freeze(new UseCase())`: that still exposes the
   implementation constructor and the catalog/policy object through reflection.
4. Add tests asserting each public port value is frozen, has exactly the `conduct` public
   operation, has no `catalog`/`policy` own property, and cannot be reflectively mutated.
5. Retain the zero-argument factory and exact existing two-name composition export; no
   new public symbol or override parameter is needed.

A suitable boundary shape is a frozen plain object whose `conduct` closure delegates to
an implementation instance captured privately by the composition function. That keeps
the existing inbound port types and behavior while preventing the raw class instance from
crossing the public composition boundary.

### B2. Touched public boundary files fail formatting validation

Severity: `LOW` / blocking for a checkpoint-ready slice.

The scoped Prettier check reports style issues in:

- `apps/components/core-domain/agent-runtime/inbound.ts`;
- `apps/components/core-domain/agent-runtime/composition/index.ts`.

Typecheck, ESLint, and governance remain green, but the P0 slice is not formatter-clean.
Format the two touched files and rerun the complete scoped check before checkpointing.

## Confirmed Contract Properties

The following P0 properties are correct and should be preserved in the correction:

- Exactly three dedicated inbound port files were added, and `inbound.ts` exposes them
  only with `export type *`.
- The public inbound role names and aliases match the accepted 10 review. No use-case
  implementation, catalog, transition policy, validator, domain normalizer, authority,
  adapter, provider, or tool is directly exported from inbound.
- `NormalizeRuntimeWorkstreamCapabilityInput` contains only `value: unknown`; the internal
  implementation fixes the source to `legacy_capability_field`.
- `composition/index.ts` adds exactly two names: the `RuntimeModeUseCases` type and the
  `runtimeModeUseCases` value.
- The feature composition allowlist adds exactly the same two names and changes no other
  boundary-map field.
- The factory takes zero arguments and accepts no catalog, policy, validator, authority,
  provider, tool, worker, workspace resolver, or override bag.
- Profile derivation, transition evaluation, and normalization outputs remain deeply
  frozen and carry the expected zero-grant/hard-safety/final-edge material.
- The focused correlation path passes the Runtime-derived mode, policy version,
  capability requests, workspace state, capability decision, and budget into transition
  evaluation without reconstructing policy.
- No provider, SDK, MCP, shell, network, tool, worker, filesystem, workspace authority, or
  final-edge side effect is registered or invoked by P0.
- Runtime `index.ts`, `read-model.ts`, and `package.json` are unchanged. No new package
  subpath was added.
- No Chat Gateway or Conversation source changed.

### Root-facade nuance

The root-facade statement must remain precise: `agent-runtime/index.ts` is byte-for-byte
unchanged, but it already contains `export type * from './inbound.js'` and
`export * as agentRuntimeComposition from './composition/index.js'`. Consequently the new
inbound types and two composition names are technically reachable through the existing
root wildcard/namespace. This is the approved existing-facade nuance, not proof that the
root namespace stayed member-for-member unchanged. Product consumers must still use the
explicit `/inbound` and `/composition` subpaths.

## Independent Validation

### Focused Runtime contracts

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-composition.test.ts \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 2 files, 53 tests.

The current four P0 tests do not cover B1's nested object/reflection boundary.

### Package typecheck and lint

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run lint
```

Result: `PASS` for both commands.

### Public surface and Gateway boundary fitness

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

These checks confirm the named module surfaces and approved import locations. They do not
detect runtime object-graph leakage inside an allowed composition value.

### Aggregate governance

```sh
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p0-rereview-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Format and diff integrity

```sh
npx prettier --check \
  apps/components/core-domain/agent-runtime/application/ports/inbound/derive-runtime-execution-profile.ts \
  apps/components/core-domain/agent-runtime/application/ports/inbound/evaluate-runtime-mode-transition.ts \
  apps/components/core-domain/agent-runtime/application/ports/inbound/normalize-runtime-workstream-capability.ts \
  apps/components/core-domain/agent-runtime/application/derive-runtime-execution-profile.ts \
  apps/components/core-domain/agent-runtime/application/evaluate-runtime-mode-transition.ts \
  apps/components/core-domain/agent-runtime/application/normalize-runtime-workstream-capability.ts \
  apps/components/core-domain/agent-runtime/inbound.ts \
  apps/components/core-domain/agent-runtime/composition/runtime-mode.ts \
  apps/components/core-domain/agent-runtime/composition/index.ts \
  apps/components/core-domain/agent-runtime/test/runtime-mode-composition.test.ts \
  config/project-structure/module-boundary-map.mjs \
  tmp/harness/execution-mode-routing/20260805-em4-p0-runtime-surface/10-implementation-report.md
git diff --check
```

Result:

- Prettier: `RETURN` — two files reported above;
- `git diff --check`: `PASS`.

## Evidence Audit Nuance

The owner report's prohibited-file command uses `git diff --name-only` from the base
revision. That command does not list untracked new files. This independent review also
checked `git status --short` and the complete untracked P0 paths. They are the expected
three ports, normalizer implementation, composition file, focused test, and evidence
directory; no untracked Gateway, Conversation, root, read-model, package, provider, tool,
authority, or adapter file is present.

## Re-Review Entry Criteria

Return P0 for independent re-review after B1 and B2 are corrected without changing the
approved names or expanding scope. Re-review must repeat focused tests, package typecheck
and lint, all four targeted governance checks, isolated-cache aggregate governance,
Prettier, and `git diff --check`.

EM4-P1 must remain stopped until the corrected P0 surface receives independent
`PASS-INACTIVE` and a checkpoint commit.
