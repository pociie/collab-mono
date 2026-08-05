# EM4-P0 Agent Runtime Collaboration Surface Independent Re-Review

## Verdict

`PASS-INACTIVE` — the B1 implementation/policy reflection leak and B2 formatting finding
from `20-independent-review.md` are corrected. The three internal use-case instances now
remain in lexical composition scope, while the public bundle contains only nested frozen
plain port facades with a single `conduct` operation. No standard runtime object path from
the returned bundle reaches an implementation constructor, catalog, or transition policy.
The complete P0 source and evidence set is Prettier-clean.

This verdict approves the EM4-P0 Runtime collaboration checkpoint only. It does not
activate a mode, authorize EM4-P1 behavior before the checkpoint commit, add public
transport or observation, enable positive workspace authority, relax gate posture, invoke
a provider/tool/worker, or remove legacy routing.

## Review Identity And Scope

- `run_id`: `20260805-em4-p0-runtime-surface-independent-re-review`
- `reviewer`: `/root/em3_independent_review`
- `reviewed_base_revision`: `42e989d505e06c3e8609a601b0b9736564300c24`
- `original_owner_report`: `10-implementation-report.md`
- `return_review`: `20-independent-review.md`
- `remediation_report`: `30-return-remediation-report.md`
- `boundary_fan_in`:
  `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- `product_source_modified_by_reviewer`: `no`
- `commit_created`: `no`

The re-review covered all P0 source, tests, the exact boundary-map delta, the historical
RETURN, and the remediation report. Gateway, Conversation, Runtime root, read model, and
package surfaces were audited for prohibited changes.

## RETURN Resolution

### B1. Closure-backed frozen port facades

Status: `RESOLVED`.

`runtimeModeUseCases()` still takes zero arguments and creates the three Runtime-owned
implementation instances internally. It no longer returns those instances. Instead:

- each implementation is captured only by a lexical closure;
- each public port is a plain object with `Object.prototype`;
- each port has exactly one own key, `conduct`;
- each port object is frozen;
- the outer three-port bundle is frozen;
- the exposed constructor is `Object`, not an implementation constructor;
- neither `catalog` nor `policy` exists on an exposed port; and
- reflective replacement of a port, `conduct`, `catalog`, or `policy` fails.

The strengthened focused test verifies all of these runtime properties and confirms none
of the three public facades is an instance of its internal implementation class. The
closure functions delegate to the internal owner implementations without accepting a
catalog, policy, validator, factory, authority, adapter, provider, tool, worker, workspace
resolver, or override bag.

This satisfies the non-exposure contract more completely than freezing a raw class
instance: the implementation prototype/constructor and TypeScript-private policy fields
do not cross the returned object graph.

### B2. Formatting

Status: `RESOLVED`.

`inbound.ts` and `composition/index.ts` now match repository Prettier output. The formatting
changes preserve the same type-only inbound declarations and composition exports.

## P0 Contract Re-Audit

### Inbound and composition names

- Exactly three new inbound port files expose application roles through types only.
- `inbound.ts` adds exactly three `export type *` statements and no runtime value.
- The profile port exposes the approved closed vocabulary plus request/result/use-case
  roles; it does not directly export `RuntimeModeProfile`.
- The transition port keeps request material runtime-validated at the Runtime owner
  boundary.
- The normalizer port accepts only `{ value: unknown }`; its internal implementation fixes
  the source to `legacy_capability_field`.
- `composition/index.ts` adds exactly `RuntimeModeUseCases` as a type and
  `runtimeModeUseCases` as a value.
- The feature composition allowlist adds exactly those two names and changes no other
  policy field.

### Non-exposure and inactivity

- No implementation class, mode catalog, transition policy, validator, domain normalizer,
  cloning helper, authority source, provider, SDK, tool, worker, sandbox, filesystem,
  network, secret, workspace resolver, or final-edge adapter is exported.
- Bundle construction creates only pure owner-policy use cases and performs no provider,
  tool, worker, network, filesystem, workspace-authority, or execution action.
- Derive, transition, and normalization results remain frozen and carry the accepted
  zero-grant/hard-safety/final-edge material.
- The correlated transition test passes the exact Runtime-derived target mode, policy
  version, capability requests, workspace state, capability decision, and budget.
- No Runtime `index.ts`, `read-model.ts`, `package.json`, package export map, Chat Gateway,
  or Conversation source changed.

### Root-facade nuance

Runtime `index.ts` remains byte-for-byte unchanged. Its pre-existing
`export type * from './inbound.js'` and namespaced composition export make the new types and
two composition members technically reachable through the existing root namespace. That
is the accepted existing-facade nuance; it is not described as a member-for-member
unchanged root namespace. Consumers must use the explicit `/inbound` and `/composition`
subpaths.

## Independent Validation

### Focused Runtime contracts

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-mode-composition.test.ts \
  test/runtime-mode-contract.test.ts
```

Result: `PASS` — 2 files, 53 tests.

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

### Aggregate governance

```sh
PYTHONPYCACHEPREFIX=/tmp/orca-em4-p0-final-rereview-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS` — `[governance fitness] ok`.

### Format and diff integrity

The full P0 source/test/config set and reports 10, 20, and 30 were checked with Prettier,
followed by `git diff --check`.

Results:

- Prettier: `PASS`;
- diff integrity: `PASS`.

## Reviewed Remediation Provenance

| File                                    | SHA-256                                                            |
| --------------------------------------- | ------------------------------------------------------------------ |
| `composition/runtime-mode.ts`           | `bb04e45c2ef7f0204c1c82fe6eb25275e391ff8cf856d05992a497596c063dfc` |
| `test/runtime-mode-composition.test.ts` | `f76616c32136f13c4bb7752d629eab5a0299d327d17d3e2e80e83e98714faaee` |
| `inbound.ts`                            | `2bbd7eb1f6a0ee59dad2c258cb964c8c99c8786e7f5501061869119c5bb35518` |
| `composition/index.ts`                  | `ebd509cbb83638c22e3990d474e288e0c218f362b72281dded3777b5e6dbd3a5` |

These hashes match `30-return-remediation-report.md`.

## Next Boundary

EM4-P0 may receive its isolated checkpoint commit. EM4-P1 Gateway shadow work may start
only after that commit and must follow the fan-in's existing Gateway boundary: composition
is the sole consumer of the Runtime composition value, Gateway application code receives
injected `/inbound` roles, legacy execution stays effective, and every shadow result stays
private, value-safe, zero-grant, and side-effect free.
