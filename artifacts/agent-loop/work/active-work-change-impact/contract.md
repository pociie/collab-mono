# Work Objective Change Contract

## Purpose

This package operates an accepted objective or plan revision from Active Work
Change Impact Review against every affected current work target. It consumes a
provider-neutral Work Change Propagation decision: runtime owners accept the
exact semantic and impact decision, apply the selected disposition, verify the
result, and join it to the accepted outcome before dependent work resumes.

It does not decide user intent, mutate a Task graph, pause a worker, transfer a
claim, edit a plan, change Git, or authorize an external effect.

## Record Kind

The canonical envelope kind is `work-objective-change/v2`.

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
   accepted impact review, human decision when required, target HEAD, and the
   receiver-understanding alignment decision for every target.
2. Select affected assignments by path, semantic domain, dependency, contract,
   validation, contribution, or external-effect overlap.
3. Consume the exact `work-change-propagation-decision/v1`; preserve its
   propagation identity, affected work-item decisions, selected direct,
   structured, or HITL boundary, control surface, and runtime owner.
4. Bind each target to the exact
   `receiver-understanding-alignment-decision/v1`. Owner acceptance requires
   `aligned` or `aligned_with_qualifications` and the acceptance receipt must
   match both the semantic-resolution and alignment digests. A delivery or
   unqualified acknowledgement satisfies neither.
5. Resolve `propagation-continuation-decision/v1` before invoking the next
   operation. It qualifies the algorithm and input closure and may select
   bounded retry, refresh, fallback, effect reconciliation, fast failure, or
   receipt re-entry.
6. Operate one target without adding a fixed Agent Architecture or transport.
   A coordination plan and a Workflow ready frontier are optional control
   surfaces, not required message mechanisms.
7. Record owner acceptance, application, verification, and accepted-outcome
   join as four distinct successor-revision receipts. Transport observation is
   optional evidence and satisfies none of them.
8. Fence dependent continuation until every target has the exact current
   receipt chain and its selected work disposition is proven.
9. Preserve missing, stale, superseded, and duplicate receipts as evidence.

When a selected architecture requires structured coordination, its native
coordination contract may supply the selected `coordination_plan`; the Work
Objective Change contract does not select or require that architecture.

## Check

```sh
python3 artifacts/agent-loop/work/active-work-change-impact/scripts/check_work_objective_change.py \
  --input <envelope.json> --format markdown
```

The checker is report-only. `--strict` exits non-zero for warnings as well as
issues. It performs no message, orchestration, filesystem, Git, or provider
mutation.
