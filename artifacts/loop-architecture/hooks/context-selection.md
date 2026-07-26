# Context Selection Hook

## Purpose

Use this hook to decide what context should be loaded for a loop action.
Context selection is part of the architecture: the worker's behavior depends on what is loaded, what is skipped, and what takes priority.

## Selection Order

1. Latest user request.
2. Context package entry document.
3. Common loop architecture documents.
4. Minimal relevant local skills.
5. Current source evidence.
6. Historical or supporting plans only when needed.

## Context Budget Rules

- Do not load every plan document by default.
- Do not treat historical status as current evidence.
- Do not load unrelated skills just because they exist in the package.
- Prefer direct package references over discovered external references.
- Keep common rules broad and context rules local.

## Propagation Rules

When a loop delegates work or spawns a subtask, propagate:

- loop purpose;
- selected package entry;
- applicable guardrails;
- validation expectations.

Do not propagate:

- unrelated plan history;
- stale task status;
- local implementation details not needed by the subtask;
- other agents' findings before synthesis when independent review matters.
