# Workspace Memory Operation Governance

## Purpose

This document governs discovery, comparison, preservation, selection,
publication, and retirement of `.collab/memory` evidence across worktrees. It
specializes Runtime Work Session Governance and Worktree Lifecycle Governance
without changing the canonical runtime schema or granting archive artifacts
runtime authority.

## Canonical And Preservation Roots

Use exactly two distinct local roles:

- `<worktree>/.collab/memory` is the canonical active runtime root for that
  worktree.
- `<task-root>/.collab/archive/worktree-memory/<capture-id>` is an ignored,
  local, non-authoritative preservation root.

One repository-visible projection role is also available:

- `<worktree>/.collab/memory/shared/<source-namespace>/**` is a tracked,
  sanitized, portable, non-authoritative publication projection.

The preservation root is never searched as a runtime fallback. A collector
must reject a destination equal to, inside, or resolving through the active
`.collab/memory` root. A runtime must not discover, import, mirror, or select an
archive as a second source of truth.

Tracked reports, knowledge, and `memory/shared/**` projections contain only
sanitized metadata and reusable claims. Raw classified evidence belongs in an
approved content store or a reviewed local archive, never
`artifacts/knowledge/**`, `docs/**`, `memory/shared/**`, or another tracked
path.

## Separate State Axes

Every operation keeps these axes independent:

| Axis                  | Required observation                                           | Non-authority warning                                |
| --------------------- | -------------------------------------------------------------- | ---------------------------------------------------- |
| workspace/worktree    | source id, path class, Orca id, parent, status                 | lineage/status do not select the Git base or session |
| Git                   | repository id, HEAD, tree, branch/detached, dirty/reachability | clean/merged do not prove runtime completion         |
| runtime session       | canonical session, run, assignment, event position             | projection files do not mutate facts                 |
| Codex execution       | run/session ref, instruction sources, handoff ref              | conversation context does not transfer claims        |
| control plane         | terminal, card, comment, automation refs                       | working/done is observation only                     |
| memory source         | root, files, digests, stability, classification                | newest/largest file is not authoritative             |
| archive               | capture id, namespace, materialization and retention state     | archive is not a recovery anchor by itself           |
| contribution/delivery | commit, validation, PR, integration, acceptance                | commit/PR state does not close the session           |
| external effect       | request, receipt, reconciliation                               | unknown outcomes fence retry and retirement          |

## Operation States

### Inventory state

`observed`, `incomplete`, `volatile`, or `rejected`.

### Materialization state

`metadata_only`, `materialized`, `partially_materialized`, `blocked_sensitive`,
or `failed`.

### Collision state

`unique`, `duplicate_digest`, or `divergent_digest`.

### Selection state

`unselected`, `candidate`, `accepted_for_handoff`,
`accepted_for_recovery`, `accepted_for_publication`, or `rejected`.

### Settlement state

`retained`, `superseded`, `retirement_pending`, `retired`, or `unknown`.

No state in one family implies a state in another family.

## Inventory Contract

An inventory records:

- schema kind/version, capture id/time, repository identity, collector version,
  and requested mode;
- task-root identity and destination class without requiring tracked absolute
  paths;
- one source record per worktree with source id, provider refs, path class,
  full HEAD, actual branch/detached state, lifecycle observations, and memory
  root presence;
- one file record per regular source file with safe relative path, SHA-256,
  byte size, media kind, stability, and sensitivity finding codes;
- collision groups with every source/digest variant;
- bounded findings, limitations, and summary counts;
- materialization receipts when bytes were copied.

The checker is provider-neutral and validates a supplied record. A collector
or Orca/Git adapter performs live observation separately.

## Sensitive Content

The collector never emits matched values. Classify at least:

- `restricted_secret_candidate`: high-confidence credential/replayable-grant
  key or value pattern;
- `sensitive_marker`: broad field/path marker requiring review;
- `raw_transcript_candidate`: conversation or unredacted tool-log shape;
- `private_reasoning_candidate`: hidden or chain-of-thought-like retention;
- `safe_metadata`: no current candidate finding.

Metadata-only inventory may record codes and affected source/path refs. Byte
materialization fails closed on restricted candidates unless a separately
accepted classified-store policy handles them. A command-line flag is not a
substitute for authority.

## Snapshot Contract

Materialization follows this order:

1. freeze task root, destination, source inventory, and sensitivity policy;
2. verify destination is new, ignored, local, and outside every active memory
   root;
3. reject absolute/traversing paths and source symlinks;
4. hash each source before copy;
5. copy to `sources/<source-id>/memory/<relative-path>` without overwrite;
6. hash the copy and re-hash the source;
7. record `stable` only when all three digests match;
8. emit the manifest atomically after all receipts are known;
9. never activate, import, or delete a source as a side effect.

If a source changes, retain the captured variant as `volatile` only when the
accepted policy permits partial materialization; otherwise fail the capture.
Never silently recopy until one attempt happens to match.

## Collision And Comparison Rules

Group files by normalized relative path. One occurrence is `unique`. Several
occurrences with one digest are `duplicate_digest`. Several digests are
`divergent_digest` and preserve every variant.

Comparison may also report branch reachability, lifecycle mismatch, and stale
observation, but must not rank or choose variants automatically. Content-aware
merge is a separate recovery or knowledge-publication task with explicit
ownership.

## Selection And Recovery Boundary

An archive source becomes a candidate only. An accepted selection names:

- exact source, session, checkpoint/event position, and archive digest refs;
- recovery mode or handoff contract;
- current worktree HEAD/dirty digest and target anchor;
- ownership/claim disposition;
- invalidated validation and revalidation;
- authority decision, expiry, and changed-precondition behavior.

Resume, restore, or fork proceeds only through Session Handoff/Resume or
Checkpoint Recovery. Copying snapshot files into `.collab/memory` is forbidden.

## Publication Boundary

Publish reusable material by extracting claims, sources, confidence,
applicability, limitations, retrieval cues, refresh triggers, and
non-authority scope. Do not publish raw prompts, transcripts, private
reasoning, secret candidates, full environment dumps, machine-specific paths,
or provider handles that are not necessary to understand the claim.

Repository-local workspace memory publication uses only
`.collab/memory/shared/<source-namespace>/**`. It requires metadata-only
inventory, stable source digests, no restricted candidate, explicit source
namespace preservation, and repository fitness. Publication never copies a
peer root into the active runtime namespace and never grants assignment,
approval, recovery, completion, or runtime authority.

## Retirement

- An archive capture is retained while it is the only recovery evidence, has
  unresolved sensitivity, or is referenced by an active decision.
- Retirement requires exact capture id/path, successor or no-need evidence,
  content classification, and an explicit local effect receipt.
- Worktree retirement separately requires Worktree Settlement.
- Branch cleanup separately requires Branch Operation Governance.
- Canonical history is never deleted or rewritten by archive retirement.

## Report-Only Adoption

The v1 contract, schema, checker, collector, and hook are report-only. Promote
a finding only after it has an owner, known violations, false-positive review,
migration and recovery paths, and accepted enforcement placement. Runtime
schema adoption is a separate guarded phase.

## References

- [Runtime Work Session Governance](./runtime-work-session-governance.md)
- [Worktree Lifecycle Governance](./worktree-lifecycle-governance.md)
- [Work History, Checkpoint, And Recovery Contract](../package/work-history-checkpoint-recovery-contract.md)
- [Session Handoff And Resume Contract](../package/session-handoff-resume-contract.md)
- [Workspace Memory Operation Contract](../package/workspace-memory-operation-contract/README.md)
- [Workspace Memory Operation Hook](../hooks/workspace-memory-operation.md)
