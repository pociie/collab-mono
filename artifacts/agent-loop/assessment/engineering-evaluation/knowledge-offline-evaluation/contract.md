# Knowledge Offline Gate Evaluation Contract

## Purpose

This package provides a sanitized, versioned, provider-neutral dataset for
evaluating source/corpus admission, retrieval outcome normalization, and
knowledge-context assessment before any runtime integration.

It does not call a provider, benchmark a product, build a corpus, grade model
answers, mutate domain code, promote a hard gate, or authorize execution.

## Required Case Families

- sufficient current source-backed context;
- no match without arbitrary fallback;
- unavailable retrieval distinct from no match;
- arbitrary-first-candidate rejection;
- keyword or tag derived authority rejection;
- portable-path/privacy rejection;
- retrieval score versus epistemic confidence separation;
- historical plan excluded from current context;
- stale or blocked-conflict handling;
- adapter-observation normalization equivalence.

Each case declares only synthetic mechanism-neutral signals, the expected
assessment status and next recommendation, and one exact rule revision. Model
or provider output cannot label itself.

## Evaluation Rules

The deterministic evaluator derives a result from case signals and compares it
with the frozen expected result. It also verifies that every required family is
present and that members of one normalization group produce the same normalized
claim-set digest and decision.

The result is multidimensional evidence. Dataset pass rate is not semantic
truth, authority, phase acceptance, or a deployment gate.

Closed-schema fields are rejected before semantic evaluation, and every nested
portable string, including reason codes, is scanned for private provider,
query, workspace, storage/index, local-path, and secret-shaped content.

## Check

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/knowledge-offline-evaluation/scripts/check_knowledge_offline_gate_evaluation.py \
  --input artifacts/agent-loop/assessment/engineering-evaluation/knowledge-offline-evaluation/examples/knowledge-offline-gate-evaluation.example.json \
  --strict
```

## Promotion Boundary

The dataset and checker begin report-only. A later repository rule may become
strict only after exact-dataset review, false-positive analysis, owner
acceptance, migration, waiver, and rollback evidence. Runtime adoption requires a
separate plan.
