# Phase 0R Readiness Decision

## Decision Identity

- Document role: `source_controlled_readiness_decision`
- Status: `accepted`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Predecessor work order:
  [Phase 0R Reconciliation](../work-orders/phase-0r-reconciliation.md)
- Authorized work order:
  [Phase 1A Routing Domain Contract](../work-orders/phase-1a-routing-domain-contract.md)
- Runtime session: `issue42-phase0r-f93d8b5`
- Source input revision: `d2ae8159f4d498a603603921abcf856861b46c42`
- Source promotion revision: the commit containing this decision; its immutable
  revision is recorded in `.collab/memory` before Phase 1A dispatch
- Independent readiness Task: `task_13e07d54c8a8`
- Independent readiness Dispatch: `ctx_ef779461d312`
- Independent readiness message: `msg_0e15e91c33c7`
- Canonical ledger decision:
  `issue42.phase0r.decision.phase1a-readiness-accepted-d2ae815`
- Canonical ledger event:
  `issue42.phase0r.event.phase1a-readiness-accepted-d2ae815`

This tracked decision preserves the readiness gate in source control. The
canonical run state, assignment state, evidence facts, and provenance remain in
`.collab/memory`; this document is not a second runtime ledger.

## Accepted Scope

Exactly one next slice is authorized:
`phase1a-routing-domain-contract`. It may add only the private, provider-neutral
Agent Runtime domain contract and focused test paths named in its work order.

The delivery architecture is an outer `pipeline` with a nested
`generator_validator` source-production stage. The mode candidate is `loop`,
the orchestrator coordinates only, the domain lead owns the bounded source
assignment, the validator is independent and read-only, and the integration
owner alone owns the final commit. Neither the mode nor the pattern grants
authority.

No other Phase 1 slice is authorized. Runtime activation, effective routing,
Gateway behavior, persistence or schema migration, public API, transport or UI,
manifest activation, provider/model selection, projection behavior, and
source-control behavior all remain unchanged.

## Acceptance Evidence

| Evidence                                    | Accepted result                                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| AI execution contract                       | 6 modes, 12 purposes, 16 capabilities, 13 evidence kinds, 5 tiers, 6 patterns; zero issues           |
| routing acceptance corpus                   | 31 fixtures; 12 purposes, 6 modes, 14 workstreams, 6 patterns, 5 unresolved outcomes; pass           |
| Runtime/Gateway parity                      | 12 fixtures, 10 dimensions, 36 transition pairs; zero issues; 10 activation blockers remain explicit |
| agent composition                           | 6 loops and 15 profiles; zero issues                                                                 |
| loop links and strict architecture          | zero issues and zero warnings                                                                        |
| dormant Gateway reachability                | 2 focused files and 7 tests pass                                                                     |
| Agent Runtime                               | typecheck and 1,090 tests pass                                                                       |
| Chat Gateway                                | dependency build, typecheck, and 1,160 tests pass                                                    |
| memory ledger v4 design                     | design v2 accepted independently at E4; implementation remains disabled                              |
| final independent Phase 1A readiness review | accepted at immutable revision `d2ae8159f4d498a603603921abcf856861b46c42`                            |

The plan-readiness analyzer remains report-only with
`coordinator_required`, `large_plan_context`, and `many_execution_phases`.
Phase 1A contains those warnings through its compact work order and bounded
context capsule.

## Composition And Dispatch State

The accepted Phase 1A composition is
`issue42.phase1a.composition.pipeline-generator-validator-v1`, with explicit
`orchestrator`, `runtime-domain-lead`, `contract-validator`, and
`integration-owner` bindings. The three delivery assignments are materialized
as `queued` in the canonical runtime session after promotion.

No ownership claim is acquired by readiness. The two source claims defined by
the work order must be acquired atomically only when the domain assignment
starts. Until that succeeds, no Phase 1A source edit is permitted.

## Effect Boundary

| Surface                        | Readiness effect |
| ------------------------------ | ---------------- |
| current runtime behavior       | none             |
| Chat Gateway behavior          | none             |
| SQLite schema or persistence   | none             |
| public API, transport, or UI   | none             |
| model or provider selection    | none             |
| manifest or routing activation | none             |
| projection behavior            | none             |
| source-control automation      | none             |

## Residual Risks And Containment

- The ten Runtime/Gateway parity activation blockers remain unresolved and
  block every effective-routing or Gateway activation slice.
- Schema v3 and the current Gateway persistence path still lack the accepted v4
  document/evidence guarantees. The v4 migration and failure matrix remains a
  later E4 persistence slice.
- Generic `draft` and v4-specific `declared` lifecycle vocabulary must be
  normalized before persistence-domain types are frozen; it is outside Phase
  1A's source scope.
- Root typecheck retains the recorded Admin/Board package-output baseline
  failure. Branch-prefix and missing-upstream warnings remain operational
  provenance, not authorization to widen this slice.

Stop and return to readiness if implementation requires any path beyond the
two owned scopes, changes an existing consumer or effective behavior, imports
an adapter/SDK/transport/storage concern into the domain, or cannot preserve
validator independence. Rollback is deletion or reversion of the additive
private domain files and focused test; the existing compatibility runtime
remains authoritative.
