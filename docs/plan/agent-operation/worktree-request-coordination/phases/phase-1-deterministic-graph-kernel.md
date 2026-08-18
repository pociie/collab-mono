# Phase 1 — Deterministic Graph Kernel

Document role: `phase_execution_contract`.

Durable outcome: `completed-for-consumer-scope`; exact implementation and validation
evidence is recorded in the
[solution ledger](../../../../report/worktree-request-coordination/solution.md).

## Entry Gate

- The roadmap selects this exact phase document.
- Worktree settlement permits exactly one writer for the owned dirty slice.
- The existing `worktree-request-coordination/v1` evaluator and graph contract
  are preserved as the compatibility baseline.
- No runtime, Git, Task, assignment, candidate or plan effect is in scope.

## Owned Scope

- add a closed `work-coordination-graph-poc/v1` snapshot schema;
- add a pure graph-analysis module for precedence, conflict, propagation and
  convergence projections;
- expose deterministic SCC, ready-frontier, typed reachability, conflict
  component and capacity-wave results;
- reuse the pure conflict projection from the existing request evaluator without
  changing its input or decision authority;
- add focused oracle, property and invalid-input tests;
- update operation metadata and operator documentation.

Capability matching, weighted scheduling, CP-SAT, incremental caches, UI,
private-overlay creation, write brokers and runtime enforcement are excluded.

## Hard Invariants

1. Unknown kinds, dangling endpoints, duplicate identities, forbidden self-loops,
   stale target/contract bindings and pairwise overflow fail closed.
2. A nontrivial precedence or propagation SCC closes scheduling proposals.
3. No declared conflict edge appears within a candidate wave.
4. Candidate-wave size never exceeds the bound.
5. Node, edge and input ordering does not change semantic output or digest.
6. Graph output has `authorityEffect: none` and `acceptedAsEvidence: false`.
7. Completion requires current work terminality, acknowledgements, obsolete-work
   withdrawal, effect settlement and intended/observed state convergence.

## Completion Contract

- schema and pure-kernel tests pass;
- existing request-coordination tests retain their decisions and projection
  semantics;
- the implementation emits explicit finding codes instead of inventing missing
  facts;
- package documentation names the POC and its non-authority boundary;
- no `agent-runtime` source or public surface changes.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/active-work-change-impact/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/operation/active-work-change-impact --strict
git diff --check
```

## Retry, Replan And Rollback

One correction retry is allowed for a changed schema, algorithm or compatibility
failure fingerprint. A repeated equivalent failure stops Phase 1 and routes to
roadmap replan. Rollback removes the additive schema/module/tests and restores the
embedded conflict implementation; it does not edit canonical runtime data.

## Successor And Evidence

The successor is Phase 2. Required evidence is the exact source diff, test output,
schema/package validation and a finding-free compatibility result. Phase status is
not inferred from this document or a worker completion message.
