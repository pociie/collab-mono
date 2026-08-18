# Phase 30: CLI Protocol And Portable Evidence

- Phase ID: `loop-model-cli-phase-30-portable-evidence`
- Owner: `loop-operation-modeling-tool-owner`
- Predecessor: `loop-model-cli-phase-20-skill-tool-contract`
- Successor: `loop-model-cli-phase-40-phase-candidate`
- Authority effect: `none`

## Purpose And Entry Gate

Make CLI capability discovery and document inspection stable for agents without
workspace discovery or raw-path publication. Entry requires accepted request
and report contracts, a verified Node/toolchain environment, and one owned
write lane.

## Owned Scope

- inbound CLI parsing and presentation adapters;
- portable report projection and package-local tests;
- `capabilities` and `graph inspect` subcommands;
- legacy positional graph-inspection compatibility.

## Execution And Completion

Keep file I/O and command parsing in inbound adapters, invoke the existing
application use case, and remove source URIs only in the portable presenter.
Return stable exit statuses: `0` for a non-blocking report, `1` for a valid
report with blocking diagnostics, and `2` for invocation/input/I/O/capability
failure. Complete when explicit-file limits, duplicate documents, dependency
cycles, changed-document bounds, portable privacy, and legacy behavior have
black-box coverage.

## Validation

Run package typecheck, tests, build, generated drift, capability probe, legacy
fixture probe, portable graph probe, and private-surface checks. Confirm
`exports` remains closed and no runtime path or root manifest changes.

## Retry, Blocker, Rollback, And Evidence

Stop after two identical failure fingerprints. Unsupported environment or
stale build is `capability_unproven`; a read-only consumer must not auto-build.
Rollback restores the legacy CLI adapter while retaining domain/application
owners and artifact contracts as report-only candidates. Evidence includes
command status, output schema result, and no-absolute-path scan.
