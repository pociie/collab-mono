# Shared Document Publication Governance

## Purpose

This document defines reusable governance for publishing an agent-owned draft
into a shared source-controlled document. It separates private authoring from
shared-file mutation so several agents can collaborate without treating shared
worktree access, a message, or `cp` as write authority.

This contract governs source-controlled documents. Runtime facts and generated
views under `.collab/memory` remain governed by
[Runtime Work Session Governance](../../work/session-handoff-resume/runtime-work-session-governance.md) and must
be written through the accepted ledger and projection ports.

## Core Rules

- Each author writes only in its assignment-private workspace until handoff.
- A target document has one active write claim and one publication owner.
- Validators are read-only and cannot publish or commit.
- `cp` is a materialization step, not an atomic replacement or an authority
  grant.
- The publication owner copies into a temporary sibling of the target and uses
  same-filesystem rename for atomic visibility.
- An expected base digest prevents a later draft from silently overwriting a
  newer target revision.
- Handoff publication, handoff acceptance, claim acquisition, file replacement,
  validation, commit, and claim release are separate causal events.
- Source-controlled publication never makes a private workspace or a runtime
  projection canonical.

## Storage Boundary

Use three distinct surfaces:

| Surface                                                                                    | Responsibility                                                                                    | Mutation rule                                                                          |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| assignment-private workspace, for example `.collab/work/<session>/<assignment>/documents/` | editable drafts, local manifests, and local validation receipts                                   | writable only by the owning assignment; never canonical                                |
| `.collab/memory`                                                                           | canonical assignments, claims, document refs/digests, handoffs, decisions, and publication events | accepted ledger and projection ports only; projection files are never edited as an API |
| tracked `docs/**`, `artifacts/**`, or another accepted target                              | shared reusable document                                                                          | exact target claim plus accepted publication handoff                                   |

The private root is runtime-selected and may differ by tool or host. A loop may
declare a narrower root but must not place editable drafts inside a generated
`.collab/memory` projection. Private roots and temporary siblings stay
Git-ignored.

## Roles And Authority

| Role              | May do                                                                                                                   | Must not do                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| author            | create and revise a private draft; publish a digest-bound handoff                                                        | edit the shared target or infer acceptance      |
| validator         | validate the draft, target role, and proposed checks                                                                     | edit, publish, transfer claims, or commit       |
| publication owner | accept a validated handoff, acquire the target claim, materialize and atomically replace the target, run declared checks | rewrite rejected content or widen target paths  |
| commit owner      | stage accepted paths and create the declared commit                                                                      | infer content acceptance from worker completion |

One binding may hold publication and commit authority when the accepted
composition permits it. Content edits still return to the author through a new
revision; the publication owner is a no-content-edit integration role.

## Publication Intent

Freeze this compact intent before shared-file mutation:

```text
publicationId
documentId and documentRole
draftOwner and publicationOwner
draftRef and draftDigest
targetPath and expectedBaseDigest
validationRefs and validationCommands
claimRef, commitPolicy, and stopConditions
correlationId and causationId
```

The intent is a candidate until its handoff is accepted and the target claim is
acquired. A message carrying the intent does not activate it.

## Atomic Materialization Protocol

The publication owner performs these steps in order:

1. Verify handoff acceptance, owner binding, target path, claim availability,
   and the immutable draft digest.
2. Acquire the exact target claim. A multi-file publication acquires the whole
   declared bundle or none of it.
3. Recompute the target digest and compare it with `expectedBaseDigest`.
4. Reject symlink or path-resolution drift and verify the target stays inside
   the accepted source-controlled root.
5. Create a uniquely named temporary sibling inside the target directory.
6. Use `cp` to materialize the accepted draft into the temporary sibling,
   retaining or normalizing the declared file mode.
7. Compare the temporary sibling digest with `draftDigest` and run safe
   pre-publication checks that do not require the final path.
8. Rename the sibling over the target on the same filesystem.
9. Recompute the published digest, run target-path validation, and record the
   replacement and validation events.
10. Stage only the accepted target paths, create or reconcile the declared
    commit, record the commit ref, and release the claim.

Conceptual POSIX sequence:

```sh
target_dir="$(dirname "$target")"
temporary_path="$(mktemp "$target_dir/.document.publish.XXXXXX")"
cp "$draft" "$temporary_path"
# compare draft, temporary, and expected target digests; run declared checks
mv -f "$temporary_path" "$target"
```

Direct `cp "$draft" "$target"` is forbidden because readers can observe a
partial write. Rename provides atomic namespace visibility only when the
temporary file and target are on the same filesystem. A runtime that promises
power-loss durability must additionally sync the file and parent directory;
the documentation contract alone does not claim that guarantee.

## A2A And Handoff Contract

A publication handoff carries document and role ids, draft and target refs,
draft and expected-base digests, source and validation refs, source and target
assignments, correlation/causation ids, freshness, unresolved failures, next
action, and stop conditions.

Use distinct events:

```text
draft_materialized -> draft_validated -> handoff_published
  -> handoff_accepted -> target_claim_acquired -> target_base_revalidated
  -> target_sibling_materialized -> target_atomically_replaced
  -> post_publish_validated -> commit_created -> target_claim_released
```

Remote or cross-host authors publish an immutable artifact plus digest. The
publication owner materializes that artifact into its local private workspace
and then follows the same protocol; remote filesystem copy is not assumed.

## Compact And Full Preparation Paths

Use the compact path when there is one existing document role, one target or
one inseparable small bundle, no boundary/public-contract change, one known
publication owner, no overlapping claim, and existing deterministic checks.
The only new preparation artifact is the publication intent; shared role,
A2A, handoff, recovery, and commit rules are inherited by reference.

Use full readiness when publication introduces a document role, changes an
architecture boundary, merges competing authors, crosses trust or host
boundaries, handles sensitive content, changes a hard gate, or needs a new
runtime capability. Full readiness may select a richer agent architecture but
still uses one publication owner per target.

Several authors may work concurrently only on private drafts or distinct
claimed targets. For one shared target, reviewers publish read-only findings
and a single author produces the accepted revision. Fan-out never creates
concurrent shared-file writers.

## Failure And Recovery

- Claim conflict or base-digest drift: stop, preserve the draft, and request a
  new base or explicit reconciliation.
- Copy, digest, or pre-publication validation failure: remove or quarantine the
  temporary sibling; the shared target remains unchanged.
- Failure after rename but before event append: compare the target with the
  accepted draft digest and reconcile idempotently before any retry.
- Post-publication validation failure: block commit and record a correction or
  rollback decision; do not silently reconstruct prior content.
- Stage pollution or target widening: unstage only the publication-owned paths
  when safe, retain evidence, and stop before commit.
- Projection mismatch: pause publication; never repair it by editing
  `.collab/memory` files.

## Checkpoints And Reporting

Record the accepted intent, private draft ref/digest, validation, handoff
publication and acceptance, target claim, base revalidation, temporary sibling
materialization, atomic replacement, post-validation, commit, release, and any
recovery decision in the canonical session ledger.

Delivery reports reference those facts and include changed target paths,
published digests, validation, commit or `no_commit`, residual risks, and the
next action. They do not copy private draft content, temporary paths, live
leases, message bodies, or projection state into permanent common governance.
