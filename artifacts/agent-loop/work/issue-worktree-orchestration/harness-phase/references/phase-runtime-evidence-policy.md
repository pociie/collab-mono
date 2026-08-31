# Phase Runtime Evidence Retention And Publication Policy

## Purpose

This policy binds phase evidence to explicit storage, access, retention,
deletion, legal-hold, and publication rules without turning a plan, tracked
knowledge page, or GitHub issue into mutable runtime memory. It is the proposed
report-only baseline authorized for implementation by the Issue #49 decision;
acceptance still requires an exact candidate validation and integration receipt.
Runtime schema migration and enforcement remain separate promotion decisions.

## Authority And Ownership

- Policy ID: `policy:phase-runtime-evidence-retention/v1`
- Initial policy, privacy/security, retention, deletion, legal-hold, and public
  release approver: an explicit owner reference bound by the selected policy instance
- Review cadence: 180 days, or earlier on a legal, security, storage adapter,
  schema, or publication-boundary change
- Authority effect: `none`

Approval applies to policy authoring and validation only. It does not authorize
live sampling, content access, decryption, deletion, migration, publication,
enforcement, or runtime activation.

## Storage Responsibility

| Surface                                   | Owns                                                                                                                                                                                     | Must not own                                                                    |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `.collab/memory/session.db`               | append-only metadata, decisions, checkpoint/recovery lineage, digests and opaque refs, policy/access refs, expiry/deletion/legal-hold state, acceptance/supersession, operation receipts | raw restricted content or replayable authority                                  |
| approved artifact store                   | classified content-addressed or encrypted content bytes and content-operation receipts                                                                                                   | work scope, acceptance, or decision authority                                   |
| `.collab/memory/sessions/<session-id>/**` | private rebuildable current-state/query projections                                                                                                                                      | canonical ledger facts or a second source of truth                              |
| `artifacts/knowledge/**`                  | sanitized, source-curated architecture, domain, operation, and tool knowledge reusable across unrelated loops                                                                            | project-local mutable state, raw evidence, or restricted content                |
| `docs/reference/**`                       | sanitized project-, repository-, module-, issue-, or PR-specific reusable knowledge and dated snapshots                                                                                  | cross-loop claims copied from artifact knowledge or mutable runtime state       |
| GitHub issue/comment                      | sanitized scope, blockers, decisions, dispositions, validation, and next actions                                                                                                         | raw prompt, transcript, tool output, or live execution authority                |
| `docs/plan/**`                            | immutable/reviewable execution contracts and planning history                                                                                                                            | attempts, heartbeats, workers, mutable phase status, or retained evidence bytes |

The requested `.collab/session/**` surface is disabled. A future read-only
compatibility projection requires a separate migration decision, must emit
canonical `.collab/memory/**` identities, and cannot become a write target.

## Evidence Classes

| Class                                              | Handling                                                                                          | Retention trigger and duration                              | Default access/publication                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| gate, HITL, checkpoint, recovery lineage           | metadata and opaque refs in SQLite                                                                | project end; project lifetime plus 1 year                   | internal owner/auditor; sanitized digest summary allowed |
| commit, tree, validation, acceptance, supersession | metadata plus immutable Git/content refs                                                          | project lifetime                                            | internal owner/auditor; sanitized digest summary allowed |
| Task, Dispatch, worker lifecycle                   | metadata in SQLite                                                                                | settlement; 1 year                                          | internal operations; sanitized aggregate only            |
| bounded operational metric event                   | content-free metric event                                                                         | observation window close; 13 months                         | approved aggregate with limitations only                 |
| terminal transcript                                | approved encrypted artifact content plus metadata ref                                             | settlement; 30 days                                         | purpose-bound restricted access; no tracked publication  |
| raw user input or model output                     | store only after explicit purpose-bound approval, as encrypted artifact content plus metadata ref | settlement; 30 days                                         | purpose-bound restricted access; no tracked publication  |
| session projection or cache                        | private rebuildable projection                                                                    | settlement; 7 days                                          | session operator only; no publication                    |
| sanitized cross-loop knowledge                     | source-curated `artifacts/knowledge/**` Markdown with provenance and freshness                    | supersession/archive; retained until superseded or archived | its own adapter; optional sanitized GitHub summary       |
| sanitized project reference                        | source-curated `docs/reference/**` Markdown with provenance and freshness                         | supersession/archive; retained until superseded or archived | its own adapter; optional sanitized GitHub summary       |

Credentials, secrets, private reasoning, unredacted tool output, and replayable
authority are prohibited at ingestion. They are not retention classes.

Each class declares `policyDigest`, classification, access purpose, source and
target digests, governing-contract digest, legal-hold state, and publication
destination as mandatory promotion bindings. This policy declares those field
requirements; runtime records provide their actual values. Missing or changed
bindings invalidate approval rather than inheriting a prior decision.

## Access, Expiry, Deletion, And Legal Hold

- Developers and independent validators receive sanitized summaries and
  digests by default. Restricted content requires a purpose-bound approval,
  expiry, and audited access receipt.
- Primary content expires automatically in its owning store after the class
  duration unless a current legal hold names that evidence.
- SQLite appends expiry, deletion, failure, and legal-hold receipts but does not
  preserve deleted bytes. Unknown is not deleted.
- Backups must be removed or cryptographically rendered inaccessible within 30
  days after primary deletion. They inherit legal holds and append a separate
  purge receipt. Primary and backup operations distinguish `completed`,
  `failed`, and `unknown`; a failed or unknown outcome blocks a
  completed-deletion claim.
- A legal hold names its owner, scope, reason, start and review time, plus a
  release receipt. It suspends deletion only for its explicit scope.

Expiry is deterministic from the named trigger receipt. `project_lifetime+P1Y`
means no expiry while the project is active and `projectEndedAt + P1Y` after its
end; `project_lifetime` means `projectEndedAt`; and ISO durations are added to
the recorded settlement or observation-window-close time. A missing trigger
receipt yields `unknown`, never an inferred expiry. For tracked knowledge,
supersession/archive ends current applicability; repository history remains
subject to the tracked-publication boundary rather than a byte-deletion claim.

## Publication And Erasure Boundary

GitHub, `artifacts/knowledge/**`, and `docs/reference/**` accept only allowlisted
sanitized summaries, digests, provenance, limitations, and non-replayable
decision references. Tracked Git history cannot guarantee erasure, so raw or
restricted content is prohibited before commit. If prohibited content enters
history, preserve a retraction/supersession receipt and use a separately
authorized security or legal history-rewrite workflow.

## Fail-Closed Invalidation

A prior approval cannot promote evidence when any of these changes or becomes
unavailable: policy digest, policy owner, classification, access purpose,
source or target digest, evidence availability, legal-hold state, governing
contract, or publication destination. Expired required evidence is unavailable;
an issue checkbox, worker completion, or retained digest cannot recreate it.

## Report-Only Contract

The adjacent JSON schema, synthetic example, and deterministic checker verify
the vocabulary and invariants above. They read one supplied packet and produce
findings. They do not inspect a live database or artifact store and perform no
mutation or external effect.

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_runtime_evidence_policy.py \
  --input artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/examples/phase-runtime-evidence-policy.example.json \
  --strict
```

Runtime parity requires a separately accepted schema migration and adapters for
classification, access, artifact content, expiry/deletion, backup purge, legal
hold, and publication receipts. The schema-4 ledger is not modified by this
policy slice.
