# Harness Phase Contract

Use this reusable work-loop capability to plan and observe one multi-agent execution phase at a time.
It keeps selected plan contracts separate from mutable Run observations and
produces report-only decisions for progression, retry suppression, HITL, and
worker settlement.

## Start Here

1. Read the [governance structure](./harness-phase-contract-governance-structure.md).
2. Apply the [phase operation protocol](./references/phase-operation-protocol.md).
3. Create each executable phase from the
   [phase execution plan template](./templates/phase-execution-plan.md).
4. Validate the active or completed roadmap and phase documents with
   [check_phase_plan_documents.py](./scripts/check_phase_plan_documents.py).
5. For a v2 phase, bind the plan to a
   [phase-realization manifest](./schemas/phase-realization-manifest.schema.json)
   and validate outputs, checker/runtime bindings, seven independent
   completion axes, and digest invalidation with
   [check_phase_realization_manifest.py](./scripts/check_phase_realization_manifest.py).
6. Project exact phase/revision Tasks and worker resources with
   [phase_runtime_projection.py](./scripts/phase_runtime_projection.py).
7. Build a digest-bound snapshot, classify it with
   [phase_operation_decision.py](./scripts/phase_operation_decision.py), and
   validate a proposed transition with
   [phase_transition_record_report.py](./scripts/phase_transition_record_report.py).
8. Before retaining or publishing phase evidence, bind the decision-authorized,
   exact-candidate-validated
   [runtime evidence policy](./references/phase-runtime-evidence-policy.md) and
   validate its packet with
   [check_phase_runtime_evidence_policy.py](./scripts/check_phase_runtime_evidence_policy.py).

New transition decisions use the
[v2 transition schema](./schemas/phase-transition-record-v2.schema.json), which
binds HITL disposition and decision references. The
[v1 schema](./schemas/phase-transition-record.schema.json) is retained only so
immutable historical evidence remains reviewable.

## Plan Realization Boundary

The v2 phase template adds a `phase-realization-manifest/v1`. The manifest is a
small machine-readable projection of the authored plan, not a second plan and
not mutable run state. It binds only exact plan/phase digests, write scope,
runtime and dependency policy, invalidating inputs, required outputs, checker
registry IDs, seven completion axes, and the maximum claim the phase may make.

`materialized_only` outputs require actual bytes at the declared location.
`typed_disposition` outputs may preserve a declared deferment, unavailability,
or exclusion when the plan permits it. Those dispositions remain distinct from
semantic approval, implementation realization, validation acceptance, runtime
observation, integration, and adoption. A passing manifest checker validates
the projection and current repository bindings only; it cannot complete or
advance the phase.

## Authority Boundary

The schemas and scripts are deterministic, report-only evidence. They do not
create, retry, stop, acknowledge, or release Tasks or workers; mutate Runs,
worktrees, or Git; or promote themselves into hard gates. A human decision is
required where the phase contract says so, and any such transition decision is
bound to the current plan, phase revision, and snapshot evidence.

Mutable attempts, workers, heartbeats, retry counts, fingerprints, release
state, decisions, and HITL wait state belong under the owning Run's
`.collab/memory` namespace. Do not copy live Run output into this reusable source.
SQLite retains append-only metadata and receipts, approved artifact storage
retains classified content bytes, and tracked knowledge surfaces accept only
sanitized summaries. The report-only policy does not perform collection,
access, expiry, deletion, legal hold, publication, migration, or activation.

## Validation

Run the capability regressions and plan lifecycle checker:

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_phase_operation_decision.py
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_phase_runtime_projection.py
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_phase_transition_record_report.py
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_phase_plan_documents.py
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_check_phase_runtime_evidence_policy.py
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_check_phase_realization_manifest.py
node artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/test_phase_operation_schemas.cjs
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_runtime_evidence_policy.py \
  --input artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/examples/phase-runtime-evidence-policy.example.json \
  --strict
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_realization_manifest.py \
  --input artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/examples/phase-realization-manifest.example.json \
  --pretty
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_plan_documents.py docs/plan/harness/phase-transition-stabilization
```
