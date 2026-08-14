# Phase 2 — Shadow Replay And Adversarial Evaluation

Document role: `phase_execution_contract`.

Durable outcome: `completed-for-consumer-scope`; four sanitized snapshot cases pass.
Real-history labels and runtime event replay remain unavailable and are recorded in
the [solution ledger](../../../../report/worktree-request-coordination/solution.md).

## Entry Gate

- Phase 1 exact candidate passes its completion contract.
- The replay consumes only the closed graph snapshot schema and sanitized fixture
  metadata.
- No source prompt, transcript, private reasoning, credential, model score or
  mutable runtime selector is present.

## Owned Scope

- add a deterministic shadow-suite fixture format and replay CLI;
- cover disjoint work, transitive conflict components, precedence and propagation
  cycles, stale target/contract evidence, capacity bounds and non-converged
  completion;
- compare expected safety properties with analyzer output;
- emit a report-only receipt with per-case result and aggregate counts;
- keep generated ad hoc replay output outside tracked source.

## Evaluation Rules

- safety corpus: zero known conflict false negatives, stale overwrites and false
  completions;
- determinism: equivalent snapshots and permutations produce the same semantic
  result and graph digest;
- advisory quality: false positives, wave count and utilization are observations,
  not status or worker-ranking authority;
- performance: record graph construction and analysis separately before setting
  a latency threshold; full recomputation remains selected initially;
- unavailable or incomplete evidence is an explicit closed result.

## Completion Contract

- every committed replay case passes its exact expectation;
- at least one adversarial case proves each fail-closed boundary;
- replay output is deterministic and contains no authority effect;
- the solution ledger records limits of the fixture corpus and does not claim
  production false-negative rates.

## Validation

```sh
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/work_coordination_shadow_replay.py \
  --input artifacts/agent-loop/operation/active-work-change-impact/fixtures/work-coordination-graph/shadow-suite.json \
  --format json
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/active-work-change-impact/scripts \
  -p 'test_*.py'
git diff --check
```

## Retry, External Blocker And Rollback

One changed-fixture or replay-logic correction is allowed. Never rewrite expected
results merely to match implementation output; resolve the contract or classify the
scenario as an explicit unknown. Missing real Orca/Codex history is not replaced by
fabricated production evidence: retain synthetic fixtures and record the external
evidence gap. Rollback removes the replay runner and fixtures without changing the
Phase 1 kernel.

## Successor And Evidence

The successor is Phase 3. Evidence includes the exact suite digest, per-case result,
aggregate finding codes and focused test output.
