# Work Coordination Graph Contract

## Purpose

This contract defines revision-bound graph projections for loop and worktree
coordination. It lets consumers analyze dependency, conflict, propagation,
capability, provenance and convergence without creating a second orchestration
ledger or changing existing effect authority.

The graph is derived evidence. Canonical plan, session, assignment, candidate,
worktree, event, contribution and acceptance records remain owned by their
current contracts.

## Graph Identity And Snapshot

Every projection binds:

- graph kind and schema revision;
- source record references, revisions and aggregate digest;
- stable node ids and typed edge ids;
- node-set, edge-set and projection digests;
- target worktree/HEAD and governing-contract digest when source mutation is
  material;
- observed event cursor or snapshot boundary;
- derivation algorithm id/revision and lossy flag;
- generated time, expiry and invalidation reasons.

Two projections may join only through the same stable node identity and a
compatible source snapshot. Wall-clock proximity, path similarity, terminal
presence or matching display names do not join nodes.

## Separate Projection Types

| Graph kind                   | Direction and edge semantics                           | Permitted primary analysis                                         | Forbidden inference                                 |
| ---------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------- |
| `precedence_dag`             | directed `must_complete_before`                        | SCC/cycle gate, topological frontier, reachability, critical path  | file overlap or ownership from dependency alone     |
| `conflict_hypergraph`        | candidate nodes joined by typed resource/domain causes | cause inventory and pairwise projection                            | all-to-all edges without retaining the cause        |
| `conflict_graph`             | undirected typed incompatibility                       | connected components and advisory coloring/waves                   | color equals authority or optimal schedule          |
| `propagation_graph`          | directed advertise/replace/withdraw/acknowledge        | path/SCC loop detection, reachability and missing acknowledgement  | delivery equals apply or convergence                |
| `causal_event_dag`           | directed happened-before                               | consistent snapshot and causal ordering                            | timestamp order equals causality                    |
| `capability_bipartite_graph` | feasible task-to-capability/worker relation            | cardinality matching and unmatched gap detection                   | matching transfers ownership or ranks people/models |
| `provenance_dag`             | entity/activity/agent generation, use and derivation   | origin, responsibility and evidence reachability                   | provenance proves correctness or acceptance         |
| `state_convergence_graph`    | legal state and receipt transitions                    | reachability, terminal settlement and illegal-transition detection | worker silence or empty queue means completion      |

An edge must have exactly one primary semantic kind. A derived convenience edge
records its source edge ids and may not replace them.

## Deterministic Analysis Order

1. Seal and validate the source snapshot, node identities, revisions and edge
   endpoints.
2. Reject unknown edge kinds, missing endpoints, forbidden self-loops and stale
   projection digests.
3. Run SCC analysis on directed dependency, wait-for and propagation surfaces.
   A forbidden cycle closes readiness before any schedule proposal.
4. Compute typed forward/reverse reachability for objective impact and affected
   work. Do not union edge types unless the contract names the composition.
5. Build the conflict hypergraph and a bounded pairwise projection. Preserve
   every resource/domain cause.
6. Compute conflict connected components. Freeze/replan the whole affected
   component when a direct conflict invalidates its shared selection/base.
7. For an acyclic current plan, compute the topological ready frontier. Apply a
   deterministic conflict-free selection and capacity bound to propose the next
   candidate wave.
8. Re-run plan, objective, ownership, candidate, worktree and execution
   admission for every proposed wave. The graph result is never admission.
9. Record dispatch, acknowledgement, candidate, integration, operational and
   settlement events in the causal/provenance projections.
10. Declare completion only after current selected work is terminal, obsolete
    work is withdrawn, acknowledgements settle and intended/operational state
    converges.

## Conflict Components And Candidate Waves

A conflict edge records canonical endpoint order and one or more causes:
`write_path`, `read_write_path`, `write_semantic_domain`,
`read_write_domain`, `mutable_resource`, `generated_output`, `authority`,
`target` or `objective`.

Connected components are the minimum graph-derived coordination groups, not
automatic rollback groups. The plan and integration owner decide whether to
freeze, rebase, serialize, isolate or redistribute each member.

A candidate-wave proposal uses a stable ordering and a versioned algorithm.
The initial bounded algorithm is deterministic DSATUR-style coloring followed
by stable id ordering and candidate-capacity chunking. It guarantees only that
no declared conflict edge appears inside a proposed wave. It does not guarantee
minimum waves, complete conflict knowledge, plan readiness or runtime safety.

## Dependency, Impact And Critical Path

The precedence graph must be a DAG before Kahn-style ready-frontier or longest-
path analysis. Unfinished nodes with no ready frontier route to graph
revalidation/cycle resolution. Forward reachability identifies downstream
impact; reverse reachability identifies prerequisites and consumers whose
baseline may be invalidated.

Critical-path weight is optional decision support. Every weight names its unit,
source, observed window and uncertainty. It may prioritize validation or expose
a bottleneck, but cannot change product priority, bypass a gate or rank a person,
model or provider.

## Capability Matching

The bipartite graph includes an edge only with fresh capability, authority,
worktree locality, availability and policy evidence. Matching may propose a
maximum covered subset and list unmatched work/capabilities. Cost or fairness
optimization requires an explicit engineering-policy reference and separate
review. The assignment owner remains the only actor allowed to dispatch.

## Causality, Provenance And Completion

Use logical causality rather than timestamps to connect request, selection,
dispatch, acknowledgement, candidate, validation, promotion, observation and
settlement. A consistent snapshot binds local states and in-flight messages or
declares them unknown. Provenance records entity/activity/agent derivation but
keeps responsibility, authority and acceptance as distinct evidence.

Termination requires no current active work, no unacknowledged current
assignment, no unwithdrawn obsolete assignment, no in-flight required effect
and a converged operational state. A graph leaf, empty ready set, terminal exit,
worker completion, commit or passing test alone is insufficient.

## Incremental Evaluation And Cache Safety

The initial implementation recomputes bounded graphs fully. Incremental
evaluation may be promoted only after measuring graph size and latency. Its
cache key includes source packet, node/edge, target, contract and algorithm
digests. A changed input invalidates affected descendants. Cache reuse is a
performance decision and never freshness, ownership or acceptance evidence.

Git generation numbers and changed-path Bloom filters may accelerate ancestry
or path-history discovery. A Bloom hit is a candidate requiring exact
verification; a missing or incompatible filter routes to the ordinary query.

## UI Projection

The UI may show a transitive-reduced precedence graph, collapsed conflict
components and bounded critical path. It must disclose graph revision,
freshness, hidden-edge count, lossiness, unknown nodes/edges and a route to the
full typed causes. Reduction never changes the canonical graph or decision.

Recommended drill-downs are:

- selected objective and plan graph;
- current ready frontier and blocked successors;
- conflict component and hyperedge causes;
- proposed candidate waves and capacity limit;
- propagation/acknowledgement gaps;
- provenance path from request to operational evidence;
- convergence blockers and next authority.

## Failure And Recovery

Fail closed on stale snapshots, unknown owners, dangling endpoints, forbidden
cycles, missing edge types, projection overflow, incomplete conflict causes or
non-converged lifecycle state. Preserve candidates and canonical records, mark
the derived graph invalid, rebuild from current sources and re-run admission.
Never edit canonical state to make a graph validate.

## Code-level POC Evaluation

The initial code-level POC uses a closed, sanitized graph snapshot bound to the
source packet digest, expected and observed target HEAD, expected and observed
contract digest, event cursor, stable nodes, typed edges and bounded convergence
sets. It may fully recompute:

- Tarjan SCCs for precedence and propagation cycles;
- a Kahn-compatible ready frontier only after cycle closure;
- typed forward/reverse impact reachability;
- cause-preserving conflict-group pairwise projection, connected components and
  deterministic capacity waves;
- terminal work, acknowledgement, withdrawal, effect and state-digest settlement.

The POC test corpus combines small deterministic/property tests with sanitized
shadow fixtures. Hard failures are target/contract drift, dangling endpoints,
forbidden self-loops, nontrivial precedence or propagation SCCs, pairwise overflow,
known conflict false negatives, stale overwrites and false completion. Candidate
wave count, utilization, latency and conservative false positives are advisory
measurements and cannot compensate for a hard failure.

Every POC result records the normalized snapshot and graph digests, algorithm
revision, finding codes, lossiness, `authorityEffect: none` and
`acceptedAsEvidence: false`. Fixture success proves only the represented cases; it
does not establish production edge completeness or independent acceptance.

## Report-Only Boundary And Promotion

The first implementation may derive typed conflict edges, connected components
and advisory waves in the worktree request evaluator. It performs no graph,
plan, Task, assignment, candidate, Git or runtime mutation.

Stronger promotion requires a canonical graph snapshot adapter, complete edge
collection, bounded overflow behavior, adversarial missing-edge/cycle tests,
runtime event replay, capability evidence, shadow-run false-negative review,
recovery procedures and explicit governance acceptance.

Those requirements are packetized by the
[Work Coordination Promotion Readiness Contract](work-coordination-promotion-readiness-contract.md).
Its adapter may assemble only normalized facts and must return no snapshot when
any required collection is partial, unknown, stale, unavailable or over limit.

The reusable evaluation procedure is
[Work Coordination Graph POC Evaluation](../../../knowledge/operations/work-coordination-graph-poc-evaluation.md).

External tools may supply only normalized observations through the
[Work Coordination Tool Boundary Contract](work-coordination-tool-boundary-contract.md).
Provider identity, adapter revision, capability names and raw output do not enter
the semantic snapshot or graph digest. Missing or non-current required tool
evidence stops analysis rather than changing graph policy.

## Relationships

- [Worktree Request Coordination Contract](../shared-worktree-coordination/worktree-request-coordination-contract.md)
- [Shared Worktree Coordination Contract](../shared-worktree-coordination/contract.md)
- [Work Coordination Graph Algorithms](../../../knowledge/sources/work-coordination-graph-algorithms.md)
- [Network Control-Plane Conflict And Propagation Models](../../../knowledge/sources/network-control-plane-conflict-propagation-models.md)
- [Runtime Operation Convergence Contract](../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
- [Work Coordination Tool Boundary Contract](work-coordination-tool-boundary-contract.md)
- [Work Coordination Promotion Readiness Contract](work-coordination-promotion-readiness-contract.md)
