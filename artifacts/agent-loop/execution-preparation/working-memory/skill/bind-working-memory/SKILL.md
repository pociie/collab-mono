---
name: bind-working-memory
description: Build or validate an objective-scoped working-memory metadata binding. Use for workspace-memory inventory, checkpoint selection, handoff, recovery, retention, or privacy-bound memory preparation.
---

# Bind Working Memory

Read `../../governance.md`,
`../../requirements/working-memory.requirement.json`, and
`../../policy/working-memory-boundary.policy.json` before operating.

## Procedure

1. Freeze objective revision, worktree/source namespace, session cursor,
   sensitivity policy, and requested memory classes.
2. Start with metadata-only inventory. Preserve source IDs, safe relative
   paths, digests, stability, collisions, and divergent variants.
3. Keep working, episodic, semantic, procedural, and recovery memory refs
   distinct. Do not merge peer namespaces or import an archive.
4. Bind selected checkpoint, retention, expiry, invalidation, and recovery
   policy refs without embedding private content.
5. If local preservation is explicitly authorized, use a new ignored archive
   outside all active memory roots, never overwrite, and verify source/copy
   digests. Do not publish or activate it.
6. Freeze the metadata candidate and hand it to the independent validator and
   working-memory-boundary Gate.

Stop on volatile sources, unsafe paths, unresolved namespace ownership,
restricted content, missing cursor, or divergent selection without an owner
decision. This Skill grants no mutation, publication, recovery, completion, or
acceptance authority.
