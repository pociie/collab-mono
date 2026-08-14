# Workspace Memory Operation: Solution And Applied Improvements

## Outcome

The repository now has an explicit workspace-memory responsibility that keeps
active runtime state, cross-worktree preservation, recovery selection, and
knowledge publication separate. The first report-only implementation has been
executed against the current local worktree set and produced a validated,
namespaced ignored capture without changing any active `.collab/memory` root.

## Responsibility Model

| Surface                                        | Responsibility                                                | Authority                                                |
| ---------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------- |
| `.collab/memory`                               | active worktree runtime ledger/projections                    | canonical only through accepted runtime ports and schema |
| `.collab/archive/worktree-memory/<capture-id>` | local source-namespaced preservation                          | evidence only; never a runtime fallback                  |
| manifest                                       | identities, Git refs, digests, classifications, copy receipts | canonical for one capture attempt only                   |
| handoff/recovery anchor                        | selected resumable context and claims                         | accepted runtime/coordinator decision                    |
| `docs/report/**`                               | sanitized current diagnosis                                   | historical report, not mutable phase state               |
| `artifacts/knowledge/**`                       | reusable claims and operating knowledge                       | decision support, not mutation authority                 |
| `AGENTS.md`                                    | concise future-run routing                                    | instruction discovery, not runtime state                 |

## Applied Improvements

### Evidence-backed knowledge

Added `knowledge:operation:agentic-workspace-runtime-memory` with claims,
primary OpenAI/Git sources, local Orca/runtime sources, multiple operational
perspectives, limitations, failure modes, retrieval cues, and refresh rules.

### Normative governance and hook

Added Workspace Memory Operation Governance and a hook implementing:

```text
inventory
  -> sensitivity and collision classification
  -> optional namespaced preservation
  -> explicit selection
  -> accepted handoff/recovery or sanitized publication
  -> independent archive/worktree/session/delivery settlement
```

The contract forbids alternate active roots, flattened copies, automatic
variant choice, tracked raw archives, and lifecycle inference.

### Versioned machine-readable contract

Added `workspace-memory-manifest/v1`, JSON Schema, example, deterministic
checker, live Git worktree collector, and focused tests. The tools:

- inspect every Git worktree, including those without memory roots;
- sanitize worktree path refs in the manifest;
- record full Git HEAD and actual branch/detached state;
- hash regular files before and after observation;
- reject symlinks and unreadable sources;
- report finding codes without matched values;
- derive collision groups and verify their completeness;
- reject path traversal and raw-content fields;
- fail before capture on high-confidence restricted candidates;
- copy to source namespaces, verify before/copy/after digests, and refuse
  overwrite;
- write the final capture atomically and never touch the active root.

### Current local preservation

Executed capture `baseline-2026-08-14` in the dedicated task worktree:

- local path class:
  `.collab/archive/worktree-memory/baseline-2026-08-14`;
- 55 worktree records;
- 25 canonical memory roots;
- 248 copied files and 850,905 source bytes;
- eight divergent path groups with every variant preserved;
- 27 broad candidate files and zero restricted candidates;
- 248 stable before/copy/after receipts;
- manifest checker: zero errors and zero warnings;
- archive size on disk: approximately 1.5 MiB including namespaced directory
  and manifest overhead.

The archive remains ignored and local. It was not committed, imported,
activated, merged, or used to declare any work complete.

### Future-run routing

Root `AGENTS.md` now routes cross-worktree memory discovery, collection,
comparison, archive, selection, resume, and retirement through this contract.
Because Codex rebuilds its AGENTS.md instruction chain at the start of a run,
future tasks can rediscover the rule without relying on this conversation.

## Safe Operating Procedure

1. Select the task-root worktree and run source-control/worktree preflight.
2. Run the workspace-memory hook in metadata-only mode.
3. Validate the manifest and review restricted/symlink/volatility findings.
4. If preservation is required, create one new ignored capture under the task
   root; never choose an existing directory.
5. Compare variants by source and digest; do not choose by timestamp.
6. For resume, name one session and recovery anchor and use the accepted
   handoff/recovery contract.
7. For publication, extract sanitized claims and apply knowledge publication.
8. Settle archive, worktree, contribution, session, external effects, and
   delivery separately.

## Deferred Work

Runtime schema and adapter adoption are deliberately deferred to Phase 2. The
current local roots contain no observed database file, and existing governance
requires schema versioning, migration, projection rebuild, and parity evidence
before new managed fact families are claimed. Phase 1 therefore adds no
`session.db` table, runtime adapter, projection writer, or automatic import.

Hard-gate enforcement is deferred to Phase 3 until shadow findings have an
owner, known violations, false-positive review, recovery path, and acceptance.

## Validation Evidence

At implementation checkpoint:

- focused tests: 12 passed;
- example manifest: zero errors/warnings;
- Python compile check: passed;
- live metadata manifest: zero errors/warnings;
- live materialized manifest: zero errors/warnings;
- archive file count: 248 source files.

Delivery validation added these results:

- loop architecture, registry, and artifact-link checks: passed with zero
  findings;
- artifact and reference knowledge fitness: passed;
- central `npm run fitness`: passed;
- targeted formatting for every changed tracked document/JSON file: passed;
- full repository format check: not a clean gate; it reported 2,134 files
  across pre-existing generated `.collab.artifact/**`, legacy plans and source
  files, plus this intentionally unformatted ignored raw capture; no changed
  tracked file failed the targeted check;
- `npm run typecheck`: reached the repository compiler after temporary
  dependency setup, then retained existing missing generated Prisma clients and
  unresolved workspace-package build outputs in untouched TypeScript paths.
  This slice changes no TypeScript, workspace reference, or generated client.

## Residual Risks

- Local worktree/memory counts will drift after the observation time.
- Broad sensitivity candidates still require contextual review before any
  external transfer, even though none matched the restricted-value rule.
- A stable byte capture does not prove canonical session completeness.
- Archive retention has no automatic expiry; retirement remains an explicit
  local operation.
- Phase 2 runtime adoption remains blocked until its independent guarded plan
  and schema authority are accepted.

## Completion Boundary

This solution completes the Phase 1 report-only baseline. It does not claim
the roadmap, runtime migration, worktree cleanup, branch integration, or
historical session reconciliation is complete.
