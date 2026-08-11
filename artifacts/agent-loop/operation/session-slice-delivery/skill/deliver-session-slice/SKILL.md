---
name: deliver-session-slice
description: Validate and deliver a completed execution slice as an architecture-compatible commit set, durable `.collab/memory` checkpoint, slice summary, and final observability report. Use when a pipeline, fan-out/fan-in, expert pool, generator-validator, supervisor, hierarchical delegation, quorum, nested, context-defined, or AI-inferred workflow finishes a bounded unit; when worker outputs need aggregation before commit; when Git and session evidence need recovery; or when all session work needs a metric-backed completion report.
---

# Deliver Session Slice

Deliver accepted work without assuming every agent architecture completes,
aggregates, commits, or recovers the same way.

## Workflow

1. Load the active session, slice, readiness, ownership, validation, Git, and
   selected workflow candidate evidence.
2. Resolve the session's composition and binding refs. Verify the coordinator
   mode, accepted contribution owners, validators, delegated subtree decisions,
   single integration owner and unresolved human gates.
3. Read [architecture compatibility](references/architecture-compatibility.md)
   and resolve every primary and nested pattern through the package registry or
   a complete extension adapter.
4. Stop delivery and return to pre-route resolution when a pattern layer lacks
   aggregation, authority, evidence, recovery, or metric semantics.
5. Apply [the delivery protocol](references/delivery-protocol.md) leaf to root.
   Preserve rejected, deferred, non-selected, dissenting, failed, and monitoring
   contributions.
6. Verify acceptance, validation, ownership claims, explicit stage paths,
   commit policy, and delivery authority.
7. Compare external execution completion with the canonical lifecycle ledger.
   On divergence, read
   [lifecycle ledger reconciliation](references/lifecycle-ledger-reconciliation.md),
   fence successors, and require the closed human recovery gate.
8. Record commit intent, create or reconcile the commit set, and publish the
   slice summary and post-slice session checkpoint. Do not commit when the
   selected policy or authority does not permit it.
9. When all criteria are terminal, apply
   [final reporting](references/final-reporting.md) and generate compatible
   metric rollups without letting metrics decide completion.

## Deterministic Check

Run:

```sh
python3 artifacts/agent-loop/operation/session-slice-delivery/skill/deliver-session-slice/scripts/check_delivery_architecture_compatibility.py
```

Use `--json` for structured output. The checker reports vocabulary, package,
registry, discovered `loop.yaml`, and context extension-registry coverage. Pass
`--extension-registry <path>` for a session-local inferred adapter set. It does
not select architecture, authorize commits, or mark a session complete.

For focused checker regression coverage, run the adjacent
`test_check_delivery_architecture_compatibility.py` script. Run
`test_delivery_schemas.cjs` to prove that partial inner aggregation cannot be
committed and unresolved or failed work cannot be reported as completed.
For an active completed slice record, the runtime composition must export a
canonical event snapshot and invoke the checker module with its trusted
canonical-ledger reader verifier. The verifier re-reads or authenticates the
reader binding, durable receipt, ledger digest, and latest event offset before
event refs become authoritative. `check_delivery_record.cjs <record.json>
--canonical-evidence <snapshot.json>` validates only the raw structure when run
as a standalone CLI and intentionally cannot clear a completion gate because it
has no trusted port binding. The checker fails closed when a completed lifecycle
or successor candidate has no trusted verifier. A blocked, incomplete record
may be checked without one, but cannot become a completion candidate.

## Required Output

Report:

- resolved pattern stack, adapter refs, and leaf-to-root adapter layers;
- accepted and non-delivered contributions;
- per-layer aggregation, outer delivery decision, and commit authority;
- communication, lane normalization, execution provenance, and recovery events;
- validation, ownership, stage-path, and reconciliation evidence;
- external/canonical lifecycle alignment, detected/outstanding facts, human
  decision owner/time, recovery attempt/idempotency, typed canonical events,
  projection, residual-gap, and successor-fence refs;
- commit set or closed `no_commit` outcome code;
- slice summary, metric snapshot, residual-risk codes, and next action;
- final report ref when the session is complete.

## Guardrails

- Do not treat role labels, worker completion, or shared-worktree access as
  commit authority.
- In `coordination_only` mode, do not let the orchestrator rewrite accepted
  contributions or create the integration commit.
- Do not flatten nested pattern failures or dissent into outer success.
- Do not stage paths outside the active slice and accepted claims.
- Do not fabricate missing worker, validation, commit, or metric evidence.
- Do not fabricate historical claim, transfer, release, handoff, or lifecycle
  facts from external completion evidence.
- Do not store a free-form Reason, chain-of-thought, hidden reasoning, or raw
  prompt in lifecycle records.
- Do not include transient session ids or exact current metrics in this skill.
