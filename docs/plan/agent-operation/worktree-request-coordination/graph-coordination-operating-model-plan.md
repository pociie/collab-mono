# Graph Coordination Operating Model Plan

Status: `completed-for-consumer-scope`.

## Purpose

This one-phase plan adds graph-theoretic decision support to the existing
network control-plane and transactional worktree model. It separates dependency,
conflict, causality, capability, provenance and convergence graphs so one edge
type cannot silently acquire another type's semantics or authority.

Document role: `execution_plan`.

## Entry Gate And Evidence

- The network control-plane request-coordination candidate is the owned dirty
  predecessor and remains preserved.
- The physical running checkout still has one current writer.
- Primary evidence covers strongly connected components, topological ordering,
  transitive reduction, graph coloring complexity and heuristics, bipartite
  matching, causal ordering, distributed snapshots and termination detection.
- Owner/production evidence covers Bazel Skyframe, Git commit-graph, W3C PROV
  and OR-Tools constraint scheduling.
- External algorithms are decision inputs. Existing repository contracts and
  explicit human decisions remain authority.

Stop if another writer claims an owned path, target HEAD changes during a
write-sensitive check, or unrelated dirty mutation appears.

## Selected Architecture

1. Preserve canonical work, session, plan, objective, candidate and evidence
   records as sources; derive revision-bound graph projections instead of
   creating a second mutable orchestration ledger.
2. Use separate typed projections:
   - precedence DAG for readiness and critical-path evidence;
   - conflict hypergraph plus derived undirected graph for collision causes,
     connected replan components and candidate-wave proposals;
   - causal/propagation graph for freshness, loop and acknowledgement analysis;
   - capability bipartite graph for feasible assignment proposals;
   - provenance DAG for derivation and responsibility evidence;
   - state/convergence graph for legal transitions and terminal settlement.
3. Reject dependency, wait-for or propagation cycles through strongly connected
   component analysis before scheduling.
4. Compute a topological ready frontier only after the authoritative plan graph
   is proven acyclic. Rank critical-path nodes as scheduling evidence, not as a
   scope or acceptance decision.
5. Keep hyperedge causes for shared resources and generated producer groups.
   A pairwise conflict graph is only a scheduling projection.
6. Use connected components to determine the complete conflict/replan group.
   Use deterministic DSATUR-style coloring plus capacity chunking only to
   propose conflict-free candidate waves; re-run ordinary admission for every
   wave.
7. Use matching only when capability/authority evidence is current. A feasible
   worker-task edge or maximum matching never grants assignment authority.
8. Use transitive reduction only for UI compression. The canonical graph,
   reachability and hidden-edge digest remain available for audit.
9. Detect completion from causal acknowledgement and convergence/settlement
   evidence, never from an empty queue or worker silence.

## Owned Slice

- reusable graph-algorithm source analysis and knowledge index;
- provider-neutral graph coordination projection contract and registry entry;
- worktree multi-session knowledge and request-coordination contracts;
- report-only request-coordination evaluator graph analysis and tests;
- active-work operator guidance, problem/solution ledger and this plan;
- no source implementation under
  `apps/components/core-domain/agent-runtime`.

## Compatibility And Migration

The request input packet remains `worktree-request-coordination/v1`. The
evaluator adds derived `graphAnalysis` output only; it does not require a new
runtime input or mutate existing decisions. Consumers that ignore the new
field retain current behavior. Promotion to a required field needs a separately
versioned output contract and consumer migration.

## Acceptance Criteria

- every selected algorithm names its exact graph semantics, complexity role,
  authority boundary and invalidation condition;
- SCC/cycle, reachability, conflict component, wave, matching, provenance and
  convergence uses are distinguishable;
- the evaluator returns deterministic typed conflict edges, connected
  components and capacity-bounded conflict-free candidate-wave proposals;
- transitively connected conflicts affect the whole replan group;
- no heuristic output becomes execution, assignment, goal or acceptance
  authority;
- official-source claims and project mappings pass knowledge and link checks;
- unit/schema, loop package, loop architecture, formatting and repository
  fitness checks pass.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/active-work-change-impact/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/operation/active-work-change-impact --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  artifacts/loop-architecture/package/work-coordination-graph-contract.md
node governance/documentation/artifact-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

## Retry, Rollback And Completion

One correction retry is allowed for a checker, schema, knowledge or link
failure whose fingerprint changes. Repeated equivalent failure stops this slice
for replan. Rollback removes the additive graph contract/knowledge/plan and
reverts the derived evaluator output without changing runtime data. Completion
requires exact tests and fitness to pass, the report ledger to record residual
limits, and no claim of runtime activation or independent acceptance.
