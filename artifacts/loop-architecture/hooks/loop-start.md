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
6. When the request may edit files, classify the source-control mode from
   [Source Control Governance](../core/source-control-governance.md).
7. When the request may create commits, push, or open a pull request, identify
   the branch operation contract from
   [Branch Operation Governance](../core/branch-operation-governance.md).
8. Identify validation before editing.
9. For a declared phase, perform one minimal entry pass over only the current
   phase, exact work order/profile, owner boundary, Git state, and focused
   validation. Return `execute_now`, `ask_human`, or `blocked`.
10. If information that changes behavior, scope, compatibility, authority,
    acceptance, or successor selection is missing, ask the user. Do not create
    discovery assignments or new planning documents to infer it.

## Script Support

Recommended report-only checks:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
python3 artifacts/loop-architecture/scripts/check_git_operation.py --base origin/main --format markdown
```

## Stop Conditions

Stop and audit before editing when:

- no loop package can be identified;
- the current request conflicts with package guardrails;
- the package depends on missing guaranteed references;
- unrelated dirty checkout changes would be mixed into the slice;
- branch scope, base branch, PR target, or published-branch update policy cannot
  be stated for delivery work;
- the change would alter public expectations without a model-change proposal.
