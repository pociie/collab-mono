# Work Objective Change Contract

## Purpose

This package carries an accepted objective or plan revision from Active Work
Change Impact Review to every affected assignment. It is a provider-neutral
A2A coordination envelope: transport adapters deliver it, assignment owners
acknowledge impact, and the coordinator proves convergence before dependent
fan-in resumes.

It does not decide user intent, mutate a Task graph, pause a worker, transfer a
claim, edit a plan, change Git, or authorize an external effect.

## Record Kind

The canonical envelope kind is `work-objective-change/v1`.

## Layout

```text
work-objective-change-contract/
  README.md
  schemas/work-objective-change.schema.json
  vocabularies/work-objective-change-vocabulary.json
  examples/fan-out-replan.example.json
  scripts/check_work_objective_change.py
  scripts/test_check_work_objective_change.py
```

## Protocol

1. Bind the envelope to one repository, objective, prior and next revision,
   accepted impact review, human decision when required, and target HEAD.
2. Select affected assignments by path, semantic domain, dependency, contract,
   validation, contribution, or external-effect overlap.
3. Emit one idempotent message per assignment. Provider adapter refs are opaque.
4. Record delivery separately from acknowledgement. Acknowledgement classifies
   the owner's lane and never supplies global authority.
5. Fence dependent fan-in until every required acknowledgement is current and
   its selected disposition has been applied through the owning lifecycle.
6. Preserve missing, stale, superseded, and duplicate receipts as evidence.

Architecture-specific propagation follows
`core/distributed-work-coordination-governance.md`.

## Check

```sh
python3 artifacts/loop-architecture/package/work-objective-change-contract/scripts/check_work_objective_change.py \
  --input <envelope.json> --format markdown
```

The checker is report-only. `--strict` exits non-zero for warnings as well as
issues. It performs no message, orchestration, filesystem, Git, or provider
mutation.
