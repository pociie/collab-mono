# Phase 1C Purpose And Workstream Derivation Policy Delivery

## Delivery Identity

- Document role: `source_controlled_slice_delivery`
- Status: `accepted`
- Governing work order:
  [Phase 1C Purpose And Workstream Derivation Policy](../work-orders/phase-1c-purpose-workstream-derivation-policy.md)
- Readiness decision:
  [Phase 1C Readiness Decision](../readiness/phase-1c-readiness.md)
- Runtime session: `issue42-phase0r-f93d8b5`
- Accepted readiness revision:
  `ec63afde4e6664350c2bc27e2e9d3cd4b2576cc9`
- Promoted execution base:
  `4582e1e821796b4493b99a6f5fa4bfaa61486ee0`
- Implementation revision:
  `eb21c45c2d67daee39ff5c7f09a2cafdc60214ff`
- Canonical implementation decision:
  `issue42.phase1c.execution.decision.implementation-committed-eb21c45`
- Canonical implementation event:
  `issue42.phase1c.event.implementation-committed-eb21c45`

This is the reusable source-controlled delivery checkpoint. Canonical context,
A2A, handoff, assignment, claim, validation, and event state remains in
`.collab/memory`.

## Delivered Outcome

Phase 1C adds a private, provider-neutral, pure-domain policy that converts
value-safe facts for one already-bounded requested outcome into ordered purpose
and workstream candidates. It covers all twelve routing purposes and all
fourteen common workstreams, preserves deterministic per-item evidence,
deduplicates candidates in canonical vocabulary order, and keeps qualified
workstream hints unresolved until an accepted registry owner resolves them.

Mixed or unbounded outcomes return `rescope`; missing or ambiguous
classification and stale continuation return explicit unresolved results. The
policy rejects unsafe material without executing accessors, deeply freezes its
output, does not mutate input, never falls back to `implementation`, and always
returns `authorityEffect: none`.

Purpose and workstream remain independent of the six execution modes and six
architecture patterns. The implementation has no production consumer and does
not parse raw prompts, translate Conversation or Gateway values, select mode or
pattern, derive capability or evidence policy, bind an agent, choose a
provider/model, construct an effective envelope, persist a session, or change
runtime behavior.

## Accepted Files And Immutable Digests

| File                                                                                                            | SHA-256                                                            |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/components/core-domain/agent-runtime/domain/execution-routing/purpose-workstream-derivation-policy.ts`    | `6c742dd901db2fd4655cbb2139e4b355332cd38ce9df8c1044223c05e0f69098` |
| `apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts`                                   | `cf719cc1f5f69d1ac5a5fdcd2a34393047bcd6a5ece5ee73dac824a1490f9790` |
| `apps/components/core-domain/agent-runtime/test/execution-routing-purpose-workstream-derivation-policy.test.ts` | `eb56658bcfcfb5e84ce4fdedc1d996ad9bf77b7d0d78b82dacb6c37ae8b81a4f` |

`routing-domain-contract.ts`, `routing-vocabulary.ts`, public/package-root
exports, application, composition, adapters, Gateway, Conversation,
persistence, schema, catalog, provider/model, generated output, workspace
configuration, and lockfiles remained unchanged.

## Context, A2A, And Handoff Provenance

The accepted outer `pipeline` with nested `generator_validator` ran with four
separately materialized responsibilities: read-only context curator, bounded
domain generator, independent read-only validator, and no-content-edit
integration owner.

| Stage                      | Task / Dispatch                                     | Result                                                                                                                    |
| -------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| initial context curation   | `task_a069f272c954` / recovered startup-race report | returned `needs_context` for five non-canonical refs and correctly blocked generator dispatch                             |
| refreshed context curation | `task_d1b0a33fa4f6` / `ctx_675999f445c8`            | published capsule `issue42.phase1c.context-capsule.context-curator.v1` and ready handoff after canonical mapping decision |
| domain generator           | `task_9660c0c945bd` / `ctx_a5a401f4a052`            | produced exactly three claimed files and immutable validator handoff `msg_f55e4e4da7a5`                                   |
| independent validator      | `task_4aa1697510db` / `ctx_406a49aabb91`            | `ACCEPTED` in `msg_26e69c927bec`; zero open scope or effect defects                                                       |
| integration owner          | `task_77040df741ef` / `ctx_a352a689d825`            | preserved accepted digests, ran widened checks, and committed exact paths in `eb21c45`                                    |

The operation demonstrated the collaboration contract rather than only
describing it:

1. stale context produced a durable context request and stopped downstream
   work;
2. the coordinator recorded a canonical mapping decision and accepted a fresh
   curator-to-generator handoff separately from its publication;
3. generator output materialization, validator handoff, validation acceptance,
   validator-to-integration handoff, and target acceptance were separate causal
   events;
4. the three generator write claims transferred as one linked bundle to three
   integration-only claims before staging;
5. the integration owner made no content edits, published the delivery
   handoff, and all three integration claims were released together after the
   accepted commit checkpoint.

The existing schema-supported assignment, decision, event, claim, SQLite, and
projection ports carried these logical capsule and handoff refs. No alternate
runtime root, direct projection edit, schema migration, or new managed-document
record family was introduced.

## Validation Evidence

| Check                                                                   | Accepted result                                                                                |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| focused Phase 1C suite                                                  | 27 tests passed                                                                                |
| unchanged Phase 1A and Phase 1B suites                                  | 67 tests passed                                                                                |
| Agent Runtime typecheck                                                 | passed                                                                                         |
| Agent Runtime full suite                                                | 109 files and 1,184 tests passed                                                               |
| AI execution contract                                                   | 6 modes, 12 purposes, 16 capabilities, 13 evidence kinds, 5 tiers, and 6 patterns; zero issues |
| agent composition                                                       | 6 loops and 15 profiles; zero issues                                                           |
| readiness, routing corpus, and Runtime/Gateway parity                   | passed; 31 corpus fixtures and zero parity validator issues                                    |
| component hexagonal shape and layer dependency                          | passed                                                                                         |
| targeted Prettier, ESLint, diff, protected-file, and exact-scope checks | passed                                                                                         |
| root typecheck and governance fitness                                   | passed                                                                                         |

The independent validator also checked all purpose/workstream mappings,
ordering, deduplication, evidence union, qualified hints, boundary and
continuation behavior, deep immutability, repeatability, six-mode and
six-pattern independence, and adversarial fail-closed material handling.

## Claim And Commit Boundary

The generator acquired exactly three write claims after capsule acceptance and
kept them through generator publication and independent validation. After
validator acceptance, those claims became `transferred` and three linked
`integrate` claims were acquired by the named integration owner. The owner
staged exactly the accepted digest matrix and created:

`eb21c45 feat(agent-runtime): derive purpose and workstream candidates`

All three integration claims were then released together. Active Phase 1C
claims are zero, and no successor write scope is authorized.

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

Phase 1C is complete. The next action is a new bounded readiness audit against
the remaining Phase 1 roadmap. This delivery grants no successor source-write,
runtime activation, schema, Gateway, public-contract, or human authority.
