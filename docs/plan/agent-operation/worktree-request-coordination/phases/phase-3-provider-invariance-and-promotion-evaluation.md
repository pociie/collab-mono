# Phase 3 — Provider Invariance And Promotion Evaluation

Document role: `phase_execution_contract`.

Durable outcome: `completed-for-consumer-scope` with disposition
`retain_report_only`.

## Entry Gate

- Phase 2 code, schemas and fixtures are exact and reproducible.
- The boundary has no production effect adapter.

## Owned Scope

Evaluate responsibility cohesion, DDD/context isolation, graph correctness,
provider invariance, tool failure behavior, privacy, authority, compatibility,
performance limits, recovery and evaluation validity as separate lenses.

## Hard Gates

- provider substitution with equal normalized facts preserves the graph result;
- observation permutation preserves semantic and evidence results;
- unavailable/digest/raw-field failures stop before graph evaluation;
- tool success cannot override graph drift/cycle/convergence rejection;
- existing graph, shadow and request tests remain passing;
- no runtime activation or independent acceptance is claimed.

## Disposition

Select `retain_report_only`. The POC demonstrates boundary mechanics and
provider invariance for the represented cases, but production adapter manifests,
complete-or-unknown fact collection, unavailable/degraded/retry contract suites,
sanitized real-history replay and independent validation remain missing.

## Validation

```sh
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/test_work_coordination_graph.py
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/test_work_coordination_tool_boundary.py
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/test_worktree_request_coordination.py
node governance/documentation/artifact-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

## Retry, Stop And Successor

One correction retry is allowed per changed validation fingerprint. A known
safety false negative, privacy leak, authority ambiguity or unchanged external
evidence gap stops promotion. There is no automatic successor; production
adapter work requires a new selected plan and independent owner acceptance.
