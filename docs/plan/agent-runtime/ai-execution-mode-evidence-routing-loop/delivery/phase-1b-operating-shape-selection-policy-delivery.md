# Phase 1B Operating-Shape Selection Policy Delivery

## Delivery Identity

- Document role: `source_controlled_slice_delivery`
- Status: `accepted`
- Governing work order:
  [Phase 1B Operating-Shape Selection Policy](../work-orders/phase-1b-operating-shape-selection-policy.md)
- Readiness decision:
  [Phase 1B Readiness Decision](../readiness/phase-1b-readiness.md)
- Runtime session: `issue42-phase0r-f93d8b5`
- Accepted readiness revision:
  `0a49b36fe570147afa49344965ed6b631c91d891`
- Implementation revision:
  `62c65de8b0d02523d17e2c41e9394516ffd5d149`
- Canonical implementation decision:
  `issue42.phase1b.decision.implementation-committed-62c65de`
- Canonical implementation event:
  `issue42.phase1b.event.implementation-committed-62c65de`

This is the reusable source-controlled delivery checkpoint. Canonical run,
assignment, claim, validation, correction, and event state remains in
`.collab/memory`.

## Delivered Outcome

Phase 1B adds a private, provider-neutral, pure-domain operating-shape policy.
It converts normalized facts into ordered execution-mode candidates using this
precedence:

1. `session_control`;
2. `orchestration`;
3. `loop`;
4. `single_task`;
5. `investigation`;
6. `communication`.

The policy retains complete alternatives, associates selection evidence with
each candidate, returns explicit missing context, and prevents incomplete
higher-precedence material from silently falling through to a weaker mode. It
is deterministic, input-immutable, value-safe, and always returns
`authorityEffect: none`.

The implementation remains private and has no production consumer. It does not
parse raw prompts, select purpose, derive capabilities or evidence policy,
construct an effective envelope, translate Conversation or Gateway values, or
change Runtime, Gateway, schema, persistence, catalog, provider/model, public
API, transport, UI, projection, or source-control behavior.

## Accepted Files

- `apps/components/core-domain/agent-runtime/domain/execution-routing/operating-shape-selection-policy.ts`
- `apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts`
- `apps/components/core-domain/agent-runtime/test/execution-routing-operating-shape-selection-policy.test.ts`

No Phase 1A contract/test, package-root export, application, composition,
adapter, Gateway, persistence, schema, catalog, generated output, workspace
configuration, or lockfile was changed.

## Agent And Validation Provenance

| Stage                            | Task / Dispatch                          | Result                                                                     |
| -------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| first immutable readiness review | `task_9554349f7029` / `ctx_1c58c3316a29` | `NARROWED` in `msg_8930c4e1ba8f`; two stale governance paths only          |
| immutable readiness revalidation | `task_ad0269966ca5` / `ctx_f89a490cce21` | `ACCEPTED` in `msg_aa5cace11b6d` at `0a49b36`                              |
| domain generator                 | `task_8279332c5452` / `ctx_67a3363432ed` | exact three-file output; 38 policy tests and typecheck passed              |
| independent implementation check | `task_8d583f1a4368` / `ctx_eb7fa94ec197` | `NARROWED` in `msg_f9fc54facffe`; array own-property bypass found          |
| generator correction round 1     | `task_e5b9a8f0cc61` / `ctx_8def9bc9531e` | canonical dense array keys enforced; adversarial regression added          |
| independent revalidation         | `task_735eb4b6273c` / `ctx_e7092bb94819` | `ACCEPTED` in `msg_86b7970b7c8b`; integration of exact three files allowed |

The validators were read-only and held no ownership claim, correction,
integration, commit, readiness, activation, or human authority. The generator
held the exact three file claims and no integration, commit, or self-acceptance
authority.

## Validation Evidence

| Check                                       | Accepted result                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| focused operating-shape policy suite        | 39 tests passed                                                                            |
| unchanged Phase 1A routing-contract suite   | 28 tests passed                                                                            |
| Agent Runtime typecheck                     | passed                                                                                     |
| Agent Runtime full suite                    | 108 files and 1,157 tests passed                                                           |
| AI execution contract                       | 6 modes, 12 purposes, 16 capabilities, 13 evidence kinds, 5 tiers, 6 patterns; zero issues |
| agent composition                           | 6 loops and 15 profiles; zero issues                                                       |
| routing corpus                              | 31 fixtures, 12 purposes, 6 modes, and 6 patterns; passed                                  |
| Runtime/Gateway parity                      | 12 fixtures and 36 transition pairs classified; zero validator issues                      |
| root governance fitness and hexagonal rules | passed                                                                                     |
| targeted Prettier and diff checks           | passed                                                                                     |
| adversarial array-property probes           | dense accepted; sparse, non-canonical, accessor, symbol, and extra-own rejected            |

The accepted correction rejects the original `evidenceRefs.mode` bypass as a
typed `material_invalid` error without executing accessors.

## Claim And Commit Boundary

The three exact file claims were acquired before generator dispatch, remained
active through one bounded generator/validator correction round, and were
released together after accepted fan-in and the implementation commit. Active
Phase 1B write claims are zero. The integration owner staged exactly the
accepted paths and created the authorized implementation commit:

`62c65de feat(agent-runtime): select operating shape candidates`

## Residual Risks And Next Gate

- The ten Runtime/Gateway activation blockers remain unresolved.
- The policy is intentionally unreachable from production until a separately
  accepted translation/application/compatibility slice consumes it.
- Purpose derivation, capability/evidence policy, effective envelopes,
  provider/model choice, durable evidence, memory-ledger schema migration, and
  public/runtime activation remain later owned slices.

Phase 1B is complete. No successor source-writing slice is authorized by this
delivery. The next action is a new bounded readiness audit against the
remaining Phase 1 roadmap.
