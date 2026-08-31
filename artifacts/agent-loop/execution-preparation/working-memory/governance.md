# Working Memory Governance

## Ownership

This Loop owns an objective-scoped metadata binding to working, episodic,
semantic, procedural, and recovery memory. The active runtime root remains
`.collab/memory` in its source worktree. Archives, shared projections, source
knowledge, and immutable evidence remain separate owners.

The Loop must not copy private memory into reusable source, merge peer memory
namespaces, activate an archive as a runtime root, or infer completion from
file, Git, Orca, terminal, or card state.

## Decision Order

1. Bind objective revision, source namespace, session cursor, sensitivity, and
   required memory classes.
2. Inventory metadata before reading or materializing content.
3. Preserve source namespaces, collisions, divergent variants, and stability.
4. Bind checkpoints, retention, expiry, invalidation, and recovery refs.
5. Independently evaluate privacy, namespace, class, and retention boundaries.
6. Emit a metadata-only binding or a typed held or unavailable result.

## Guardrails

- The active root, ignored archive, shared projection, and knowledge store are
  never interchangeable.
- Secret, transcript, private-reasoning, and personal-data candidates fail
  closed for tracked publication or unreviewed materialization.
- Selection is explicit and digest-bound; newest or largest is not authority.
- A session, checkpoint, handoff, acceptance, and settlement remain separate.
- Objective, cursor, namespace, sensitivity, or retention changes invalidate
  the binding.

The functional policy, operating Skill, Gate, requirement, and `loop.yaml` in
this unit are the complete native owner set for this responsibility.

## Validation

The `working-memory-binding/v1` digest is SHA-256 over canonical compact JSON
with sorted keys and the top-level `digest` field omitted. Validate a binding
before another Workflow node consumes it:

```sh
python3 artifacts/agent-loop/execution-preparation/working-memory/scripts/check_working_memory_binding.py \
  artifacts/agent-loop/execution-preparation/working-memory/examples/working-memory-binding.example.json --pretty
```

The older workspace-memory manifest checker remains the metadata inventory and
cross-worktree collision boundary. It does not validate this Loop's output
binding.
