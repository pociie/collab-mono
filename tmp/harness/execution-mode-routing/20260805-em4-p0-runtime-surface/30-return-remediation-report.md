# EM4-P0 Runtime Collaboration Surface RETURN Remediation Report

## Verdict

`PASS-INACTIVE / RETURN-REMEDIATED` — the B1 raw implementation/policy exposure and B2
formatting findings in `20-independent-review.md` are corrected. Every public mode port is
now a frozen closure-backed plain facade with exactly one own operation, `conduct`. The raw
implementation instances and their TypeScript-private catalog/policy fields remain in
lexical composition scope and cannot be reached or replaced through the returned object
graph.

This is an owner remediation result, not an independent re-review PASS. EM4-P1 Gateway
work remains stopped until a different-agent re-review returns `PASS-INACTIVE` and the
corrected P0 slice receives its checkpoint commit.

## Run Identity

- `run_id`: `20260805-em4-p0-runtime-surface-return-remediation`
- `task_ref`: `/root/em1_runtime_review`
- `executor`: Agent Runtime EM4-P0 owner
- `completed_at`: `2026-08-05T22:58:59+09:00`
- `base_revision`: `42e989d505e06c3e8609a601b0b9736564300c24`
- `original_owner_report`: `10-implementation-report.md`
- `return_review`: `20-independent-review.md`
- `boundary_fan_in`:
  `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- `product_scope_expanded`: `no`
- `public_names_changed`: `no`
- `commit_created`: `no`

The original implementation report remains the historical first-submission record. Its
source hashes for `composition/runtime-mode.ts`, `test/runtime-mode-composition.test.ts`,
`inbound.ts`, and `composition/index.ts` are superseded by this remediation report.

## B1 Resolution: Closure-Backed Frozen Facades

`runtimeModeUseCases()` still creates the same three internal use-case implementations and
still takes zero arguments. It no longer places those instances in the public bundle.
Instead, each implementation is retained in lexical scope and exposed through a separate
plain object:

```ts
Object.freeze({
  conduct: input => internalUseCase.conduct(input),
});
```

The outer `RuntimeModeUseCases` bundle is also frozen. The resulting public object graph
has these runtime properties:

- outer bundle own keys:
  - `deriveRuntimeExecutionProfile`;
  - `evaluateRuntimeModeTransition`;
  - `normalizeRuntimeWorkstreamCapability`;
- every nested port own keys: exactly `conduct`;
- every nested port prototype: `Object.prototype`;
- every nested port constructor: `Object`, never an implementation constructor;
- `catalog` and `policy`: absent and inaccessible;
- replacement of outer ports, nested `conduct`, `catalog`, or `policy` with `Reflect.set`:
  `false`.

The facades are not instances of:

- `DeriveRuntimeExecutionProfileUseCase`;
- `EvaluateRuntimeModeTransitionUseCase`;
- `NormalizeRuntimeWorkstreamCapabilityUseCase`.

Freezing a raw class instance was deliberately not used because that would still expose
its implementation prototype/constructor and reflectable catalog/policy own fields. The
closure delegates preserve existing Runtime policy behavior while removing the reflective
object path.

No new composition or inbound name was introduced. The public composition entry still
contains exactly the approved `RuntimeModeUseCases` type and `runtimeModeUseCases` value,
and the boundary-map allowlist remains the same exact two-name delta.

## B2 Resolution: Repository Formatting

The two public boundary files returned by review were formatted to the repository's
current Prettier output:

- `apps/components/core-domain/agent-runtime/inbound.ts`;
- `apps/components/core-domain/agent-runtime/composition/index.ts`.

The complete review-listed P0 source/test/config/evidence set now passes Prettier. The
format-only changes do not alter inbound value exports, composition names, root facade,
package exports, or governance semantics.

## Strengthened Contract Test

`test/runtime-mode-composition.test.ts` now verifies:

1. the zero-argument outer bundle is frozen;
2. all three nested port facades are frozen;
3. every facade has exactly the own key `conduct`;
4. every facade has `Object.prototype` and the plain `Object` constructor;
5. `catalog` and `policy` cannot be read or added;
6. `conduct` cannot be replaced;
7. no facade is an instance of any internal implementation class;
8. the composition module still does not export implementation classes or policy classes;
9. derive, correlated transition, and fixed-source normalization behavior remain unchanged.

The focused suite remains four P0 tests plus the 49 EM3 mode-contract tests. Assertions
were strengthened inside the existing bundle test, so the count remains 53.

## Preserved Scope And Non-Exposure

The remediation does not change:

- the three inbound port files or their public type-only role names;
- the two public composition names;
- the two-name boundary-map allowlist delta;
- profile, transition, capability, workspace, budget, normalization, zero-grant,
  hard-safety, or final-edge policy behavior;
- Runtime root, read-model, package manifest, or export map;
- Gateway or Conversation source;
- provider, SDK, MCP, shell, network, tool, worker, sandbox, filesystem, workspace
  authority, or final-edge adapters;
- effective routing or any public transport/observation contract.

The closure facades accept no override bag and export no catalog, policy, validator,
domain normalizer, implementation constructor, authority source, or adapter.

## Validation

### Focused Runtime mode contracts

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-composition.test.ts \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 2 files, 53 tests.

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

The full test was run with loopback permission for the existing Runtime host-invocation
tests.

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
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p0-remediation-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Format and diff integrity

The exact source/test/config/evidence list from `20-independent-review.md`, plus that review
itself, was checked:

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
  tmp/harness/execution-mode-routing/20260805-em4-p0-runtime-surface/10-implementation-report.md \
  tmp/harness/execution-mode-routing/20260805-em4-p0-runtime-surface/20-independent-review.md
git diff --check
```

Results: `PASS` for Prettier and diff integrity.

## Remediated Source Provenance

| File                                    | SHA-256                                                            |
| --------------------------------------- | ------------------------------------------------------------------ |
| `composition/runtime-mode.ts`           | `bb04e45c2ef7f0204c1c82fe6eb25275e391ff8cf856d05992a497596c063dfc` |
| `test/runtime-mode-composition.test.ts` | `f76616c32136f13c4bb7752d629eab5a0299d327d17d3e2e80e83e98714faaee` |
| `inbound.ts`                            | `2bbd7eb1f6a0ee59dad2c258cb964c8c99c8786e7f5501061869119c5bb35518` |
| `composition/index.ts`                  | `ebd509cbb83638c22e3990d474e288e0c218f362b72281dded3777b5e6dbd3a5` |

These hashes bind the remediated source bytes used by the successful validation commands.

## Re-Review Entry

EM4-P0 is ready for independent re-review against B1 and B2. The re-review should confirm
the closure-backed object graph through runtime reflection, repeat the validation matrix,
and retain the existing-facade nuance precisely.

EM4-P1 remains blocked until the independent result is `PASS-INACTIVE` and the corrected
P0 source receives its checkpoint commit.
