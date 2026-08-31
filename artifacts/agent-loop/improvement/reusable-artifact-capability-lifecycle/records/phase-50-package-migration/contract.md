# Phase 50 Artifact Package Migration Record

## Purpose

This directory preserves the provider-neutral, report-only Phase 50 instance
of `artifact-package-migration-candidate/v1`. It records adoption of Loop
packages and agent profiles into the common
execution, context, prompt, admission, delivery, and settlement model while
relocating deprecated tracked evidence through a one-way compatibility path.

The package inventories every current `harness-loop/v1` manifest, every
reusable `profile:` agent declaration, and every bounded knowledge/review
consumer at an exact file digest. A generated candidate grants no runtime
support, capability, assignment, activation, completion, acceptance,
integration, convergence, or phase-transition effect.

It is an immutable work-item record owned by the reusable artifact capability
lifecycle loop. Its plan, commit, person, relocation, and report bindings are
instance evidence; they are not reusable vocabulary or policy defaults.

## Record Layout

```text
records/phase-50-package-migration/
  README.md
  schemas/artifact-package-migration.schema.json
  schemas/artifact-package-migration-measurement-receipt.schema.json
  examples/artifact-package-migration.phase-50.candidate.json
  examples/artifact-package-migration.phase-50.measurement-receipt.json
  fixtures/artifact-package-migration.phase-50-corpus.json
  scripts/artifact_package_migration_model.cjs
  scripts/generate_artifact_package_migration_candidate.cjs
  scripts/check_artifact_package_migration.cjs
  scripts/test_check_artifact_package_migration.cjs
```

## Adoption Model

Each Loop, agent profile, and bounded consumer resolves an exact target Git-blob
revision plus a normalized adoption projection. The projection records
`bound`, `inherited`, or `not_applicable` separately for execution policy,
Knowledge Projection, Execution Context, prompt contract, and instruction
admission. Subject-relative evidence resolves through the row's revision ID;
shared inherited evidence resolves through exact content-revision IDs. This
keeps every disposition explicit without repeating the same payload per
consumer. Mode, coordinator mode, pattern, role, execution surface, output
owner, validator owner, delivery, and settlement remain independent.

The reusable-resolution inventory evaluates registered Loop, Agent, Skill,
Knowledge, and tool-profile content revisions before any dynamic composition.
Selected and excluded revisions form an equality-checked partition of each
independently scanned family; every selection carries the exact bounded
rationale. A covered composition has no dynamic gap and cannot become a
promotion candidate merely because a generated report or validation succeeds.

Representative compositions cover all six modes and preserve
`selection -> activation -> completion -> acceptance -> convergence` as five
different observations. They demonstrate compatible report shapes only; they
do not state that a runtime supports or activated them.

## Relocation And Compatibility

The exact two documentation-progressive-disclosure files are canonically
preserved under `docs/report/documentation-progressive-disclosure/**`. The
exact six project-knowledge review-subject files are preserved under
`docs/report/project-knowledge-operation/review-evidence/**`. Every relocation
retains its original path, source digest, destination digest, classification,
reconstructability, and one-way legacy-to-canonical resolution.

Preserved metadata and manifests remain review subjects, not review results.
The v1 and v2 result refs are materialized separately; the v3 result remains
truthfully `unavailable`. Historical metadata may retain its original
`manifestPath` text as immutable source content, but live readers bind the
portable canonical destination through this relocation map.

Both deprecated roots must be absent. The checker reads the source blobs from
the exact base commit and destination blobs from the exact target commit,
compares their bytes, blob IDs, digests, and sizes, and separately verifies the
working destinations. It rejects recreated roots, byte-identical dual writes,
stale destinations, content drift, live exact-path consumers, missing
destinations, or lifecycle collapse. Every historical or guard exception is
classified; immutable exceptions remain target-blob-bound, while the corrected
deprecated-root state guard must independently validate its relocation states.

## Optimization And Requirements

The non-self-referential measurement receipt derives files, bytes, recursive
object properties, payload bytes, exact-reference reader sets, root absence,
and byte-identical digest pairs from the immutable base and target Git objects
and bounded repository scans. Lookup hops, parse/hash/check operations,
historical generated-output counts, compatibility branches, operator
maintenance, adapter/legacy/rollback cost, and cold/warm wall/CPU/RSS remain
typed `unavailable` because no comparable runtime receipt was collected.
Digest equality is observed; runtime caching is not claimed.

The generator uses only deterministic Node.js standard-library serialization.
It therefore needs neither a worktree-local `node_modules` symlink nor
Prettier. Broader repository checks may still require the compatible dependency
tree supplied by the integration checkout; that setup limitation is separate
from candidate canonicalization.

The candidate exposes `P-EWO-011` domain-coherent slice evidence and
`P-EWO-012` one-way/no-dual-write, content-parity, and cost evidence. Cold/warm
wall, CPU, and RSS observations remain validation-environment receipts because
embedding nondeterministic timings would break generated-source parity.

## Validation

```sh
node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/scripts/generate_artifact_package_migration_candidate.cjs
node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/scripts/generate_artifact_package_migration_candidate.cjs --check
node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/scripts/check_artifact_package_migration.cjs --pretty
node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/scripts/test_check_artifact_package_migration.cjs
```

The checker is deterministic and report-only. It does not call the generator or
`buildCandidate`; it independently reads Git trees/blobs, scans exact
inventories and reference sets, resolves normalized projections, and validates
the derived receipt and fixed 375000-byte/6000-property storage budget. It
cannot accept its own candidate or prove runtime behavior.

Candidate and receipt integrity use the immutable v1 metadata contract
`algorithm: sha256` and
`canonicalization: sorted-json-without-integrity-digest/v1`. The schemas
constrain those exact values, and the checker selects its own SHA-256 and
sorted-JSON implementation rather than trusting either artifact's metadata.

## Rollback And Promotion Boundary

Git preserves the exact deleted paths and content. Rollback restores the eight
source files and the prior consumer refs as one candidate; it must not create a
dual-write steady state. Stronger enforcement or runtime adoption requires
repeated evidence, independent validation, owner acceptance, explicit rollback,
and a separate lifecycle transition.
