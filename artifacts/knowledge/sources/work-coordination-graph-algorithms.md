# Work Coordination Graph Algorithms

## Knowledge Identity

- Knowledge ID: `knowledge:source:work-coordination-graph-algorithms`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `graph models and algorithms for dependency, conflict, scheduling, propagation, provenance, impact and convergence in engineering work coordination`
- Owners: `agent-operation knowledge owner and independent architecture reviewer`
- Tags: `graph, DAG, SCC, topological-sort, conflict-graph, coloring, matching, causality, provenance, convergence`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on graph contract, scheduler, provenance or request-coordination change`
- Content revision: `official and primary graph source comparison observed 2026-08-14`
- Reuse role: `algorithm selection evidence for loop and worktree coordination`

## Summary

Engineering coordination is not one graph problem. A plan dependency edge,
resource conflict, prompt propagation, worker capability, evidence derivation
and lifecycle transition have different direction, symmetry, validity and
authority. Combining them into one untyped graph can create false cycles,
unsafe parallel waves and misleading completion.

The selected model keeps a shared stable node identity but derives separate,
revision-bound typed graph projections. Linear-time traversal, strongly
connected components and topological ordering supply correctness gates.
Connected components bound conflict replanning. Coloring and matching supply
advisory scheduling proposals. Causal snapshots and termination/convergence
evidence close distributed work. Heuristics and query accelerators never grant
execution or acceptance authority.

## Scope And Applicability

Use this analysis when a loop or worktree consumer needs to validate a phase
DAG, calculate request impact, group conflicts, propose bounded parallel waves,
match work to evidenced capabilities, explain provenance or determine causal
settlement. Select only the graph family and algorithms required for that
decision.

Do not use it to infer graph edges from prose, merge incompatible edge types,
replace current plan/session/worktree owner records, rank people or models, or
authorize assignment, source mutation, objective change, integration or
acceptance.

## Graph Families And Selected Algorithms

| Projection                 | Nodes and edges                                                             | Selected algorithms                                                                      | Operational use                                                           | Principal limit                                                                      |
| -------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| precedence DAG             | work items; `must_complete_before`                                          | Tarjan SCC/cycle detection, Kahn topological frontier, longest path in DAG               | reject cyclic plans, compute ready work and critical-path evidence        | duration/priority weights are estimates, not authority                               |
| conflict hypergraph        | candidates plus resource/domain/producer hyperedges                         | cause-preserving hyperedge inventory, pairwise conflict projection, connected components | find all work that must freeze/replan together                            | pairwise expansion can be quadratic and loses one shared cause if not retained       |
| conflict graph             | candidate nodes; symmetric typed conflicts                                  | deterministic DSATUR-style coloring or maximal independent ready set                     | propose conflict-free, capacity-bounded preparation waves                 | minimum coloring is NP-hard; a heuristic is not proof of optimal throughput          |
| propagation graph          | coordinator/session nodes; directed advertisement/ack edges                 | reachability, SCC, visited-path check, replay frontier                                   | reject loops, identify missing recipients and obsolete assignments        | reachability does not prove payload application                                      |
| causal event DAG           | request, dispatch, acknowledgement, candidate, apply and observation events | happened-before partial order, consistent snapshot                                       | distinguish concurrent events and capture a coherent decision baseline    | wall-clock order is not causality; snapshot support requires runtime instrumentation |
| capability bipartite graph | work/candidate nodes and worker/capability nodes                            | Hopcroft-Karp maximum-cardinality matching; weighted solver only when cost policy exists | identify feasible assignment coverage and capacity gaps                   | feasibility does not transfer ownership or choose stakeholder priority               |
| provenance DAG             | entities, activities and agents                                             | reachability, origin tracing, constraint validation                                      | explain which evidence/candidate derived a result and who was responsible | provenance records influence; they do not prove correctness or acceptance            |
| state/convergence graph    | legal lifecycle states and transition receipts                              | reachability, terminal-state checks, distributed termination signalling                  | prevent illegal transitions and false completion                          | full state-space exploration can grow prohibitively                                  |

## Algorithm Selection Rules

### Correctness gates

1. Run SCC analysis on directed precedence, wait-for and propagation
   projections. A nontrivial SCC, or a self-loop where forbidden, is a closed
   cycle that must be resolved before dispatch.
2. Run topological frontier selection only on a validated DAG. An empty frontier
   with unfinished nodes means a cycle or incomplete graph, not completion.
3. Use forward reachability for downstream impact and reverse reachability for
   affected predecessors/readers. Preserve edge types in the result.
4. Use a consistent, digest-bound snapshot when decisions join session,
   assignment and message states observed at different times.

Tarjan's SCC algorithm and Kahn's topological method operate in linear graph
time for ordinary adjacency representations. That makes full recomputation a
reasonable initial choice for bounded work graphs and easier to audit than a
complex dynamic algorithm.

### Scheduling proposals

1. Build conflict edges only from declared or observed path, read/write,
   semantic, resource, generated-output or authority causes.
2. Find undirected connected components. A request that conflicts with one node
   in a connected component may require the whole component to freeze or
   replan, even when not every pair has a direct edge.
3. Color the conflict graph deterministically and then split color classes by
   candidate/integration capacity. Colors propose waves; each wave still passes
   current-base, plan, ownership and execution admission.
4. Prefer a deterministic ready-set maximal independent set when dependency
   order changes frequently. Use DSATUR when a stable bounded snapshot needs a
   compact wave proposal.
5. Use bipartite matching only after capability, authority, locality and
   capacity edges are independently evidenced. Unmatched work exposes a gap;
   it is not an instruction to fabricate capability.

Graph coloring optimization is computationally hard in the general case, so a
bounded deterministic heuristic provides repeatability rather than optimality.
Complex scheduling with durations, cumulative capacity, calendars or several
resource types should graduate to a constraint model such as CP-SAT instead of
accumulating undocumented coloring rules.

### Readability, provenance and convergence

- Transitive reduction may compress a precedence DAG for UI while preserving
  reachability, but the full canonical graph and edge digest remain evidence.
- Dominators can identify gates that every path from ingress to promotion must
  traverse. They are useful for audits, not for inventing mandatory approval.
- W3C PROV entity/activity/agent relations provide a portable provenance
  vocabulary. Project authority and acceptance remain separate attributes and
  receipts.
- Dijkstra-Scholten-style acknowledgement balance informs termination of a
  diffusing assignment graph. Chandy-Lamport informs a consistent global
  snapshot. Neither means a worker queue becoming empty proves completion.

## Production-System Lessons

Bazel Skyframe evaluates immutable keyed values through a dependency DAG and
retains the graph for incremental recomputation. The portable lesson is to
version graph inputs, invalidate descendants when an input changes and avoid
mutable node payloads. It does not imply that build dependencies own work
assignment.

Git's commit-graph stores parents, generation numbers and optional changed-path
Bloom filters to accelerate ancestry and path-history queries. Generation and
Bloom data are query accelerators: Bloom filters may yield false positives and
neither structure proves session ownership, semantic compatibility or plan
completion.

OR-Tools job-shop examples combine precedence and no-overlap constraints. This
is a better future fit than coloring when task duration and shared capacities
become material, but solver feasibility/optimality still depends on a complete
and current constraint model.

## Knowledge Claims

| Claim ID                                       | Epistemic kind     | Reusable roles              | Statement                                                                                                                                              | Confidence | Source refs                                                                                          |
| ---------------------------------------------- | ------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------- |
| `claim:coordination-graph:typed-projections`   | inference/decision | architecture, rule          | Dependency, conflict, causality, capability, provenance and state graphs must remain typed projections joined by stable identity and revision.         | high       | `source:tarjan:scc`, `source:lamport:causality`, `source:w3c:prov`                                   |
| `claim:coordination-graph:cycle-gate`          | fact/inference     | rule, validation            | SCC and topological-frontier checks should fail closed on dependency, wait-for or propagation cycles before scheduling.                                | high       | `source:tarjan:scc`, `source:kahn:topological`                                                       |
| `claim:coordination-graph:component-replan`    | inference/decision | procedure, recovery         | Connected conflict components bound freeze/replan groups more safely than considering only the incoming node's direct neighbors.                       | high       | `source:local:request-contract`, `source:tarjan:scc`                                                 |
| `claim:coordination-graph:heuristic-waves`     | fact/inference     | scheduling, constraint      | Coloring can propose conflict-free waves, but general optimal coloring is hard and deterministic heuristics cannot grant execution authority.          | high       | `source:brelaz:dsatur`, `source:karp:complexity`                                                     |
| `claim:coordination-graph:matching-boundary`   | fact/inference     | assignment, capacity        | Bipartite matching can expose feasible task-capability coverage; matching does not transfer ownership or select a business priority.                   | high       | `source:hopcroft-karp:matching`                                                                      |
| `claim:coordination-graph:causal-completion`   | fact/inference     | event, convergence          | Distributed completion needs causally coherent snapshot and acknowledgement/settlement evidence; empty queues and worker silence are insufficient.     | high       | `source:lamport:causality`, `source:chandy-lamport:snapshot`, `source:dijkstra-scholten:termination` |
| `claim:coordination-graph:derived-incremental` | fact/inference     | implementation, performance | Immutable revision-bound dependency nodes permit descendant invalidation and incremental recomputation without making the derived graph authoritative. | high       | `source:bazel:skyframe`, `source:git:commit-graph`                                                   |
| `claim:coordination-graph:ui-reduction`        | fact/inference     | interface, observability    | Transitive reduction may simplify a dependency view only when full reachability, edge types and canonical graph digest remain auditable.               | high       | `source:aho:transitive-reduction`                                                                    |

## Sources And Provenance

| Source ID                              | Authority        | Locator                                                                                                                                                                                      | Observation                                       | Supports                                                  | Limitations                                                     |
| -------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------- |
| `source:tarjan:scc`                    | primary-external | [Tarjan, Depth-First Search and Linear Graph Algorithms](https://doi.org/10.1137/0201010)                                                                                                    | original SIAM paper observed 2026-08-14           | linear-time SCC and graph traversal                       | static in-memory graph model                                    |
| `source:kahn:topological`              | primary-external | [Kahn, Topological Sorting of Large Networks](https://doi.org/10.1145/368996.369025)                                                                                                         | original CACM paper observed 2026-08-14           | topological ordering and ready frontier                   | assumes directed ordering relation                              |
| `source:aho:transitive-reduction`      | primary-external | [Aho, Garey and Ullman, Transitive Reduction](https://doi.org/10.1137/0201008)                                                                                                               | original SIAM paper observed 2026-08-14           | minimal reachability-preserving representation            | cyclic graphs can lack one simple unique reduction              |
| `source:brelaz:dsatur`                 | primary-external | [Brélaz, New Methods to Color the Vertices of a Graph](https://doi.org/10.1145/359094.359101)                                                                                                | original CACM paper observed 2026-08-14           | saturation-degree coloring heuristic                      | heuristic wave count is not an optimum proof                    |
| `source:karp:complexity`               | primary-external | [Karp, Reducibility Among Combinatorial Problems](https://doi.org/10.1007/978-1-4684-2001-2_9)                                                                                               | original paper observed 2026-08-14                | graph coloring optimization complexity boundary           | complexity result does not choose an operational heuristic      |
| `source:hopcroft-karp:matching`        | primary-external | [Hopcroft and Karp, Maximum Matchings in Bipartite Graphs](https://doi.org/10.1137/0202019)                                                                                                  | original SIAM paper observed 2026-08-14           | maximum-cardinality bipartite matching                    | cardinality ignores cost, authority and fairness                |
| `source:lamport:causality`             | primary-external | [Lamport, Time, Clocks and Ordering of Events](https://www.microsoft.com/en-us/research/publication/time-clocks-ordering-events-distributed-system/)                                         | author-hosted original paper observed 2026-08-14  | happened-before partial order and logical event ordering  | logical order is not wall-clock truth or application acceptance |
| `source:chandy-lamport:snapshot`       | primary-external | [Chandy and Lamport, Distributed Snapshots](https://www.microsoft.com/en-us/research/redirect/?ref=https%3A%2F%2Fresearch.microsoft.com%2Fen-us%2Fum%2Fpeople%2Flamport%2Fpubs%2Fchandy.pdf) | author-hosted original paper observed 2026-08-14  | consistent global state of an active distributed system   | channel/runtime assumptions need an adapter                     |
| `source:dijkstra-scholten:termination` | primary-external | [Dijkstra and Scholten, Termination Detection for Diffusing Computations](https://www.cs.utexas.edu/~EWD/transcriptions/EWD06xx/EWD687a.html)                                                | author archive observed 2026-08-14                | acknowledgement-based distributed termination             | does not validate task output or external effects               |
| `source:lengauer-tarjan:dominators`    | primary-external | [Lengauer and Tarjan, A Fast Algorithm for Finding Dominators](https://doi.org/10.1145/357062.357071)                                                                                        | original ACM paper observed 2026-08-14            | mandatory-path analysis in a flow graph                   | a computed dominator does not create governance authority       |
| `source:w3c:prov`                      | primary-external | [W3C PROV-DM](https://www.w3.org/TR/prov-dm/) and [PROV Constraints](https://www.w3.org/TR/prov-constraints/)                                                                                | W3C Recommendations observed 2026-08-14           | entity/activity/agent provenance and ordering constraints | provenance is not correctness or authorization                  |
| `source:bazel:skyframe`                | owner-document   | [Bazel Skyframe](https://bazel.build/reference/skyframe)                                                                                                                                     | official Bazel documentation observed 2026-08-14  | immutable keyed dependency DAG and incremental evaluation | build graph semantics differ from work assignment               |
| `source:git:commit-graph`              | owner-document   | [Git commit-graph format](https://git-scm.com/docs/commit-graph-format.html)                                                                                                                 | official Git documentation observed 2026-08-14    | parent graph, generation and changed-path Bloom filters   | acceleration data can be incomplete or false-positive           |
| `source:google:or-tools`               | owner-document   | [OR-Tools constraint optimization](https://developers.google.com/optimization/cp/) and [job-shop scheduling](https://developers.google.com/optimization/scheduling/job_shop)                 | official Google documentation observed 2026-08-14 | precedence, no-overlap and richer constraint scheduling   | solver result is only as complete as the model                  |
| `source:local:request-contract`        | owner-document   | [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)                                                                          | repository candidate 2026-08-14                   | current conflict, intent and candidate semantics          | report-only and under revision                                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `request-coordination implementation owner against original papers, standards and owner documentation`
- Method: `graph-semantics separation, source-to-project mapping, complexity and authority-boundary review, deterministic fixture design`
- Residual uncertainty: `canonical runtime graph snapshot, read-set completeness, dynamic invalidation, capability matching and distributed snapshot/termination adapters remain unproven`

## Architectural Characteristics And Tradeoffs

| Characteristic  | Benefit                                                       | Cost/risk                                     | Selected balance                                       |
| --------------- | ------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------ |
| correctness     | SCC, typed edges and current revision prevent false readiness | graph construction can omit real dependencies | fail closed on unknown owner/type/revision             |
| consistency     | one snapshot binds every derived projection                   | snapshot coordination adds latency            | use bounded snapshot before material decisions         |
| throughput      | conflict waves and matching expose safe concurrency           | heuristics can be suboptimal                  | deterministic proposal plus ordinary admission         |
| reliability     | component replan and causal termination reduce stranded work  | more event/receipt state                      | require convergence for completion                     |
| observability   | provenance and reduced UI graphs explain decisions            | reduction can hide direct causes              | retain full graph digest and drill-down                |
| maintainability | separate graph types keep algorithms testable                 | more schemas and vocabulary                   | shared identity, independent edge contracts            |
| performance     | incremental invalidation avoids full recomputation            | dynamic algorithms are harder to audit        | bounded full recompute first; measure before promotion |
| adaptability    | matching/constraint solver can evolve scheduling              | optimization may encode hidden priorities     | explicit policy and HITL own weights                   |
| privacy         | refs/digests permit graph analysis without prompt bodies      | less debugging content                        | raw content stays in authorized runtime                |

## Unknowns And Conflicts

- A missing edge is more dangerous than a conservative extra conflict edge.
- Hyperedge-to-pair expansion may be too large for broad shared resources; keep
  the resource cause and cap projection size.
- Duration, risk and priority weights can encode hidden policy or personnel
  scoring. No default weight grants acceptance or assignment preference.
- Incremental caches must be invalidated by node, edge, source packet and
  governing-contract revision. A cache hit is not freshness evidence.
- Exact coloring or global constraint optimization may cost more than the
  coordination it saves on small work graphs.
- Full Petri-net/state-space verification is not selected initially because
  reachable state count may grow rapidly; bounded lifecycle invariants and
  adversarial fixtures are the first line.

## Relationships

- `knowledge:source:network-control-plane-conflict-propagation-models`
- `knowledge:operation:worktree-multi-session-request-coordination`
- `knowledge:operation:event-driven-orchestration`
- [Work Coordination Graph Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)
- [Graph Coordination Operating Model Plan](../../../docs/plan/agent-operation/worktree-request-coordination/graph-coordination-operating-model-plan.md)

## Retrieval Cues

`work coordination graph`, `dependency DAG`, `conflict component`, `graph
coloring candidate waves`, `topological ready frontier`, `SCC deadlock`,
`capability matching`, `causal completion`, `provenance graph`, `critical path`,
`transitive reduction UI`, `incremental graph invalidation`.

## Invalidation And Refresh

Refresh when the request packet, plan DAG, runtime event model, candidate
capacity, provenance vocabulary, scheduler or graph projection contract
changes, or when observed false-negative/false-positive conflicts invalidate an
edge rule.

## Non-Authority Boundary

This analysis cannot mutate a plan or graph, dispatch a worker, assign
ownership, approve an objective, write a candidate, promote a checkout, accept
a contribution or declare convergence.

## Change History

- 2026-08-14: Added typed graph projections, algorithm selection, production
  lessons, complexity boundaries and initial worktree coordination mapping.
