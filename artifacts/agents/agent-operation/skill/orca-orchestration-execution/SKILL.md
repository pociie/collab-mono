---
name: orca-orchestration-execution
description: Use after six-mode routing when an admitted finite engineering DAG must be materialized, supervised, or capability-probed on Orca-managed workers with exact Task acknowledgement, worker_done, Dispatch closure, terminal disposition, resource release, worktree isolation, and non-authority boundaries.
---

# Orca Orchestration Execution

Materialize one bounded provider-neutral DAG through the reviewed Orca pilot
adapter. Do not use this skill to decide whether work deserves orchestration.

## Preconditions

1. Resolve six-mode routing and preserve every missing/conflicting fact.
2. Freeze the logical nodes, dependencies, output contracts, fan-in owner,
   concurrency, retries, stop fingerprints and resource policy.
3. Resolve ownership, phase, capability, effect and instruction admission
   separately. For a first capability probe, bind the explicit bootstrap-pilot
   exception and do not call it production admission.
4. Verify exact worktree, HEAD/tree, write paths and settlement.
5. Validate the current external-tool context and pilot adapter manifest.
6. Evaluate a current `tool-adapter-qualification/v1` record through the
   `tool-surface-doctor` skill. Do not activate worker-backed execution unless
   every required stage for that target is verified. A bootstrap probe remains
   a separately admitted experiment and cannot use its own result as prior
   admission.
7. Load the installed version-matched `orca-cli` and `orchestration` owner
   guides immediately before constructing commands. Stop on version, schema or
   capability drift.

## Execution

1. Bind or create one Run for one admitted execution instance.
2. Create the complete Task and dependency inventory before worker placement.
   Reject cycles, missing fan-in, duplicate identities and overlapping writers.
3. Place workers only on ready Tasks and within the declared concurrency cap.
   Bind one Dispatch attempt to the exact Task, worker and instruction digest.
4. Treat transport acceptance and worker-side Task acknowledgement as separate
   evidence. Do not count an unacknowledged worker as executing the assignment.
5. Supervise through the owner-guide event/readback protocol. Route questions
   and replies to the exact Run consumer; do not use terminal text as the
   orchestration control plane.
6. Validate output delivery independently. Record one `worker_done` for one
   Dispatch, then observe Dispatch closure; neither proves project validation
   or acceptance.
7. Execute the named fan-in validator or integration owner after dependencies
   settle. Preserve rejected and unknown outputs.
8. Capture and validate required output before release. Verify the preserved
   archive separately; release success cannot repair missing evidence.
9. Release every terminal/resource or record explicit retention owner, reason
   and wake condition before another blocking wait or exit.
10. Reconcile runtime convergence and worktree settlement. Keep acceptance,
    source integration and PR delivery separate.

## Stop Rules

- Fail closed on missing gates, stale guides, target mismatch, capability
  probe failure, acknowledgement gap, uncertain provider outcome, missing
  output/fan-in, unclosed Dispatch or unsettled resource.
- Allow one retry only for a changed failure fingerprint. Replan on repetition.
- Do not replace the Orca DAG with raw terminal control, `git worktree`, a
  hosted subagent tree or a polling loop.
- Do not infer Git base, remote or PR target from Orca lineage.
- Do not grant commit, push, PR, merge, acceptance, phase transition or
  settlement authority.

## Evidence Boundary

Keep Run/Task/Dispatch/terminal handles, exact instructions, messages, raw
responses and mutable coordination state in `.collab/memory/**`. Publish only
sanitized source-namespaced evidence to `.collab/artifacts/**`; never publish
prompt bodies, transcripts, private reasoning, credentials, absolute paths or
replayable authority.

## References

Read [Supervised DAG Protocol](references/supervised-dag-protocol.md), the
generic [Tool Surface Doctor](../tool-surface-doctor/SKILL.md), the
project [Orca Orchestration Execution Adoption](../../../../../docs/reference/operations/orca-orchestration-execution-adoption.md)
procedure, [Execution Provenance Governance](../../../../agent-loop/observation/execution-supervision/execution-provenance-governance.md),
[Instruction Execution Admission](../../../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md),
[Runtime Operation Convergence](../../../../agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md),
and [Tool Adapter Contract](../../../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md).

## Output

Return exact graph and adapter refs, sanitized placement/acknowledgement/output/
completion/closure/disposition stage results, validation and convergence refs,
resource dispositions, gaps, retry fingerprint, and non-authority boundary.
