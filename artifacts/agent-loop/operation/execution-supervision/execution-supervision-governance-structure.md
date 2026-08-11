# Execution Supervision Governance Structure

## Purpose

This operation package evaluates one materialized live-work snapshot and emits
a digest-bound report-only supervision decision. It does not discover or
control Orca directly and it stores no canonical runtime state.

## Artifact Layout

```text
artifacts/agent-loop/operation/execution-supervision/
  loop.yaml
  execution-supervision-governance-structure.md
  schemas/
    execution-supervision-snapshot.schema.json
    hitl-decision-packet.schema.json
  scripts/
    execution_supervision.py
    test_execution_supervision.py
    test_execution_supervision_schemas.cjs
  skill/execution-supervision-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/supervision-protocol.md
```

## Guaranteed Local References

- `artifacts/loop-architecture/package/execution-supervision-contract.md`
- `artifacts/loop-architecture/hooks/execution-supervision-review.md`
- `artifacts/loop-architecture/package/active-work-change-impact-contract.md`
- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
- `artifacts/loop-architecture/core/runtime-work-session-governance.md`
- `artifacts/loop-architecture/core/slice-delivery-observability-governance.md`

## Discovered Evidence

Repository ids, worktree and terminal refs, Run/Task/Dispatch ids, commits,
dirty paths, current owners, liveness observations, candidate states and HITL
decisions are run evidence. They are referenced by a snapshot and never
hard-coded into this reusable package.

## Role Separation

| Role                   | Owns                                  | Must not own                   |
| ---------------------- | ------------------------------------- | ------------------------------ |
| snapshot owner         | bounded fact/ref normalization        | approval, intervention         |
| evaluator              | deterministic findings and decision   | runtime/Git mutation           |
| validator              | schema, parity and adversarial review | source repair, gate resolution |
| coordinator            | routing to existing capability owners | product/security self-approval |
| human/capability owner | scoped HITL decision                  | safety-policy bypass           |
| integration owner      | accepted-path integration             | scope widening                 |

## Workflow

### Phase 0 — Capture

Materialize one snapshot from existing evidence. Derive its snapshot and
assignment-set digests. Do not include raw sensitive payloads.

### Phase 1 — Evaluate

Validate shape and digests, then apply decision precedence: safety, HITL,
checkpoint, integration hold, warning and continue.

### Phase 2 — Route

Publish the report to the named coordinator or capability owner. The evaluator
does not execute the recommended action.

### Phase 3 — Verify

After an authorized action, capture a new snapshot and compare resulting facts.
Do not change the earlier report in place.

## Governance And Guardrails

- Current: `report_only`.
- Blocking decisions use a nonzero checker exit status.
- The checker uses only Python's standard library.
- Governance defines evidence shape, precedence and decision vocabulary;
  guardrails prohibit runtime, worker, Git, gate and filesystem effects.
- Runtime discovery and intervention adapters are deferred.
- Promotion requires independent acceptance, shadow trials and explicit
  governance approval.

## Validation

```sh
python3 -m unittest \
  artifacts/agent-loop/operation/execution-supervision/scripts/test_execution_supervision.py

node \
  artifacts/agent-loop/operation/execution-supervision/scripts/test_execution_supervision_schemas.cjs
```

## Reporting

Report primary decision, snapshot and assignment-set digests, stable reasons,
affected assignments/candidates/gates and required next action. Do not report
private reasoning, secrets or raw provider payloads.
