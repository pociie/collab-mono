# Artifact Package Migration Contract

## Purpose

`artifact-package-migration-candidate/v1` is the provider-neutral, report-only
Phase 50 contract for adopting Loop packages and agent profiles into the common
execution, context, prompt, admission, delivery, and settlement model while
relocating deprecated tracked evidence through a one-way compatibility path.

The package inventories every current `harness-loop/v1` manifest, every
reusable `profile:` agent declaration, and every bounded knowledge/review
consumer at an exact file digest. A generated candidate grants no runtime
support, capability, assignment, activation, completion, acceptance,
integration, convergence, or phase-transition effect.

## Package Layout

```text
artifact-package-migration-contract/
  README.md
  schemas/artifact-package-migration.schema.json
  examples/artifact-package-migration.phase-50.candidate.json
  fixtures/artifact-package-migration.phase-50-corpus.json
  scripts/artifact_package_migration_model.cjs
  scripts/generate_artifact_package_migration_candidate.cjs
  scripts/check_artifact_package_migration.cjs
  scripts/test_check_artifact_package_migration.cjs
```

## Adoption Model

Each Loop and agent profile records `bound`, `inherited`, or
`not_applicable` separately for execution policy, Knowledge Projection,
Execution Context, prompt contract, and instruction admission. Omission is not
a disposition. Mode, coordinator mode, pattern, role, execution surface,
output owner, validator owner, delivery, and settlement remain independent.

The reusable-resolution inventory evaluates registered Loop, Agent, Skill,
Knowledge, and tool-profile refs before any dynamic composition. Selected and
excluded refs partition each exact family inventory. A covered composition has
no dynamic gap and cannot become a promotion candidate merely because a
generated report or validation succeeds.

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

Both deprecated roots must be absent. The checker rejects recreated roots,
dual writes, content drift, live exact-path consumers, missing destinations,
or lifecycle collapse. Generic forbidden-root policy and historical plan
strings remain distinguishable from live references.

## Optimization And Requirements

Each semantic-domain/consumer slice compares files, bytes, recursive object
properties, payload bytes, reader counts, lookup hops, parse/hash/check
operations, generated outputs, compatibility branches, operator maintenance,
and shifted adapter/legacy/rollback cost. Immutable content is keyed and
deduplicated by digest; mutable selectors and runtime facts are never cached.

The candidate exposes `P-EWO-011` domain-coherent slice evidence and
`P-EWO-012` one-way/no-dual-write, content-parity, and cost evidence. Cold/warm
wall, CPU, and RSS observations remain validation-environment receipts because
embedding nondeterministic timings would break generated-source parity.

## Validation

```sh
node artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/generate_artifact_package_migration_candidate.cjs
node artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/generate_artifact_package_migration_candidate.cjs --check
node artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/check_artifact_package_migration.cjs --pretty
node artifacts/loop-architecture/package/artifact-package-migration-contract/scripts/test_check_artifact_package_migration.cjs
```

The checker is deterministic and report-only. It cannot independently accept
its own candidate or prove runtime behavior.

## Rollback And Promotion Boundary

Git preserves the exact deleted paths and content. Rollback restores the eight
source files and the prior consumer refs as one candidate; it must not create a
dual-write steady state. Stronger enforcement or runtime adoption requires
repeated evidence, independent validation, owner acceptance, explicit rollback,
and a separate lifecycle transition.
