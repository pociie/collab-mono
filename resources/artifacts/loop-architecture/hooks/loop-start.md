# Loop Start Hook

## Purpose

Use this hook at the start of a loop action.
It prevents workers from relying on stale conversation memory or loading every available document.

## Checkpoint

1. Identify the loop package or workstream.
2. Read the package entry document when a context package is involved.
3. Read common loop architecture only as needed.
4. Classify the request:
   - status audit;
   - next-slice planning;
   - slice execution;
   - document update;
   - validation or evidence review;
   - skill improvement;
   - lifecycle transition;
   - model-change pause.
5. Select the minimal skill set.
6. Identify validation before editing.

## Script Support

Recommended report-only checks:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
```

## Stop Conditions

Stop and audit before editing when:

- no loop package can be identified;
- the current request conflicts with package guardrails;
- the package depends on missing guaranteed references;
- the change would alter public expectations without a model-change proposal.
