---
name: evidence-validation-reuse-loop-operation
description: Use when a long-running, multi-phase, or multi-agent task repeatedly consumes overlapping source evidence or can safely reuse validation results through a shared baseline, per-run delta, role-scoped evidence views, validation impact graph, and exact passing receipts.
---

# Evidence And Validation Reuse Loop Operation

Prepare reusable evidence and validation state before the downstream loop.

## Core Rules

- Keep the downstream scope intact; reduce repeated discovery and validation.
- Build a content-addressed baseline and a separate per-run delta.
- Give each role an allowlisted projection of shared evidence.
- Derive impacted validations from changed paths and dependency edges.
- Treat every unknown, malformed, expired, failed, or mismatched receipt as a
  cache miss.
- Never put credentials or secret values in snapshots, keys, plans, or receipts.
- Do not create, infer, or directly write runtime-owned `.collab/memory`; use a
  resolved composition adapter for projection.

## Workflow

1. Discover the downstream loop, artifact root, run id, workspace revision,
   source inventory, role needs, and validation scope.
2. When the active plan has an explicit execution profile, run
   `prepare_loop_run.mjs` to resolve required/conditional loops and generate the
   report-only run preparation artifacts. Otherwise prepare a source config and
   run `build_shared_evidence.py` with an explicit output root.
3. Review the generated baseline, decision registry, per-role views, and delta.
4. Run `plan_validation_cache.py` with changed paths, validation scope map,
   cache root, and a run-owned plan output.
5. Execute only the plan entries marked `execute`. The script does not execute
   arbitrary commands.
6. Record each outcome with `record_validation_receipt.py`, supplying the same
   explicit validation cache root used by the planner.
7. Hand artifact references, hashes, impact reasons, cache decisions, gaps, and
   session projection status to the downstream loop.

The preparation wrapper never executes validation commands, spawns workers,
calls providers, or applies source changes.

## Fail Closed

- Reject paths outside the workspace root.
- Reject duplicate or missing evidence, role, decision, or validation ids.
- Reject validation dependency cycles.
- Bypass reuse for non-hermetic or `never` cache policies.
- Reuse only exact, unexpired `passed` receipts.
- Return new evidence to shared intake before widening a role view.

## References

- [Shared Evidence Protocol](./references/shared-evidence-protocol.md)
- [Validation Cache Protocol](./references/validation-cache-protocol.md)
- [Runtime Memory Integration](./references/runtime-memory-integration.md)
