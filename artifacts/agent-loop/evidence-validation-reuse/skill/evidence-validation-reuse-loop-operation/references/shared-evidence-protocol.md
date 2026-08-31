# Shared Evidence Protocol

## Inputs

The evidence builder accepts a JSON source config with:

- `workspaceRoot`: the containment boundary for all source paths;
- `sourceRevision`: caller-provided source-control or source-state identity;
- `planRevision`: optional active-plan identity;
- `sources`: stable evidence ids, relative paths, kinds, and shared status;
- `decisions`: durable decision ids and supporting evidence ids;
- `roles`: role ids and allowlisted evidence and decision ids;
- `validationScopeMap`: the validation graph copied into the shared baseline.

Source content, not modification time, determines evidence hashes.

## Outputs

The builder writes only beneath its explicit output root:

- `_shared/evidence-snapshot.json` — content-addressed baseline;
- `_shared/evidence-index.json` — lookup metadata by stable evidence id;
- `_shared/decision-registry.json` — decisions and evidence links;
- `_shared/validation-scope-map.json` — validation graph source;
- `_shared/evidence-views/<role-id>.json` — role projections;
- `<run-id>/01-evidence-delta.json` — previous/current comparison.

The caller owns narrative files such as `00-run-context.md`, phase reports,
fan-in decisions, and the validation report. Those files should reference
machine-readable ids and hashes instead of duplicating source content.

## Role Projection

An evidence item is visible when it is marked shared or explicitly included in
the role's `evidenceIds`. A decision is visible only when it is explicitly
included in `decisionIds`. The builder rejects references to unknown ids.

Each view contains the parent snapshot hash, source revision, selected evidence
metadata, selected decisions, and no source file contents. This makes the view
compact while allowing consumers to open only the files they need.

## Delta Semantics

- `added`: id exists only in the current snapshot;
- `changed`: id exists in both snapshots and content hash or metadata changed;
- `removed`: id exists only in the previous snapshot;
- `unchanged`: id and normalized snapshot entry match;
- `baseSnapshotHash`: absent on first run;
- `currentSnapshotHash`: always present.

An evidence id must remain stable across runs for the delta to be meaningful.

## Invocation

When an active plan provides a `collab-loop-execution-profile/v1`, prepare the
report-only run in one step:

```bash
node artifacts/agent-loop/evidence-validation-reuse/skill/evidence-validation-reuse-loop-operation/scripts/prepare_loop_run.mjs \
  --profile path/to/loop-execution-profile.json \
  --run-id run-001 \
  --phase phase-0 \
  --changed-path apps/example/src/example.ts
```

The wrapper resolves explicitly selected loop profiles, captures a secret-free
runtime fingerprint, builds the baseline and delta, and writes a validation
plan. It requires at least one explicit changed path and does not execute the
planned commands. Conditional participation requires an explicit `--signal`.

For a loop without an execution profile, run the evidence builder directly.

Run from the repository root with caller-owned paths:

```bash
python3 artifacts/agent-loop/evidence-validation-reuse/skill/evidence-validation-reuse-loop-operation/scripts/build_shared_evidence.py \
  --config path/to/source-config.json \
  --output-root .collab/artifacts/example-workstream \
  --run-id run-001 \
  --previous-snapshot path/to/previous-evidence-snapshot.json
```

Omit `--previous-snapshot` for the first baseline. Never select
`.collab/memory` as `--output-root`; the script rejects direct runtime-memory
writes. Use a resolved composition adapter to project portable refs instead.
