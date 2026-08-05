# EM5-P0 Workspace-Absent Enforced-Path Remediation

## Result

`PASS-PREREQUISITE` — workspace-omitted CLI and Socket communication now complete under
the existing `enforced` posture. This is a compatibility repair, not D1 or effective-mode
activation.

## Defect

Chat Gateway copied optional sandbox roots into `runtimeAccess` even when their values were
`undefined`. Agent Runtime correctly rejects a present optional field whose value is not a
non-empty string, so a workspace-omitted request failed with
`runtime enforcement posture blocked` before model execution.

## Repair

- omit absent `workspaceRoot`, `artifactRoot`, `sessionRoot`, and `tempRoot` properties at
  the Gateway-to-Runtime composition boundary;
- retain the exact mapped `enforced` posture and execution surface;
- add a composition regression proving the owner receives only `posture` and `surface` when
  all roots are absent;
- extend the built-process developer-ready smoke with workspace-omitted CLI and Socket
  prompts, terminal replies, and request-ref continuity.

The smoke runs from an isolated temporary `COLLAB_ROOT`, omits the request workspace field,
uses the existing unavailable positive-authority source, and removes the temporary root on
completion.

## Validation

- focused gate provider test: `PASS` — 1 file, 8 tests;
- Chat Gateway typecheck: `PASS`;
- Chat Gateway build: `PASS`;
- developer-ready smoke: `PASS` — 11 assertions including cleanup;
- workspace-omitted CLI reply and request-ref continuity: `PASS`;
- workspace-omitted Socket reply and request-ref continuity: `PASS`.

The first sandboxed smoke attempt could not bind loopback (`EPERM`) and was not counted as
green. The approved loopback execution produced the recorded PASS.

## Boundary

No Conversation or Agent Runtime source, public input/output contract, mode selector,
`development_open` rule, positive workspace authority, provider/tool policy, React source,
package export, root configuration, or boundary map changed.
