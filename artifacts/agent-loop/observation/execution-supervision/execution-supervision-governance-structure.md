# Execution Supervision Governance Structure

## Purpose

This operation package evaluates one materialized live-work snapshot and emits
a digest-bound report-only supervision decision. It does not discover or
control Orca directly and it stores no canonical runtime state.

## Artifact Layout

```text
artifacts/agent-loop/observation/execution-supervision/
  loop.yaml
  execution-supervision-governance-structure.md
  schemas/
    execution-supervision-snapshot.schema.json
    hitl-decision-packet.schema.json
    orchestration-supervision-checkpoint.schema.json
    bottleneck-inspection-request.schema.json
    bottleneck-inspection-report.schema.json
  scripts/
    execution_supervision.py
    supervision_checkpoint.py
    test_execution_supervision.py
    test_supervision_checkpoint.py
    test_execution_supervision_schemas.cjs
  skill/execution-supervision-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/supervision-protocol.md
```

## Guaranteed Local References

- `artifacts/agent-loop/observation/execution-supervision/contract.md`
- `artifacts/agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md`
- `artifacts/agent-loop/work/active-work-change-impact/change-impact-contract.md`
- `artifacts/agent-loop/work/shared-worktree-coordination/contract.md`
- `artifacts/agent-loop/work/session-handoff-resume/runtime-work-session-governance.md`
- `artifacts/agent-loop/work/session-slice-delivery/slice-delivery-observability-governance.md`

## Discovered Evidence

Repository ids, worktree and terminal refs, Run/Task/Dispatch ids, commits,
dirty paths, current owners, liveness observations, candidate states and HITL
decisions are run evidence. They are referenced by a snapshot and never
hard-coded into this reusable package.

## Role Separation

| Role                   | Owns                                                        | Must not own                                 |
| ---------------------- | ----------------------------------------------------------- | -------------------------------------------- |
| snapshot owner         | bounded fact/ref normalization                              | approval, intervention                       |
| evaluator              | deterministic findings and decision                         | runtime/Git mutation                         |
| validator              | schema, parity and adversarial review                       | source repair, gate resolution               |
| coordinator            | event consumption and routing to existing capability owners | product/security self-approval               |
| bottleneck inspector   | one read-only fingerprint classification                    | worker, task, delivery, Git or gate mutation |
| human/capability owner | scoped HITL decision                                        | safety-policy bypass                         |
| integration owner      | accepted-path integration                                   | scope widening                               |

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

For an Orca-backed execution checkpoint, first route an unacknowledged
`worker_done`, `escalation`, or `question` Delivery. A timeout creates a new
immutable checkpoint only. The checkpoint router may recommend one inspector
after a stable repeated no-progress fingerprint, but duration alone, terminal
output, heartbeat freshness and a single timeout never activate it.

An inspector request is bound to one Run, assignment, Task, Dispatch, snapshot
digest and progress fingerprint. At most one inspector may be active per Run.
It may read canonical runtime facts and one bounded worker-output slice, then
emit a report; it may not write source, mutate Git or tasks, send terminal
input, stop workers, acknowledge coordinator Delivery, or resolve gates.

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
- The checkpoint router is deterministic and report-only. A composition
  adapter separately obtains canonical Orca facts and performs an explicitly
  authorized follow-up action.
- Promotion requires independent acceptance, shadow trials and explicit
  governance approval.

## Validation

```sh
python3 -m unittest \
  artifacts/agent-loop/observation/execution-supervision/scripts/test_execution_supervision.py

node \
  artifacts/agent-loop/observation/execution-supervision/scripts/test_execution_supervision_schemas.cjs
```

## Reporting

Report primary decision, snapshot and assignment-set digests, stable reasons,
affected assignments/candidates/gates and required next action. Do not report
private reasoning, secrets or raw provider payloads.
