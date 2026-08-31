# Loop Phase Workflow Candidate V2 Compatibility Router

## Status

`loop-phase-workflow-candidate/v2` is superseded for current source and machine
consumers. This path remains only so historical plans, immutable evidence, and
bounded compatibility readers resolve to the replacement owners.

Do not author a new v2 candidate from this document.

## Replacement Composition

Use these narrow owners:

- inter-Loop functional composition:
  [Workflow Specification](../../workflows/spec/README.md);
- one primary Loop's phase-level reference composition:
  [Phase Workflow Composition Contract](./phase-workflow-composition/contract.md);
- phase plan/output/check/invalidation realization:
  [Harness Phase Contract](../../agent-loop/work/issue-worktree-orchestration/harness-phase/contract.md);
- Loop-local topology kernels and delivery adapter selection:
  [Workflow Pattern Registry Contract](../../agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/contract.md);
- Agent Architecture and role binding:
  [Agent Composition Governance](../../agents/spec/agent-composition-governance.md);
- Gate meaning and exact binding:
  [Engineering Gate Contract](../../agent-loop/assessment/engineering-gate/contract.md);
- execution provenance and admission:
  [Work Execution Binding Contract](../../agent-loop/work/issue-worktree-orchestration/work-execution-binding/contract.md)
  and
  [Instruction Execution Admission Contract](../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md);
- runtime evidence, delivery, and convergence:
  [Runtime Artifact Bundle Contract](../../agent-loop/spec/runtime-artifact-bundle/contract.md),
  [Slice Delivery And Observability Governance](../../agent-loop/work/session-slice-delivery/slice-delivery-observability-governance.md),
  and
  [Runtime Operation Convergence Contract](../../agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md).

The current canonical machine identity is
`phase-workflow-composition/v1`. It references these owners and does not copy
their role, Hook, Skill, Tool, validation, configuration, or lifecycle bodies.

## V2 Compatibility Boundary

- Historical content may retain `loop-phase-workflow-candidate/v2` and its
  original digest.
- Current adapters must declare `phase-workflow-composition/v1` when accepting
  new input.
- A v2 record is not silently treated as v1. Migration must resolve every
  replacement ref and validate the v1 manifest.
- No v2 field grants runtime execution, tool capability, source ownership,
  authority, approval, acceptance, delivery, or settlement.
- Mutable assignments and runtime handles remain under `.collab/memory`; this
  compatibility path never owns a canonical runtime root.

## Validation

Validate the replacement example and negative cases with:

```sh
python3 artifacts/workflows/spec/phase-workflow-composition/scripts/check_phase_workflow_composition.py
python3 artifacts/workflows/spec/phase-workflow-composition/scripts/test_phase_workflow_composition.py
```

Passing is report-only and has authority effect `none`.
