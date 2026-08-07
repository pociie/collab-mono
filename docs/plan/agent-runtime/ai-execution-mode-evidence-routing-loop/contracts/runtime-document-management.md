# Runtime Document Management Contract

## Status

- Document role: `planning_contract`
- Runtime effect: `report_only`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Source-controlled workspace:
  [workspace index](../README.md)

## Document Boundaries

| Document class                                                                                                                           | Canonical location                                                           | Owner and lifecycle                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| active operating plan and reusable boundary/modeling rules                                                                               | `docs/plan/agent-runtime/`                                                   | source-controlled managed documents; update only the document role that owns the change |
| accepted reusable loop contracts, catalogs, manifests, and agent profiles                                                                | `artifacts/loop-architecture/`, `artifacts/agent-loop/`, `artifacts/agents/` | promoted through lifecycle hardening and normal source validation                       |
| source-controlled outputs accepted from this loop                                                                                        | this loop workspace                                                          | explicit promotion from a runtime document revision by the integration owner            |
| work order, context capsule, finding packet, fan-in, validation, readiness, checkpoint, handoff, metric, and delivery output for one run | `.collab/memory/sessions/<session-id>/`                                      | canonical ledger record plus generated/referenced projection; never committed directly  |

The active plan stays at its current path for issue and consumer compatibility.
Do not copy the whole plan into `.collab/memory`; a work session stores its
`planRef`, accepted revision/digest, active slice, and compact context capsule.

## Assignment-Private Draft Workspace

An assignment that authors a source-controlled shared document writes its
working revision under a runtime-selected private root such as
`.collab/work/<session-id>/<assignment-id>/documents/<document-id>/`. That root
is Git-ignored, writable only by the assignment, and is neither a canonical
runtime record nor a generated `.collab/memory` projection.

The canonical ledger stores the private draft ref, digest, owner, output
contract, validation, handoff, target, expected base digest, and publication
decision. A remote worker publishes an immutable artifact plus digest; the
local publication owner materializes it into its own private root before
source-controlled publication. Cross-host filesystem copy is not assumed.

## Canonical Record

Each managed runtime document needs:

- opaque `documentId`, `sessionId`, `sliceRef`, optional `runId` and
  `assignmentId`;
- document role, media type, owner binding, output-contract ref,
  classification, durability, status, and current immutable revision;
- safe content or source ref, content digest, source/evidence refs,
  correlation, causation, timestamps, and supersession refs;
- validator, acceptance owner, validation/acceptance refs, projection ref, and
  optional promotion/commit refs.

Document status is independent from worker/session completion:

```text
draft -> materialized -> validated -> accepted -> promoted or archived
                     -> rejected
                     -> superseded by a later immutable revision
```

A worker submits content only for documents declared by its output contract.
The application port appends the canonical revision and the projection adapter
materializes it. Workers, Gateway, UI, and coordinators do not edit projection
files as a state-change API. Fan-in and validation documents retain their input
document refs. Acceptance, claim release, commit, promotion, and session close
remain separate decisions.

## Projection Layout

```text
.collab/memory/
  session.db
  index.json
  schema-version.json
  sessions/<session-id>/
    current.json
    documents/index.json
    documents/<document-id>/current.{md,json}
    slices/<slice-id>/current.json
    runs/<run-id>/current.json
    workers/<assignment-id>/current.json
    workers/<assignment-id>/outputs/<document-id>/current.{md,json}
    handoffs/<handoff-id>.json
    decisions/<decision-id>.json
    metrics/<metric-id>.json
```

Each document has one projection owner/path. Session/slice documents use
`documents/`; assignment-owned outputs use the worker output root and are only
referenced from the document index. `current.*` files are replaceable views;
immutable revision content and lifecycle facts remain canonical in SQLite.
Projection rebuild must reproduce paths and digests from the ledger. Stale or
orphan projections are detected and never imported as facts.

## Schema V3 Bootstrap

Schema v3 does not implement a general document registry. Until the versioned
migration is accepted:

- do not create arbitrary `documents/`, `slices/`, `evidence/`, or worker
  output files manually;
- materialize Phase 0R facts only through supported v3 `run`, `trace_event`,
  `manifest_snapshot`, `decision_record`, `session_event`, and metric APIs and
  their existing projections;
- represent required outputs by logical document ids and output contracts, not
  repository paths;
- stop if an output cannot be represented without making a projection or an
  alternate directory canonical;
- rebuild document records/projections from accepted v3 facts during migration
  while preserving refs and digests.

## Source-Control Promotion

An accepted runtime document may be copied into this loop workspace only when
it is reusable, redacted, validated, and owner-accepted. The promotion decision
records source session/document/revision, digest, target path, reason,
integration-owner binding, and commit policy.

The integration owner materializes and validates the tracked file, commits it,
and records path/commit refs back in the ledger. Promotion never deletes or
supersedes the runtime record and never turns `.collab/memory` into a Git input
directory. Later changes require a new runtime revision and promotion decision.

Promotion follows
[Shared Document Publication Governance](../../../../../artifacts/loop-architecture/core/shared-document-publication-governance.md).
The no-content-edit publication owner must accept the digest-bound handoff,
acquire the exact target claim, revalidate `expectedBaseDigest`, copy the draft
into a uniquely named temporary sibling in the target directory, verify the
temporary digest, and use same-filesystem rename for atomic visibility. Direct
`cp` onto the shared target and manual `.collab/memory` projection edits are
forbidden.

Use one compact publication intent instead of a full readiness packet when an
existing document role and target have one known owner, no boundary or public
contract change, no overlapping claim, and deterministic validation. Escalate
to full readiness for a new role, competing authors, trust-boundary crossing,
sensitive content, hard-gate change, or new runtime capability.

Stop promotion when the target duplicates an existing managed document role,
contains transient or sensitive runtime material, lacks validation or owner
acceptance, has base-digest or claim drift, or cannot be reconciled with an
explicit commit set. Failure after rename but before ledger append is recovered
by comparing the accepted draft and target digests and recording an idempotent
reconciliation decision before retry.
