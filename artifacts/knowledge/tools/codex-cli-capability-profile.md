# Codex CLI Capability Profile

## Knowledge Identity

- Knowledge ID: `knowledge:tool:codex-cli`
- Knowledge type: `system`
- Status: `current`
- Scope: `Codex CLI interactive, non-interactive, workspace-selection, event-output, and session-resume capabilities`
- Owners: `tool-integration and agent-operation owners`
- Tags: `Codex, CLI, exec, JSONL, session, resume, workspace, agent`
- Last reviewed: `2026-08-13`
- Review cadence: `30 days or on Codex CLI/help/runtime change`
- Content revision: `Codex CLI 0.147.0 local observation and official command reference observed 2026-08-13`

## Summary

The locally observed Codex CLI 0.147.0 supports interactive work, bounded
workspace selection, non-interactive execution with JSONL events, and explicit
interactive or non-interactive session resume. These surfaces can implement a
selected execution mode, but they do not choose the mode, grant repository
authority, prove a worker completed, or make a resumed session current for the
intended task.

## Scope And Applicability

Use this profile to discover version-aware Codex command surfaces after the AI
execution mode, project context, capability decisions, and target workspace are
known. The profile covers locally observed command help and the official
command reference. User configuration, remote app-server behavior, provider
models, skills, MCP servers, approval policy, and sandbox behavior require
their own current observations.

## Knowledge Claims

| Claim ID                         | Epistemic kind | Statement                                                                                                                                                         | Confidence | Source refs                                                         |
| -------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `claim:codex:workspace`          | fact           | `-C` selects the working root for an interactive or non-interactive invocation; selecting a directory does not establish source ownership or scope.               | high       | `source:codex:local-help`, `source:codex:official-reference`        |
| `claim:codex:exec-events`        | fact           | `codex exec` accepts instructions through an argument or standard input and can emit JSONL events with `--json`.                                                  | high       | `source:codex:local-help`, `source:codex:official-reference`        |
| `claim:codex:interactive-resume` | fact           | `codex resume` accepts an explicit session ID and provides `--last`, `--all`, and `--include-non-interactive`; ordinary discovery is cwd-filtered.                | high       | `source:codex:local-help`, `source:codex:official-reference`        |
| `claim:codex:exec-resume`        | fact           | `codex exec resume` resumes a non-interactive session by explicit ID or `--last` and accepts a follow-up instruction.                                             | high       | `source:codex:local-help`, `source:codex:official-reference`        |
| `claim:codex:authority-limit`    | procedure      | Invocation, resume, model, sandbox, and approval flags are execution configuration; project policy still owns source, effect, validation, and delivery authority. | high       | `source:local:tool-governance`, `source:local:ai-execution`         |
| `claim:codex:metadata-privacy`   | procedure      | Durable history analysis should use the minimum metadata fields needed for correlation and must not treat stored transcript bodies as a routine knowledge source. | high       | `source:local:knowledge-governance`, `source:local:tool-governance` |

## Sources And Provenance

| Source ID                           | Authority           | Locator                                                                                                                  | Revision or observation                    | Supports                                        | Limitations                                                                |
| ----------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------------- |
| `source:codex:official-reference`   | primary-external    | [OpenAI Codex CLI command reference](https://developers.openai.com/codex/cli/reference)                                  | official documentation observed 2026-08-13 | workspace, exec, and resume claims              | online documentation can differ from the installed binary                  |
| `source:codex:local-help`           | runtime-observation | `codex --version`, `codex resume --help`, `codex exec --help`, and `codex exec resume --help`                            | Codex CLI 0.147.0, observed 2026-08-13     | exact locally installed options                 | one workstation observation; runtime adapters and configuration can differ |
| `source:local:tool-governance`      | owner-document      | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md) | current branch revision                    | authority and adapter boundary                  | provider-neutral project governance                                        |
| `source:local:ai-execution`         | owner-document      | [AI Execution Governance](../../agent-loop/execution-preparation/ai-execution-governance.md)                             | current branch revision                    | mode/configuration separation                   | report-only mode governance                                                |
| `source:local:knowledge-governance` | owner-document      | [Knowledge Governance](../governance/knowledge-governance.md)                                                            | current branch revision                    | minimum metadata and durable-knowledge boundary | does not define Codex storage internals                                    |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `installed-tool observer and tool-governance reviewer`
- Method: `local version/help capture, official-reference comparison, and authority/privacy boundary review`
- Residual uncertainty: `remote runtime, configured MCP, approval, sandbox, and session availability vary by environment`

## Capability Map

| Capability family         | Read or write effect                       | Primary commands/API                     | Preconditions                                      | Evidence                                      |
| ------------------------- | ------------------------------------------ | ---------------------------------------- | -------------------------------------------------- | --------------------------------------------- |
| version discovery         | read                                       | `codex --version`                        | selected binary                                    | version output                                |
| workspace-bound agent     | model and allowed tool effects             | `codex -C <workspace>`                   | exact workspace and accepted execution envelope    | invocation plus workspace and effect receipts |
| non-interactive agent     | model and allowed tool effects             | `codex exec --json -`                    | bounded input/output contract and event consumer   | JSONL events and final result                 |
| interactive resume        | session observation or continuation effect | `codex resume [SESSION_ID]`              | explicit intended session and current task context | resume acceptance and subsequent observations |
| cwd-scoped recent resume  | session observation or continuation effect | `codex resume --last`                    | verified cwd and intended most-recent session      | selected session identity after resume        |
| cross-cwd discovery       | read                                       | `codex resume --all`                     | legitimate need to bypass cwd filtering            | picker observation without retained content   |
| non-interactive discovery | read or continuation effect                | `codex resume --include-non-interactive` | explicit inclusion need                            | selected session identity                     |
| non-interactive resume    | model and allowed tool effects             | `codex exec resume [SESSION_ID]`         | explicit session, instruction, and output contract | event/result and effect receipts              |

## Project Use

- Prefer an explicit workspace and session identity. Treat `--last` as a local
  convenience whose cwd filter and current ordering must be verified.
- Feed bounded non-interactive instructions through standard input and use
  JSONL only when the consumer has an event schema, terminal condition, and
  redaction policy.
- A resumed session must rebind the current objective, plan revision, target
  revision, ownership, knowledge Projection, and validation. Historical state
  is not current task acceptance.
- Do not use dangerous approval, sandbox, or hook bypass options unless the
  enclosing environment is explicitly hardened and the relevant owner has
  authorized that configuration.
- Do not infer successful delegation from process start or terminal output.
  Require an explicit completion capability and independently validate the
  output.

## Version And Freshness

The installed binary reported `codex-cli 0.147.0`. Refresh this page after an
upgrade, changed `--help` output, remote app-server use, configuration/profile
change, session-selection mismatch, or an automation event-schema change. Use
local help as the final source for options on the selected binary.

## Failure And Recovery Boundaries

- If resume selects the wrong or unavailable session, stop and rediscover by
  explicit identity; do not continue several candidate sessions.
- If a non-interactive process starts but cannot deliver a terminal completion
  event, fence it and choose an accepted coordinator-only or alternate-adapter
  fallback. Terminal text is not a completion protocol.
- Before session recovery, bind an explicit accepted checkpoint and preserve
  current owned work. Resume, retry, and checkpoint fork are different actions.
- Session files and event streams can contain sensitive task content. Retain
  only authorized, purpose-minimal metadata and sanitized receipts.
- Never use configuration bypasses to compensate for unknown workspace,
  ownership, effect, or delivery state.

## Relationships

- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:post-completion-reconciliation`
- `knowledge:tool:orca-cli`
- `knowledge:tool:git`
- [AI Execution Mode Operation Governance](../../agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md)

## Retrieval Cues

`Codex CLI`, `codex exec`, `codex resume`, `codex exec resume`, `--last`,
`--all`, `--include-non-interactive`, `--json`, `-C`, `Codex session`, `Codex
subagent`.

## Unknowns And Conflicts

The official command reference and installed help can move at different rates.
No product-level atomic worker-start-and-completion guarantee was established,
and session ordering outside a verified cwd can select an unintended context.
Configured tools and permissions can materially change the effect surface.

## Invalidation And Refresh

Refresh on Codex CLI, command help, session store, remote runtime, MCP, skill,
approval, sandbox, or project tool-policy change. A stale profile supports
rediscovery only and cannot justify mutation.

## Non-Authority Boundary

This profile does not authorize model invocation, source reads or writes,
commands, network access, MCP use, session continuation, configuration bypass,
commit, integration, publication, or delivery.

## Change History

- 2026-08-13: Captured Codex CLI 0.147.0 workspace, non-interactive event, and
  session-resume surfaces with project authority and privacy boundaries.
