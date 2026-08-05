# EM4-P2-A Dormant Binding Kernel Independent Acceptance Checklist

## Status

`PREFLIGHT-ONLY` — this is the independent checklist for reviewing a future P2-A
implementation against base `ad8ced6`. It is not implementation acceptance and does not
authorize P2-B integration.

P2-A may add a private immutable seed, a bounded in-memory binding registry, its closed
state machine, deterministic clock/expiry behavior, focused tests, and one unused
composition singleton. It must remain dormant: no candidate attachment, continuation
lookup, cancellation lease, terminal notification, approval/coordination hook, or
effective/public behavior may consume the kernel.

## Controlling Contract

- `../20260805-em4-p2-binding-lifetime/20-lifetime-owner-decision.md`
- `../20260805-em4-p2-binding-lifetime/30-independent-owner-decision-review.md`
- current P1 `PromptRunShadowModeReadiness`, observer contract, and shadow composition
- EM4 binding-and-lifetime addendum in the active implementation plan

The acceptance reviewer must compare the submitted diff to `ad8ced6`, not merely run the
new tests. Concurrent files outside the P2-A slice are not evidence for this checkpoint.

## Allowed File Boundary

The expected bounded slice is:

- new private binding contract under
  `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`;
- optionally a separate private terminal-delivery type file, but no consumer or provider
  injection for that port in P2-A;
- new in-memory registry adapter and focused adapter test;
- the existing P1 shadow readiness and focused test, only to return a sanitized seed from
  the already completed derivation;
- the private observer collaborator type, only to permit `seed | undefined` as its return;
- the shadow composition token/provider and provider test, only to bind one singleton;
- an implementation report under this evidence directory.

Opening, submission, continuation, cancellation, approval, coordination, run registry,
run-transition recording, Socket, CLI, RSC, React, Agent Runtime, Conversation, package
configuration, package barrels, root entrypoints, and governance allowlists are outside
P2-A. Any required edit there is `RETURN-SCOPE`.

## API And Surface Constraints

### Private placement

- [ ] The registry contract is an application outbound port and the concrete in-memory
      registry is an outbound adapter.
- [ ] The P1 readiness code depends only on the private contract's seed type; it does not
      import the concrete adapter.
- [ ] Composition is the only place that constructs the adapter.
- [ ] One singleton provider is registered but no production provider injects or calls it.
- [ ] The token, contract, seed, record, state, lease, and adapter are not exported from
      `package.json`, a root facade, `domain/prompt-run/index.ts`,
      `application/ports/outbound/run/index.ts`, a public read model, or any client surface.
- [ ] No module-boundary allowlist or package export change is present.

### Observer compatibility

- [ ] `PromptRunShadowModeObserver.observe()` may change internally from `void` to a
      private `PromptRunShadowModeBindingSeed | undefined`; no caller serializes, stores,
      attaches, or acts on that return in P2-A.
- [ ] The disabled observer returns `undefined` and creates no seed.
- [ ] Derivation/validation failure returns `undefined` after the existing private
      unavailable observation attempt.
- [ ] Observation-recorder failure remains contained and does not prevent a valid seed
      derived before recording from being returned.
- [ ] Observation schema, mismatch categories, environment setting, effective opening
      snapshot, route output, and public payloads are unchanged.

### Seed shape

The seed must be a new sanitized snapshot, not a retained reference to the Runtime
envelope. Its allowed semantic fields are limited to:

- mode and Runtime policy version;
- canonical workstreams;
- canonical capability requests and the zero-grant capability-decision snapshot;
- workspace **status enum only** (`not_requested | unavailable | present_untrusted`),
  never the root value;
- narrowed Runtime budget values required for later transition validation;
- value-free evidence references;
- `zeroGrant: true`, `hardSafety: 'preserved'`, and
  `finalEdgeEnforcement: 'required'`.

- [ ] No model/provider ID, model tier, reasoning value, workflow output, prompt/purpose
      content, excerpt, path/root, authority ref, tool payload, agent payload,
      `RuntimeRouteSession`, `AbortSignal`, secret, credential, or mutable Runtime envelope
      is retained.
- [ ] Capability/workstream identifiers use the Runtime-owned canonical vocabulary; no
      `develop/front/back/design/ui` alias table is introduced.
- [ ] Every evidence ref is non-empty and value-free under a closed validation rule.
- [ ] Positive workspace authority is rejected; `present_untrusted` loses its root before
      seed materialization.
- [ ] The complete owner safety tuple is validated before seed creation.

`claimedPrincipal` does not need to be invented by P1 derivation. The registry registration
input should combine a sanitized seed with the exact correlation tuple when P2-B later
uses it. P2-A must nevertheless define and test that tuple as:

```text
connectionId + claimedTeamId + claimedUserId + optional stable taskRefId
```

- [ ] The type and validation name it `claimedPrincipal`, never authenticated principal,
      permission, or authority.
- [ ] All required tuple members must be exact non-blank strings. Whitespace-only,
      accessor-backed, inherited, symbol-keyed, extra-keyed, or prototype-bearing input is
      rejected.
- [ ] Optional task correlation compares only the stable task ID, not mutable task status.
- [ ] Team/user-only, request-ref-only, and connection-only inputs cannot form a reusable
      binding record.

### Registry result shape

- [ ] Registry mutation results are closed discriminated values or documented no-ops;
      invalid/illegal transitions never return an apparently active lease.
- [ ] Rejection reasons are closed enums and value-free.
- [ ] The opaque cleanup/transfer lease has no serialization method and no getter exposing
      the stored record.
- [ ] Any adapter-only test aid is absent from the port and exposes at most a count, never
      record values.
- [ ] Constructor configuration accepts only a positive safe-integer capacity, a
      deterministic clock, and bounded expiry configuration; invalid configuration fails
      immediately.

## Exact Runtime Validation Requirements

All external-looking `unknown` material must be validated as exact plain data before it
enters registry state.

- [ ] Reject arrays where records are required, custom/null prototypes, getters/setters,
      inherited values, symbol keys, extra keys, sparse arrays, non-data descriptors, and
      non-finite/unsafe numbers.
- [ ] Do not use `JSON.stringify`/`JSON.parse`, structured clone, or object spread as a
      substitute for validation; those can invoke getters or silently discard invalid
      structure.
- [ ] Validate each nested capability request, capability decision, budget, principal,
      correlation, safety marker, and evidence-ref array independently.
- [ ] Copy after validation, then deeply freeze the seed, registry record, nested objects,
      nested arrays, results, and lease-facing values.
- [ ] Mutating caller arrays/objects after registration cannot change any later decision.
- [ ] Frozen state contains no caller-owned object identity.

## Closed State Machine Checklist

The kernel may model internal names differently, but it must prove the equivalent closed
states and owners:

```text
candidate
  -> attached
  -> retained
  -> reserved_for_continuation
  -> attached successor

candidate -> closed
attached/retained/reserved -> cancelled | expired | closed
```

- [ ] Candidate creation validates full seed, claimed principal, request correlation,
      selected/expiry times, and capacity before insertion.
- [ ] Attach requires the current candidate revision and exactly one non-blank server
      orchestrator ID.
- [ ] Retain is allowed only from attached/retained and uses the closed reasons
      `approval | handoff_review`.
- [ ] Reservation requires exact request/orchestrator/sub-agent/coordination/task/
      principal correlation, active non-expired state, and current record revision.
- [ ] Reservation does not create a second reusable record or lease.
- [ ] Consume is one-shot, requires the exact reservation revision/token, and atomically
      moves the same logical binding toward successor ownership.
- [ ] Terminal closes candidate/attached/retained state but preserves only the exact
      current reservation.
- [ ] Cancel and expiry close every non-closed state, including a reservation.
- [ ] Closed/cancelled/expired records cannot be attached, retained, reserved, consumed,
      or revived.
- [ ] Duplicate terminal, cancel, expire, close, reserve, and consume calls are deterministic
      no-ops/rejections and invoke cleanup at most once.

P2-A does not evaluate a production Runtime transition or consume a production
continuation. It must preserve enough sanitized owner-derived material and a revision/CAS
contract so P2-B can re-derive and re-evaluate immediately before consume. A reserve-time
test helper or decision must not make consume-time reevaluation optional.

## Atomicity, Expiry, And Capacity Tests

JavaScript operations are synchronous, so race proof must execute both legal orderings
against the same record rather than claim thread parallelism.

- [ ] `reserve -> terminal`: reservation survives; terminal does not close it.
- [ ] `terminal -> reserve`: terminal wins; reservation is rejected.
- [ ] `consume -> terminal`: successor ownership wins and stale old terminal cannot close
      the successor.
- [ ] `terminal -> consume`: terminal wins unless the exact reservation was already
      established.
- [ ] `cancel -> consume` and `consume -> cancel`: exactly one state winner; lease cleanup
      is once.
- [ ] `expire -> consume` and `consume -> expire`: the boundary is deterministic; define
      expired as `now >= expiresAt`.
- [ ] Two reservations from the same revision: exactly one succeeds.
- [ ] Two consumes of one reservation: exactly one succeeds.
- [ ] A stale revision/token cannot operate after retain/reserve/consume/evict.
- [ ] Cleanup callback throw occurs only after the record is removed/transitioned and
      cannot restore or double-close the record.

Lazy expiry must run on every registry operation, including failed reads/mutations. It
must use only the injected clock; no timer, `Date.now()` hidden behind the adapter, async
task, or event bus is allowed.

- [ ] Expired records close before the requested operation observes them.
- [ ] Capacity is never exceeded after an operation returns.
- [ ] Eviction is deterministic by immutable insertion order/sequence, with a deterministic
      tie-breaker; state changes do not accidentally refresh age through `Map` reinsertion.
- [ ] Eviction removes/marks the victim before cleanup.
- [ ] Reserved entries are either subject to the same documented bounded eviction rule or
      receive a separately bounded quota; they can never make storage unbounded.
- [ ] Repeated invalid input still triggers expiry sweep without adding a record.

## Dormancy And Effective-Parity Checks

- [ ] No registry method is called from opening, submission, continuation, cancellation,
      approval, coordination, failure, run registry, run-transition recording, or
      transport code.
- [ ] No binding seed/record/lease appears in `PromptRunOpeningSnapshot`,
      `SubmitPromptRequest`, continuation commands, public events, traces, status,
      inspection, errors, logs, fixtures, React props, or JSON payloads.
- [ ] No Runtime session is lengthened, reopened, wrapped, or stored.
- [ ] No provider/model/tool/MCP/shell/network/filesystem/workspace resolver or authority
      call is added by seed construction or provider initialization.
- [ ] The composition singleton constructor has no timers, reads, writes, listeners, or
      other side effects.
- [ ] P1 shadow enabled/disabled behavior and observation values remain byte-for-byte
      equivalent apart from the ignored private return.
- [ ] Existing effective route/profile/topology/model/tool/workspace/authority call counts
      and public payload key sets remain unchanged.

## Required Source-Negative Scans

Run searches against the submitted diff and repository. Equivalent commands are
acceptable, but the report must include actual results.

```sh
git diff --name-only ad8ced6 -- \
  apps/components/generic-sub-domain/chat-gateway

rg -n "PromptRunShadowModeBinding|claimedPrincipal|reserved_for_continuation" \
  apps/components/generic-sub-domain/chat-gateway

rg -n "PromptRunShadowModeBinding|claimedPrincipal|reserved_for_continuation" \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/client \
  apps/components/generic-sub-domain/chat-gateway/rsc \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/web/react

rg -n "RuntimeRouteSession|AbortSignal|authorityRef|workspacePath|providerId|modelId|reasoning" \
  apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts \
  apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts

rg -n "prompt-run-shadow-mode-binding-registry" \
  apps/components/generic-sub-domain/chat-gateway/package.json \
  apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/index.ts \
  apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/index.ts \
  config/project-structure/module-boundary-map.mjs

rg -n "@collab/feature-agent-runtime/(domain|application|composition)|RuntimeModePolicyCatalog" \
  apps/components/generic-sub-domain/chat-gateway
```

Expected results:

- binding vocabulary occurs only in the bounded private port/adapter/readiness/tests/
  composition files;
- public/transport/React and barrel/export scans return no binding exposure;
- forbidden value scan returns no stored fields (type-only negative-test fixtures may be
  reviewed individually);
- Agent Runtime is consumed only through the existing Gateway inbound types/tokens and
  composition binding, never a deep import or a second policy catalog.

Also compare public and serialized source files against `ad8ced6`:

```sh
git diff --exit-code ad8ced6 -- \
  apps/components/generic-sub-domain/chat-gateway/package.json \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/client \
  apps/components/generic-sub-domain/chat-gateway/rsc \
  apps/web/react \
  config/project-structure/module-boundary-map.mjs
```

## Focused Validation Gate

The implementation report and independent review should run, at minimum:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.test.ts \
  composition/prompt-run-shadow.providers.test.ts

npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
node governance/governance-fitness.mjs
git diff --check
```

If host Python bytecode cache blocks governance, rerun with a task-specific
`PYTHONPYCACHEPREFIX` under `/tmp` and report both attempts.

## Likely Implementation Traps

1. Returning the raw Runtime envelope or shallow-freezing only its top level.
2. Including `present_untrusted.root`, model tier, reasoning, workflow, or public content
   because those values are convenient for later P2-B work.
3. Defining claimed team/user as authenticated authority or accepting reconnect without a
   stable authenticated-principal port.
4. Registering the returned seed from current opening code, which silently activates P2-B
   early.
5. Injecting the singleton into continuation/cancellation/run-transition providers during
   P2-A “for convenience.”
6. Exporting the private port from a barrel or domain index.
7. Using object spread, JSON cloning, or `Object.freeze` alone as runtime validation.
8. Copying a reservation into a successor record instead of atomically moving one logical
   lease with a revision.
9. Treating generic `completed` as terminal without the future reservation exception.
10. Calling cleanup before removing the record, allowing a throwing/reentrant cleanup to
    double-close or revive it.
11. Updating `Map` insertion order during retain/reserve and unintentionally defeating
    oldest-record eviction.
12. Hiding `Date.now()`, timers, async cleanup, filesystem writes, or listeners inside the
    singleton constructor.
13. Letting observation-recorder failure suppress a valid seed or letting seed failure
    suppress the existing observation/effective path.
14. Adding tests that inspect private maps directly while leaving public operations and
    illegal/race transitions unproved.
15. Claiming Runtime reevaluation is complete from stored booleans; P2-B must perform fresh
    derivation/transition evaluation immediately before consume.

## Acceptance Verdict Rules

Issue `PASS-DORMANT-KERNEL` only if every surface, validation, immutability, state/race,
expiry/capacity, dormancy, source-negative, and focused/wide validation item passes with
evidence. A correct state machine that is already connected to production is not P2-A and
must return.

Issue `RETURN-P2A` for any public/export delta, production consumer, unbounded storage,
mutable/unvalidated record, ambiguous race, request/team/user-only reuse, positive
workspace material, Runtime deep import/catalog duplication, side effect, or effective
behavior change. P2-B remains stopped until a different-agent review records
`PASS-DORMANT-KERNEL` and the P2-A checkpoint is committed.
