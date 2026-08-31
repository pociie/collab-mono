# Orca CLI Capability Profile

## Knowledge Identity

- Knowledge ID: `knowledge:tool:orca-cli`
- Knowledge type: `system`
- Status: `current`
- Scope: `Orca-managed project, worktree, terminal, orchestration, automation, artifact, browser, and desktop operation`
- Owners: `tool integration governance and Orca operators`
- Tags: `Orca, CLI, worktree, terminal, orchestration, automation, artifact, browser, computer-use`
- Last reviewed: `2026-08-17`
- Review cadence: `30 days or on Orca binary/runtime change`
- Content revision: `installed Orca 1.4.183 status and version-matched skill guide observed 2026-08-17`

## Summary

The installed Orca CLI exposes runtime/project discovery, managed worktrees,
terminals, structured orchestration, automations, artifact sharing, embedded
browser automation, desktop accessibility control, environment/project setup,
and diagnostics. Use its version-matched guide and JSON output at execution
time. Orca workspace lineage, Git history, runtime task state, and external PR
state are separate facts.

## Scope And Applicability

This profile describes the command surface observed on this machine. It is
not a frozen CLI manual. Before a version-sensitive action, resolve the correct
binary, run `orca skills get orca-cli`, check runtime status, and inspect
command-specific help. Project guardrails can narrow every capability.

## Knowledge Claims

| Claim ID                            | Kind             | Statement                                                                                                                                                                                                                                                             | Confidence | Source refs                                               |
| ----------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------- |
| `claim:orca:surface`                | observation      | The installed CLI exposes command families for startup/diagnostics, accounts/skills/environments, projects/repos/worktrees/files, terminals, orchestration, automations, artifacts, browser automation, computer use, and mobile emulation.                           | high       | `source:orca:help`                                        |
| `claim:orca:guide`                  | fact             | The bundled skill guide is version-matched to the selected binary and instructs agents to reload it instead of guessing changing subcommands.                                                                                                                         | high       | `source:orca:skill-guide`                                 |
| `claim:orca:lineage`                | fact             | Orca parent/child lineage does not choose or prove a Git base; the actual child HEAD and the delivery target must be verified separately.                                                                                                                             | high       | `source:orca:skill-guide`, `source:local:source-control`  |
| `claim:orca:worktree-projection`    | fact             | Orca worktree display name, comment, workspace status, lineage, linked work items, terminals, and agent activity are operational projections; they improve visibility but do not replace Git or canonical lifecycle evidence.                                         | high       | `source:orca:skill-guide`, `source:local:source-control`  |
| `claim:orca:handles`                | fact             | Terminal handles are runtime-scoped and must be rediscovered when stale; bounded reads and explicit wait timeouts are preferred.                                                                                                                                      | high       | `source:orca:skill-guide`                                 |
| `claim:orca:artifact-gate`          | fact             | Public artifact sharing is disabled by default and requires a human-enabled device capability; denial must not be retried until the human changes it.                                                                                                                 | high       | `source:orca:skill-guide`                                 |
| `claim:orca:capability-observation` | observation      | Orca 1.4.183 reported a ready runtime and advertised runtime, orchestration, terminal, workspace, worktree-idempotency, session-boundary, lifecycle-settlement, and file-ownership capability names on 2026-08-17; advertised names do not prove operation authority. | high       | `source:orca:status`, `source:local:tool-governance`      |
| `claim:orca:consumer-boundary`      | decision-context | Consumer-side CLI/MCP use does not require the Orca product source repository; product source and build revision become necessary only for an explicit product implementation or guarantee task.                                                                      | high       | `source:orca:skill-guide`, `source:local:tool-governance` |

## Sources And Provenance

| Source ID                      | Authority           | Locator                                                                                                                  | Revision or observation                              | Supports                                                                                                                     | Limitations                                                                                         |
| ------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `source:orca:skill-guide`      | owner-document      | `orca skills get orca-cli`                                                                                               | selected installed binary guide, observed 2026-08-17 | `claim:orca:guide`, `claim:orca:lineage`, `claim:orca:worktree-projection`, `claim:orca:handles`, `claim:orca:artifact-gate` | Reload after binary/runtime change.                                                                 |
| `source:orca:help`             | runtime-observation | `orca --help` and command-group `--help`                                                                                 | installed command surface, observed 2026-08-12       | `claim:orca:surface`                                                                                                         | Presence of a command does not prove auth, permission, runtime readiness, or project authorization. |
| `source:orca:status`           | runtime-observation | redacted `orca status --json`                                                                                            | Orca 1.4.183 capability names, observed 2026-08-17   | `claim:orca:capability-observation`                                                                                          | Runtime identifiers are mutable and intentionally excluded.                                         |
| `source:local:source-control`  | owner-document      | [Source Control Governance](../../agent-loop/work/shared-worktree-coordination/source-control-governance.md)             | current branch revision                              | `claim:orca:lineage`, `claim:orca:worktree-projection`                                                                       | Project governance, not Orca product documentation.                                                 |
| `source:local:tool-governance` | owner-document      | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md) | current branch revision                              | `claim:orca:capability-observation`, `claim:orca:consumer-boundary`                                                          | Project capability/authority boundary, not Orca product internals.                                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `Orca operator and project-governance reviewer`
- Method: `installed help enumeration, version-matched skill read, runtime status observation, local authority-boundary comparison`
- Residual uncertainty: `the CLI did not expose a semantic version string and remote environments may expose different capabilities`

## Capability Map

| Capability family        | Read or write effect                                             | Representative surface                                                        | Preconditions/evidence                                            | Project use                                                         |
| ------------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| runtime and diagnostics  | mostly read; `open/serve` starts runtime                         | `status`, `open`, `diagnostics memory`, `agent-context`                       | selected environment and runtime receipt                          | establish source-of-truth runtime before managed operations         |
| project/repo/environment | registers or configures host/project context                     | `project`, `repo`, `environment`                                              | exact project/host/path/ref and setup state                       | discover repositories and explicit default base refs                |
| managed worktrees        | creates, annotates, lists, or removes checkouts                  | `worktree list/show/current/create/set/rm/ps`                                 | full worktree ID, verified Git HEAD, settlement for reuse/removal | isolate writers and expose current card/comment state               |
| files/editor             | opens files or diffs in Orca UI                                  | `file open`, `file diff`, `file open-changed`                                 | exact worktree and path                                           | human review/navigation, not source mutation authority              |
| terminals                | creates, reads, sends, waits, stops, and arranges sessions       | `terminal list/show/read/send/wait/create/stop/split/close`                   | live handle, bounded cursor, timeout, recipient state             | direct terminal interaction; structured work uses orchestration     |
| orchestration            | run, message, task, dispatch, worker, gate, and settlement state | `orchestration run-*`, `send/check/ask/reply`, `task-*`, `worker-*`, `gate-*` | bound Run, recipient/capability, lifecycle receipts               | supervised multi-agent DAGs and decision gates                      |
| automations              | scheduled or immediate prompt runs                               | `automations list/show/create/edit/run/runs/remove`                           | provider, repo/workspace mode, schedule, setup, observed runs     | repeatable prompts; test disabled before enabling where appropriate |
| artifacts                | public Markdown/HTML publication and lifecycle                   | `artifacts share/update/unshare/list/delete`                                  | signed-in profile and human-enabled sharing capability            | optional external delivery; local file remains fallback             |
| embedded browser         | tab/profile/navigation/snapshot/interact/download                | `tab`, `snapshot`, `goto`, `click`, `fill`, `eval`, `download`                | Orca browser tab, re-snapshot after navigation, exact page ID     | automate only Orca's embedded browser surface                       |
| desktop computer use     | accessibility snapshot and UI interaction                        | `computer capabilities/permissions/list-*`, interaction commands              | OS permission and advertised element/action                       | desktop/app UI outside embedded browser; higher side-effect caution |
| mobile emulator          | simulator attach/input/gesture/device control                    | `emulator`                                                                    | available device/helper and normalized input                      | mobile validation when selected by task scope                       |

## Project Use

- Use Orca when its running editor/runtime owns the state being inspected.
- Prefer `--json`, stable full selectors, and fresh terminal/page handles.
- Use `worktree create --agent` for an agent in a new checkout; use
  `terminal create --worktree active --command <agent>` for a fresh agent in
  the current checkout. Do not launch a duplicate agent terminal by accident.
- Full ownership handoff and supervised orchestration are different workflows.
  Use structured tasks/dispatch/gates only when coordination and monitoring are
  actually requested.
- Before source writes, integration, reuse, abandonment, or removal, apply the
  repository's worktree/branch governance. Orca lineage is metadata, not Git
  base or PR authority.
- Keep `displayName` task-oriented, set `workspaceStatus` only from the owning
  lifecycle decision, and refresh the short comment at meaningful checkpoints.
  A stale card is a reconciliation signal, not completion evidence.
- Browser element references change after navigation; use a
  snapshot-interact-re-snapshot cycle. Desktop control and embedded browser
  control are different capability families.
- Do not retry public sharing after `artifact_sharing_disabled`; deliver the
  file locally or wait for human enablement.

## Version And Freshness

Runtime status reported application version 1.4.183. The version-matched skill
guide and live status are the operational sources. Refresh this
profile after CLI update, runtime/environment switch, changed help output,
stale-handle errors, or changed artifact/browser permission behavior. Always
reload the guide immediately before unfamiliar or destructive commands.

## Failure And Recovery Boundaries

- A read/status failure can be retried only after checking runtime/environment.
- A stale terminal/page handle requires re-listing, not sending to both old and
  replacement handles.
- An uncertain worker or external effect stays unknown until reconciled; do not
  mark it complete from missing output.
- Worktree removal, terminal stop, task reset, public artifact deletion, and UI
  actions are mutations that require exact targets and owning governance.
- Never expose pairing codes, cloud tokens, auth data, or runtime-private
  handles in durable knowledge.

## Relationships

- `knowledge:tool:git`
- `knowledge:tool:github`
- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:operation:evidence-cross-validation`
- [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)
- [Worktree Lifecycle Governance](../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)

## Retrieval Cues

`Orca CLI`, `orca worktree`, `terminal send`, `terminal wait`, `orchestration`,
`worker`, `gate`, `automation`, `artifact sharing`, `embedded browser`,
`computer use`, `emulator`, `full handoff`, `runtime status`.

## Unknowns And Conflicts

Runtime status reported application version 1.4.183, but that observation is
not a reproducible product build mapping. The help/status surface
can include capabilities unavailable in a particular remote environment,
account, permission profile, or runtime state. No public compare-and-start
transaction or durable completion acknowledgement guarantee was established;
consumer workflows must record this as a limitation instead of claiming
product-level atomicity.

## Invalidation And Refresh

Refresh on selected-binary change, Orca update, runtime protocol change,
environment switch, command/help drift, or repeated operational mismatch. A
stale profile can guide discovery only; it cannot justify a mutation.

## Non-Authority Boundary

This profile does not authorize worktree creation/removal, terminal input,
agent dispatch, task/gate mutation, browser/UI action, automation, or public
artifact publication.

## Change History

- 2026-08-12: Captured the installed Orca capability families, project use,
  version limits, and recovery boundaries.
- 2026-08-12: Added the observed 1.4.180 runtime capability set, clarified the
  consumer-versus-product-source boundary, and recorded unproven atomicity and
  acknowledgement guarantees as limitations.
- 2026-08-17: Refreshed the observed runtime to 1.4.183 and added explicit
  worktree-card projection and reconciliation guidance.
