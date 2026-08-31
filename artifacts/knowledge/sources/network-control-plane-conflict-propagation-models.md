# Network Control-Plane Conflict And Propagation Models

## Knowledge Identity

- Knowledge ID: `knowledge:source:network-control-plane-conflict-propagation-models`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `network routing, configuration and service-orchestration models for intent propagation, concurrent change detection, selection, transactional application and convergence`
- Owners: `agent-operation knowledge owner and independent architecture reviewer`
- Tags: `network, control-plane, OSPF, BGP, NETCONF, NMDA, gNMI, NSO, Junos, conflict, propagation, convergence`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on cited protocol, vendor concurrency or project coordination-contract change`
- Content revision: `official network source comparison observed 2026-08-14`
- Reuse role: `primary source analysis for same-logical-worktree multi-session coordination`

## Summary

Network systems do not solve concurrent operation with one mechanism. Routing
protocols separate received, selected and advertised state; attach origin and
freshness; flood or reflect changes; withdraw obsolete information; prevent
propagation loops; and converge after topology changes. Configuration systems
separate candidate, intended, running and operational state; detect stale
read/write transactions; validate and atomically commit; queue downstream
effects; and reconcile drift.

The portable project model is therefore not “let several agents write files and
lock overlaps.” It is an intent control plane above a transactional data plane:
sessions advertise versioned work intent and prepare private candidate deltas;
a coordinator selects/composes current intent; one integration owner promotes a
validated transaction; and the system reconciles intended versus observed
worktree state until every current consumer converges.

## Scope And Applicability

Use this analysis for same-worktree multi-session UI, prompt/task propagation,
conflict detection, mid-flight goal revision, plan redistribution, completion
and recovery. Apply routing-protocol ideas only to information dissemination
and selection, and configuration-protocol ideas to mutable repository state.
Source files are not routes and a Git checkout is not a router datastore, so
protocol terms require an explicit project mapping and do not confer runtime
authority.

## Source Model Comparison

| Model                       | Native mechanism                                                                                                                           | Conflict/freshness behavior                                                                                                 | Propagation/convergence behavior                                                                     | Bounded project lesson                                                                                                  | Limit                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| OSPF link-state             | LSA identity, sequence, checksum, age, reliable flooding and acknowledgements                                                              | compares instances and retains the newer LSA                                                                                | peers synchronize link-state databases and recompute routes                                          | use origin/sequence/digest, replay and acknowledgement to converge session views                                        | converges facts; it does not merge competing source edits                                 |
| BGP path-vector             | Adj-RIB-In, Loc-RIB, Adj-RIB-Out, policy decision, replacement and withdrawal                                                              | evaluates feasible alternatives and selects local state                                                                     | advertises selected state; replacements implicitly withdraw older routes                             | separate received requests, selected plan and dispatched assignments; propagate explicit replacement/withdrawal         | best-path selection alone is unsafe for composable engineering work                       |
| BGP route reflection        | central reflection with ORIGINATOR_ID and CLUSTER_LIST                                                                                     | rejects information returning to its origin/cluster                                                                         | reduces full-mesh messaging while retaining loop detection                                           | use one coordinator fan-out, originator id and visited-coordinator path                                                 | a reflector can become a bottleneck or stale projection                                   |
| NETCONF                     | candidate datastore, validate, commit, lock, confirmed commit and discard/cancel                                                           | candidate changes do not affect running until validation/commit; confirmation timeout supports recovery                     | commit changes the current configuration; confirmation/cancel closes uncertain activation            | prepare privately, validate before apply and keep activation/confirmation separate                                      | whole-datastore locks can reduce concurrency; capability support varies                   |
| NMDA                        | candidate, running, intended and operational datastores plus origin metadata                                                               | exposes transformations, applied state and unknown/learned/system origin                                                    | consumers compare intended with operational state                                                    | distinguish request/candidate/selected/intended/observed state and preserve origin                                      | architecture describes state views, not transaction scheduling                            |
| gNMI                        | transactional SetRequest and atomic notifications by prefix                                                                                | all operations in one Set succeed or roll back; errors abort the transaction                                                | state must not appear changed before acceptance; atomic telemetry carries complete scoped state      | compose accepted deltas into one atomic promotion and publish post-commit observations                                  | transaction scope is one request/target and does not provide multi-client conflict policy |
| Cisco NSO                   | optimistic transactions, read/write conflict detection, rebase/retry, static/dynamic scheduling conflicts, commit queue and reconciliation | rejects a transaction when data it read changed before its commit; retries only when rebase produces the same configuration | queues device application, detects overlapping queued changes and reconciles service ownership/drift | record read sets, learn static conflict domains, rebase only on equivalent result, queue fan-in and reconcile ownership | vendor service model and CDB semantics are not a filesystem transaction engine            |
| Junos private configuration | per-user private candidate, merge/update, commit check, conflict rejection, confirmed commit and rollback history                          | first accepted commit changes the base; conflicting/stale private commits fail or must update/merge                         | commit activates validated candidate; synchronize and confirmed commit manage propagation/recovery   | give each session a private candidate delta; reject stale merge and retain rollback/confirmation evidence               | private candidates still serialize activation and have feature restrictions               |

## Network-Informed Project Mapping

| Network/configuration concept             | Project concept                                         | Required invariant                                                                  |
| ----------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| advertising router / originator           | user session or request origin                          | immutable origin plus monotonic per-intent sequence                                 |
| LSA/route advertisement                   | normalized work intent                                  | digest-bound objective, plan, baseline, read/write footprint and expiry             |
| Adj-RIB-In                                | received intent table                                   | retains every feasible current proposal without selecting it by arrival time        |
| Loc-RIB / best selected state             | accepted work graph and plan revision                   | deterministic policy and human goal authority select/compose current intent         |
| Adj-RIB-Out                               | per-session assignment capsule                          | only selected revision is propagated; old revision is withdrawn                     |
| ORIGINATOR_ID / CLUSTER_LIST              | origin session and propagation path                     | a coordinator rejects its own id or repeated path to stop rebroadcast loops         |
| candidate datastore/private configuration | session-private patch/overlay                           | parallel preparation cannot mutate the running checkout                             |
| running/intended                          | composed accepted repository delta                      | one validated change set bound to current target and contracts                      |
| operational with origin                   | actual dirty tree, tests, sessions and external effects | observed state reports origin or explicit unknown and is never inferred from intent |
| commit queue                              | integration/review queue                                | admission is bounded by downstream validation and integration capacity              |
| withdrawal                                | cancellation/supersession of an assignment              | stale workers stop applying and retain candidate evidence                           |
| reconciliation                            | plan/contribution/session/worktree settlement           | completion requires intended and operational convergence, not worker silence        |

## Knowledge Claims

| Claim ID                                        | Epistemic kind | Reusable roles        | Statement                                                                                                                                                                               | Confidence  | Source refs                                                               |
| ----------------------------------------------- | -------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| `claim:network-control:state-separation`        | fact/inference | interface, rule       | Received proposals, locally selected intent, outbound assignments and observed state must be separate because routing and network-management models expose materially different stages. | high        | `source:ietf:bgp`, `source:ietf:nmda`                                     |
| `claim:network-control:versioned-propagation`   | fact/inference | interface, constraint | Work-intent propagation needs origin, monotonic sequence, replacement/withdrawal and a loop-detectable propagation path; newest wall-clock time is insufficient.                        | high        | `source:ietf:ospf`, `source:ietf:bgp`, `source:ietf:route-reflection`     |
| `claim:network-control:private-candidate`       | fact/inference | procedure, constraint | Same-logical-worktree parallel preparation is safest through per-session private candidates, followed by current-base conflict validation and serialized activation.                    | high        | `source:ietf:netconf`, `source:juniper:private-config`                    |
| `claim:network-control:read-write-conflict`     | fact           | rule, risk            | A transaction conflicts when data it read changes before it commits and it also writes; disjoint output paths therefore do not prove independence.                                      | high        | `source:cisco:nso-concurrency`                                            |
| `claim:network-control:equivalent-rebase-only`  | fact/inference | rule, procedure       | Automatic rebase/retry is safe only when recomputation produces the same intended configuration and acceptance result; otherwise replan or human resolution is required.                | high        | `source:cisco:nso-concurrency`, `source:juniper:private-config`           |
| `claim:network-control:transactional-promotion` | fact/inference | rule, interface       | Selected candidate changes should be promoted as one transaction and hidden from operational observation until accepted; partial failure requires rollback or explicit recovery state.  | high        | `source:openconfig:gnmi`, `source:ietf:netconf`                           |
| `claim:network-control:convergence-completion`  | inference      | metric, rule          | Completion requires the selected intent, dispatched revision, promoted repository state and operational evidence to converge, with obsolete assignments withdrawn.                      | high        | `source:ietf:ospf`, `source:ietf:nmda`, `source:cisco:nso-device-manager` |
| `claim:network-control:static-dynamic-conflict` | fact/inference | rule, learning        | Known non-thread-safe/shared domains should be declared as durable conflicts, while observed conflicts may become expiring scheduling evidence rather than permanent rules.             | medium-high | `source:cisco:nso-concurrency`                                            |

## Sources And Provenance

| Source ID                         | Authority        | Locator                                                                                                                                                                                                                                                                                                                                      | Observation                                        | Supports                                                                       | Limitations                                                       |
| --------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `source:ietf:ospf`                | primary-external | [RFC 2328 OSPFv2](https://www.rfc-editor.org/rfc/rfc2328.html)                                                                                                                                                                                                                                                                               | IETF standard observed 2026-08-14                  | reliable flooding, acknowledgement, LSA freshness and database synchronization | routing topology protocol, not mutation transaction               |
| `source:ietf:bgp`                 | primary-external | [RFC 4271 BGP-4](https://www.rfc-editor.org/rfc/rfc4271.html)                                                                                                                                                                                                                                                                                | IETF standard observed 2026-08-14                  | inbound/selected/outbound RIBs, decision process, replacement and withdrawal   | inter-domain route selection semantics                            |
| `source:ietf:route-reflection`    | primary-external | [RFC 4456 BGP route reflection](https://www.rfc-editor.org/rfc/rfc4456.html)                                                                                                                                                                                                                                                                 | IETF standard observed 2026-08-14                  | central reflection and propagation-loop attributes                             | does not ensure payload correctness or high availability          |
| `source:ietf:netconf`             | primary-external | [RFC 6241 NETCONF](https://www.rfc-editor.org/rfc/rfc6241.html)                                                                                                                                                                                                                                                                              | IETF standard observed 2026-08-14                  | candidate, lock, validate, commit, confirmed commit and cancellation           | optional capabilities and device configuration scope              |
| `source:ietf:nmda`                | primary-external | [RFC 8342 NMDA](https://www.rfc-editor.org/rfc/rfc8342.html) and [RFC 9144 datastore comparison](https://www.rfc-editor.org/rfc/rfc9144.html)                                                                                                                                                                                                | IETF standards observed 2026-08-14                 | candidate/running/intended/operational lifecycle and origin                    | state architecture, not scheduling algorithm                      |
| `source:ietf:notifications`       | primary-external | [RFC 5277 NETCONF event notifications](https://www.rfc-editor.org/rfc/rfc5277.html)                                                                                                                                                                                                                                                          | IETF standard observed 2026-08-14                  | subscription replay and replay-complete boundary                               | older notification protocol; retention is bounded                 |
| `source:openconfig:gnmi`          | primary-external | [OpenConfig gNMI specification](https://openconfig.net/docs/gnmi/gnmi-specification/)                                                                                                                                                                                                                                                        | official specification observed 2026-08-14         | atomic Set transaction, ordered results and telemetry visibility               | single-target/request boundary; multi-client policy unspecified   |
| `source:cisco:nso-concurrency`    | primary-external | [Cisco NSO concurrency model](https://developer.cisco.com/docs/nso-guides-6.2/nso-concurrency-model/)                                                                                                                                                                                                                                        | official Cisco documentation observed 2026-08-14   | read/write conflicts, rebase/retry, static and learned scheduling conflicts    | NSO version/vendor-specific behavior                              |
| `source:cisco:nso-device-manager` | primary-external | [Cisco NSO device manager and commit queue](https://developer.cisco.com/docs/nso/guides/the-nso-device-manager/)                                                                                                                                                                                                                             | official Cisco documentation observed 2026-08-14   | queued overlap detection, rollback and reconciliation                          | network device delivery rather than Git integration               |
| `source:cisco:nso-services`       | primary-external | [Cisco NSO services deep dive](https://developer.cisco.com/docs/nso-guides-6.3/services-deep-dive/)                                                                                                                                                                                                                                          | official Cisco documentation observed 2026-08-14   | service metadata, ownership/reference counts and reconciliation                | service ownership model cannot be copied as filesystem ownership  |
| `source:juniper:private-config`   | primary-external | [Junos private configuration commit](https://www.juniper.net/documentation/us/en/software/junos/junos-xml-protocol/topics/task/junos-xml-protocol-configuration-committing-private-copy.html) and [multi-user commit model](https://www.juniper.net/documentation/us/en/software/junos/cli/topics/topic-map/junos-configuration-commit.html) | official Juniper documentation observed 2026-08-14 | private candidates, merge, stale/conflict rejection and update                 | platform/version restrictions apply                               |
| `source:juniper:confirmed-commit` | primary-external | [Junos confirmed commit](https://www.juniper.net/documentation/us/en/software/junos/junos-xml-protocol/topics/task/junos-xml-protocol-configuration-committing-with-confirmation.html) and [rollback](https://www.juniper.net/documentation/us/en/software/junos/cli-reference/topics/ref/command/rollback.html)                             | official Juniper documentation observed 2026-08-14 | confirmation timeout and retained rollback history                             | rollback of source/external effects needs project-specific design |
| `source:local:request-contract`   | owner-document   | [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)                                                                                                                                                                                                                          | repository candidate 2026-08-14                    | local packet and decision authority boundary                                   | report-only and under revision                                    |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `request-coordination implementation owner against IETF, OpenConfig, Cisco and Juniper primary documentation`
- Method: `mechanism comparison, source-to-project mapping, unsafe analogy rejection and local authority-boundary review`
- Residual uncertainty: `no repository overlay/write-broker or read-set instrumentation has been promoted; protocol convergence guarantees cannot be assumed for user sessions or files`

## Transformation And Selection Rationale

The analysis separates two planes. OSPF/BGP and notification replay inform how
intent revisions are disseminated, superseded, loop-checked and converged.
NETCONF/NMDA/gNMI/NSO/Junos inform how mutable state is prepared, checked,
applied and reconciled. The project deliberately does not use BGP “best path”
as an engineering priority algorithm and does not use eventual routing
convergence as permission for eventual source corruption.

The selected balance allows eventual, replayable control-plane propagation but
requires strong, current-base validation and single-owner transactional data-
plane promotion.

## Relationships

- `knowledge:operation:worktree-multi-session-request-coordination`
- `knowledge:source:commercial-parallel-agent-workspace-models`
- `knowledge:operation:event-driven-orchestration`
- [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)
- [Network Control-Plane Coordination Plan](../../../docs/plan/agent-operation/worktree-request-coordination/network-control-plane-coordination-model-plan.md)

## Retrieval Cues

`network control plane worktree`, `intent advertisement`, `OSPF flooding`,
`BGP withdrawal`, `route reflector loop`, `NETCONF candidate`, `NMDA intended
operational`, `gNMI atomic set`, `NSO conflict rebase`, `Junos private config`,
`same worktree candidate writer`, `read write conflict`, `convergence`.

## Unknowns And Conflicts

- OSPF assumes a single authoritative origin for an LSA identity; user requests
  may represent competing intents and therefore need project selection policy.
- BGP can select one path, while engineering plans can compose several
  compatible deltas; “best request wins” is not accepted.
- NETCONF locks can be datastore-wide and reduce concurrency; private candidate
  or MVCC-style conflict checks are preferred for preparation.
- NSO automatic rebase depends on deterministic service recomputation. LLM-
  generated edits cannot be assumed deterministic or equivalent without diff
  and acceptance comparison.
- A private overlay can diverge from editor, test watcher, generator and build
  behavior. Tool compatibility must be measured before activation.
- Reverting a Git delta does not prove external effects were reversed.

## Invalidation And Refresh

Refresh when cited RFCs are updated or obsoleted, gNMI transaction/atomic
semantics change, Cisco NSO or Junos concurrency behavior changes, or the
project promotes an overlay, write broker, read-set collector, event log or
transactional integration capability.

## Non-Authority Boundary

This source analysis cannot advertise or withdraw an intent, dispatch a worker,
create a private candidate, write the checkout, acquire ownership, commit,
rollback, reconcile, approve a goal change or declare convergence.

## Change History

- 2026-08-14: Added the network routing/configuration/orchestration comparison
  and selected the intent-control-plane plus transactional-data-plane mapping.
