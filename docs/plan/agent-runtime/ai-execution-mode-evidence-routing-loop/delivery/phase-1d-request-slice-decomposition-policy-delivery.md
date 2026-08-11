# Phase 1D Request-Slice Decomposition Policy Delivery

## Delivery Identity

- Document role: `source_controlled_slice_delivery`
- Status: `accepted`
- Governing work order:
  [Phase 1D Request-Slice Decomposition Policy](../work-orders/phase-1d-request-slice-decomposition-policy.md)
- Readiness decision:
  [Phase 1D Readiness Decision](../readiness/phase-1d-readiness.md)
- Runtime session: `issue42-phase0r-f93d8b5`
- Accepted readiness revision:
  `cae21ab641a356526428903f303644bc010dfb80`
- Promoted execution base:
  `a5e375a9b0f5f4b25d7a5de96036d77db0d524ea`
- Implementation revision:
  `2767db44836484a6b2047c184263d7dacd19c003`
- Canonical implementation decision:
  `issue42.phase1d.execution.decision.implementation-committed-2767db4`
- Canonical implementation event:
  `issue42.phase1d.execution.event.implementation-committed-2767db4`

This is the reusable source-controlled delivery checkpoint. Canonical context,
A2A, handoff, assignment, claim, validation, lifecycle-degradation, and event
state remains in `.collab/memory`.

## Delivered Outcome

Phase 1D adds a private, provider-neutral, pure-domain policy that converts
already-normalized bounded request facts into deterministic candidate slices.
It validates single, mixed, and unbounded boundaries; root, resolved, and
unknown dependency states; local dependency and alternative references; and
duplicate, missing, self, and cyclic relationships. Resolved slices are
topologically ordered with an ASCII `sliceRef` tie-break, dependencies always
precede dependents, alternatives remain non-active, and request/outcome
evidence attribution remains separate as well as available through a sorted
deduplicated union.

Unbounded material returns atomic `rescope`, unknown dependency shape returns
atomic `require_context`, and a dependency/alternative contradiction returns
atomic `block`; none publishes partial slices. The policy enforces the frozen
reference, outcome, list, depth, and scan bounds, rejects accessors and
replayable authority material without executing them, does not mutate input,
deeply freezes output, and always returns `authorityEffect: none`.

The policy remains independent from all six execution modes and six
architecture patterns. It has no production consumer and does not parse raw
prompts, derive purpose/workstream/mode/pattern/capability/evidence policy,
bind an agent, select provider/model/surface/budget, acquire a claim, grant an
effect, persist a session, or change runtime behavior.

## Accepted Files And Immutable Digests

| File                                                                                                          | SHA-256                                                            |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/components/core-domain/agent-runtime/domain/execution-routing/request-slice-decomposition-policy.ts`    | `598b8d0170841ce5989c040b0cd4a37e3d219e4a54d13db82655561e25ca7330` |
| `apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts`                                 | `f55adcf4096797389a51b12d5b57d6172a1257396a70f1768f3a186111377154` |
| `apps/components/core-domain/agent-runtime/test/execution-routing-request-slice-decomposition-policy.test.ts` | `d05601a70ff94b717c670710e0f4fb62a55fc722496e9701e721fcea5f9bd2c3` |

`routing-domain-contract.ts`, `routing-vocabulary.ts`, public/package-root
exports, application, composition, adapters, Gateway, Conversation,
persistence, schema, provider/model, generated output, workspace
configuration, and lockfiles remained unchanged.

## Context, A2A, And Handoff Provenance

The accepted outer `pipeline` with nested `generator_validator` ran with four
separately materialized responsibilities: read-only context curator, bounded
domain generator, independent read-only validator, and no-content-edit
integration owner.

| Stage                        | Task / Dispatch                                               | Result                                                                                            |
| ---------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| context curation and refresh | `task_42d4bebfaac4`, `task_603935672772` / `ctx_3f0f22776813` | refreshed a stale event-offset capsule and published accepted offset-134 context                  |
| domain generator             | `task_6b75f3621929` / `ctx_5b1b6858bf05`                      | produced exactly three claimed paths and frozen validator handoff `msg_a53a7b289f2a`              |
| superseded validator startup | `task_da8dd5817d31` / `ctx_35a57baa8d01`                      | capability-invalid startup was fenced before validation and made no repository change             |
| fresh independent validator  | `task_60ac39b58b17` / `ctx_b608ab05e6f1`                      | `ACCEPTED` in `msg_8bddbdef75b2`; zero open defects and exact digest match                        |
| integration owner            | `task_791e1b82ab74` / `ctx_f16d86073890`                      | preserved accepted bytes, ran the complete widened ladder, and committed exact paths in `2767db4` |

The operation exercised the collaboration contract rather than merely
describing it:

1. the first capsule was interrupted when its frozen event offset became stale,
   and only a refreshed capsule was accepted;
2. context publication, generator acceptance, generator output, validator
   acceptance, validator-to-integration handoff, target acceptance, and final
   delivery remained separate causal facts;
3. a duplicate curator completion and the first validator startup capability
   failure were recorded as non-authorizing lifecycle degradation;
4. all three generator claims transferred in one canonical SQLite transaction
   to linked integration-only claims before staging;
5. the integration owner made no content edits, verified staged blobs and
   worktree digests, published the delivery handoff, and all three claims were
   released in one transaction after the accepted commit checkpoint.

The existing schema-supported assignment, decision, event, claim, SQLite, and
projection ports carried the logical capsule and handoff refs. No alternate
runtime root, direct projection control API, schema migration, or new managed
document record family was introduced.

## Validation Evidence

| Check                                                       | Accepted result                                                                                    |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| focused Phase 1A-through-1D suite                           | 4 files and 113 tests passed                                                                       |
| Agent Runtime typecheck and full package suite              | passed under Node `22.23.1` and npm `10.9.8`                                                       |
| AI execution contract and checker tests                     | 6 modes, 12 purposes, and 6 patterns; zero issues                                                  |
| agent composition and readiness contract                    | passed; 6 loops, 15 profiles, readiness v2, and zero issues                                        |
| routing corpus and Runtime/Gateway parity                   | 31 corpus fixtures and 12 parity fixtures passed; zero issues and ten retained activation blockers |
| root typecheck and governance fitness                       | passed                                                                                             |
| targeted ESLint, Prettier, diff, scope, and protected files | passed                                                                                             |
| staged and committed blob/worktree digest matrices          | exact three-file match                                                                             |

The independent validator additionally checked value safety, normalized input
shape, cardinality and dependency consistency, failure typing, atomic
unresolved outcomes, deterministic ordering, evidence attribution, deep
immutability, repeatability, input non-mutation, and independence from every
mode, pattern, effect, owner, assignment, and claim axis.

## Claim And Commit Boundary

The generator acquired exactly three write claims after fresh capsule
acceptance and kept them through generator publication and independent
validation. After validator acceptance, those claims became `transferred` and
three linked `integrate` claims became active for the named integration owner
in one SQLite transaction. The owner staged exactly the accepted digest matrix
and created:

`2767db4 feat(agent-runtime): decompose bounded request slices`

All three integration claims were then released together. Active Phase 1D
source claims are zero, and no successor write scope is authorized.

## Residual Risks And Next Gate

- The ten Runtime/Gateway activation blockers remain classified and unresolved.
- The policy is intentionally unreachable from production until a separately
  accepted translation, owner-policy, pattern, compatibility, or application
  slice consumes it.
- Pattern-graph selection, capability/evidence policy, effective envelopes,
  provider/model choice, durable evidence, public/runtime activation, and
  persistence migration remain separately owned later slices.
- Logical capsule and handoff refs use existing schema-supported carriers; a
  managed-document runtime schema remains deferred.

Phase 1D is complete. The next action is a new bounded readiness audit against
the remaining roadmap. This delivery grants no successor source-write,
runtime activation, schema, Gateway, public-contract, capability, or human
authority.
