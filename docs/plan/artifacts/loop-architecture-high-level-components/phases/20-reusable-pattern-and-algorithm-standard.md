# Phase 20: Reusable Pattern And Algorithm Standard

## Objective

Define extensible native descriptor shapes under
`artifacts/loop-architecture/{patterns,algorithms}` without introducing a
central semantic catalog.

## Actions

1. define `architecture-pattern/v1` for routing, Workflow, and coordination;
2. define `architecture-algorithm/v1` for exact or bounded mechanisms;
3. require one descriptor per independently evolvable unit;
4. require explicit inputs, outputs, invariants, failure states, stop rules,
   realization boundary, and non-authority;
5. require each algorithm to own `implementation.py`, local input/output
   schemas, exact evaluation cases, and `tests/test_implementation.py`;
6. reject package implementation refs, live assignments, credentials,
   commands, private reasoning, nondeterministic clocks/randomness, and runtime
   handles.

## Exit Evidence

- family README, schemas, checkers, Python evaluator, negative fixtures, and
  per-unit tests exist;
- each unit is discoverable by filesystem structure and refs rather than a
  meaning-owning catalog.
