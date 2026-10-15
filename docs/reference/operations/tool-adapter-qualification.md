# Tool Adapter Qualification

## Knowledge Identity

- Knowledge ID: `knowledge:operation:tool-adapter-qualification`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `qualifying external CLI, API, and MCP adapter surfaces for internal engineering use`
- Owners: `owner:tool-integration`, with provider, assignment, effect,
  validation, acceptance, source-control, and settlement authority remaining
  separate
- Tags: `external-tool, adapter, qualification, CLI, API, MCP, readiness, evidence, internal-tool, skill`
- Last reviewed: `2026-08-20`
- Review cadence: `on provider guide/version, adapter contract, failure vocabulary, or retention-policy change`
- Content revision: `tool-adapter-qualification/v1-candidate`

## Summary

Engineering treats an external tool as a provider-owned surface behind a
project-owned port. A qualification record proves only the lifecycle stages
supported by current evidence for one adapter revision and target class. It
does not make the provider part of the common architecture and does not grant
permission to use the capability.

The reusable pattern is:

```text
common capability and evidence semantics
  -> provider qualification document
  -> versioned adapter and application port
  -> private read-only doctor
  -> sanitized qualification record
  -> separate owner decision
```

## Scope And Applicability

Use this page when an external CLI, API, MCP, agent runtime, or orchestration
surface needs a reusable adapter qualification, failed-stage diagnosis, or
internal read-only inspection boundary. It applies before material reliance on
one exact adapter revision and target class.

It does not define product runtime, perform a live capability probe, mutate
provider configuration, grant permission, or replace provider documentation.
Runtime-private attempts and provider effects require their own admitted
workflow.

## Knowledge Claims

| Claim ID                                           | Origin      | Kind       | Statement                                                                                                    | Confidence | Source/input refs                                   |
| -------------------------------------------------- | ----------- | ---------- | ------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------- |
| `claim:tool-qualification:stage-independence`      | project     | constraint | Readiness, acknowledgement, output, completion, closure, archive and release remain independently evidenced. | high       | `source:tool-governance`, `source:orca-pilot`       |
| `claim:tool-qualification:provider-boundary`       | derived     | interface  | Common semantics, provider mapping, internal diagnosis and effect authority require different owners.        | high       | `source:tool-governance`, `source:adapter-contract` |
| `claim:tool-qualification:unknown-not-success`     | project     | constraint | Missing evidence remains unknown and cannot qualify a required capability.                                   | high       | `source:adapter-contract`                           |
| `claim:tool-qualification:inventory-not-readiness` | derived     | constraint | Version, status and MCP inventory observations do not prove session, protocol, agent or task readiness.      | high       | `source:codex-mcp`, `source:orca-guides`            |
| `claim:tool-qualification:release-not-archive`     | observation | constraint | The first Orca smoke released its worker without a preserved output archive.                                 | high       | `source:orca-pilot`                                 |

## Sources And Provenance

| Source ID                 | Authority        | Locator                                                                                                                               | Revision/observation            | Supports                                                | Limitations                                           |
| ------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| `source:tool-governance`  | owner-document   | [Tool Capability Resolution Governance](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md) | current candidate               | common/adapter/tool/authority separation                | provider-neutral; no live truth                       |
| `source:adapter-contract` | owner-contract   | [Tool Adapter Contract](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)      | qualification v1 candidate      | closed lifecycle, failures, privacy and checker         | report-only                                           |
| `source:orca-guides`      | primary-external | installed version-matched Orca `orca-cli` and `orchestration` guides                                                                  | app 1.4.185 observed 2026-08-20 | exact installed CLI and wait/release meaning            | mutable local observation                             |
| `source:codex-mcp`        | primary-external | [Codex MCP documentation](https://developers.openai.com/codex/extend/mcp/)                                                            | observed 2026-08-20             | configuration, inventory and timeout semantics          | provider-specific and changeable                      |
| `source:orca-pilot`       | project report   | [Orca capability smoke](../../report/orca-orchestration-execution-adoption/pilot-2026-08-20.md)                                       | 2026-08-20 sanitized report     | failed/unknown stages, coordinator stop and archive gap | one bounded unsuccessful attempt; root cause unproven |

## Boundary Allocation

| Surface                   | Owns                                                                                                | Must not own                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| loop architecture         | capability intent, stage/result vocabulary, normalized failures, evidence and authority separation  | exact provider commands, auth, mutable handles, provider guarantees       |
| provider adapter          | exact CLI/API/MCP mapping, version meaning, authentication, response mapping, provider detail codes | project assignment, phase, approval, acceptance or integration            |
| internal engineering tool | bounded read-only discovery, sanitization, deterministic evaluation, regression fixtures            | provider mutation, source authority, runtime settlement or promotion      |
| skill/operator reference  | when to invoke the tool, where to obtain current owner guidance, stop/fallback procedure            | duplicated reusable policy, copied long command manuals, hidden authority |
| private runtime evidence  | raw output, prompts, transcripts, handles and local locators under retention policy                 | portable publication by default                                           |
| portable qualification    | sanitized refs, stage results, limitations, root-cause certainty and fallback                       | secrets, local paths, raw output or proof not actually observed           |

## Required Documentation Convention

Every provider qualification page or skill reference uses the following eight
sections. A missing section is a documented gap, not an invitation to infer a
default.

### 1. Identity

Record provider and surface identity, exact installed version/fingerprint,
target class, version-matched owner guide, official documentation, observation
date, refresh trigger and owner. Command availability alone is not
compatibility.

### 2. Capability Mapping

Map each project capability to one exact provider operation, required input,
observable result, unsupported behavior and effect class. Keep read and mutate
capabilities separate. An alternate shell command is not an implicit fallback.

### 3. Readiness Model

Model process start, session report, protocol initialization, capability
negotiation, agent readiness, and input acceptance independently. For Codex
MCP, configuration presence, server startup, tool inventory and per-tool call
success are different observations. For Orca workers, terminal creation, TUI
idle, instruction transport and instruction acknowledgement are different.

### 4. Deadline And Retry

Declare deadlines per stage and the evidence that makes a deadline terminal.
A bounded wait timeout is normally a liveness checkpoint, not worker failure.
Retry only after classifying external outcome and changing or consuming the
bounded retry fingerprint. Record the stop initiator separately.

### 5. Evidence And Retention

Keep raw provider output private and policy bounded. Create a sanitized
portable projection containing stable refs and outcomes only. Capture required
output before release, then verify archive creation independently. Release
success cannot repair missing archive evidence.

### 6. Failure Normalization

Use a common category such as `timeout`, `degraded`,
`external_outcome_unknown`, `lifecycle_rejected`, `release_rejected`, or
`capability_unproven`, plus a provider detail code such as
`session_not_reported`. Record root cause as `confirmed`, `suspected`, or
`unproven`. Confirm provider failure only from provider-owned evidence.

### 7. Fallback

Choose exactly one bounded fallback: report-only, typed no-op, alternate
adapter, fail-closed, or none after successful qualification. The fallback may
reduce effects but cannot widen the assignment or capability envelope.

### 8. Validation And Promotion

Require positive, unsupported, degraded, unknown, privacy, retry and
archive/release fixtures. A new adapter begins report-only. Promotion requires
representative current evidence, rollback, independent validation and a named
owner decision; successful syntax checks or one smoke run are insufficient.

## Current Official Surface Notes

The installed Orca binary owns its exact public command grammar through
version-matched `orca-cli` and `orchestration` guides. Project artifacts retain
capability mappings and sanitized observations, not a copied manual.

Official Codex documentation places MCP configuration in user or trusted
project `config.toml`, exposes configured servers through `codex mcp list` and
the TUI `/mcp` view, and distinguishes server startup timeout from tool-call
timeout. `required = true` changes startup behavior, but does not prove that a
server initialized or a tool call succeeded. Consult the current official
[Codex MCP documentation](https://developers.openai.com/codex/extend/mcp/)
before interpreting these fields.

These are dated provider facts, not project authority. Local inspection must
report version/config/tool inventory separately from live worker readiness.

## Phase 3 Failure Interpretation

The 2026-08-20 Orca/Codex smoke verified placement, input transport, Dispatch
closure, and resource release. It did not observe an exact instruction-digest
acknowledgement, verified output, `worker_done`, or a preserved output archive.
The coordinator ended the bounded observation; therefore the causal chain is
`unproven` and provider failure is not confirmed. The reusable failed fixture
keeps these stage results rather than reducing them to a single timeout.

## Operating Procedure

1. Resolve six-mode structure and all separate authority gates.
2. Read the provider's current official docs and installed owner guide.
3. Select the exact adapter manifest, revision, target class and required
   stages.
4. Run the internal doctor only for bounded read-only inspection or evaluation.
5. Keep raw observations private and construct the sanitized qualification.
6. Validate schema, semantic rules, privacy boundary and adapter fingerprint.
7. Choose fallback or submit the evidence to the named activation/promotion
   owner.
8. Requalify on version, guide, target, capability, policy or failure-fingerprint
   drift.

## Relationships

- `knowledge:operation:agent-engineering-external-tool-surfaces`
- `knowledge:operation:orca-orchestration-execution-adoption`
- `knowledge:operation:external-tool-context-runtime`
- [Tool Surface Doctor Skill](../../../artifacts/agents/agent-operation/skill/tool-surface-doctor/SKILL.md)
- [Orca Orchestration Execution Skill](../../../artifacts/plugins/tooling/workspace-agent-operations/skills/orca-orchestration-execution/SKILL.md)
- [Tool Surface Doctor Package](../../../apps/tools/tool-surface-doctor/README.md)

## Retrieval Cues

`external tool qualification`, `adapter readiness`, `Orca Codex MCP startup`,
`session not reported`, `Task acknowledgement`, `worker_done missing`, `release
without archive`, `internal engineering tool`, `tool surface doctor`, `unknown
not success`.

## Unknowns And Conflicts

- The first Orca/Codex attempt did not prove whether MCP initialization,
  provider session reporting, prompt injection timing, or another boundary was
  causal.
- `codex doctor --json` did not succeed within the doctor's bounded local
  inspection on 2026-08-20; this does not prove Codex runtime failure.
- Provider guides and installed behavior can drift after the dated
  observations.
- No representative successful Orca qualification or independent promotion
  decision exists in this slice.

## Invalidation And Refresh

Refresh the qualification on adapter revision, provider version/guide,
target-class, required capability, timeout/retry, evidence-retention, privacy,
failure-vocabulary, worktree policy, or repeated-fingerprint change. Stop
material reliance until affected required stages are re-evaluated.

## Non-Authority Boundary

This page, a skill invocation, doctor output, qualification result, Orca
runtime status, Codex doctor status, or MCP inventory has `authorityEffect:
none`. None grants repository writes, provider mutation, worker dispatch,
approval, acceptance, integration, promotion, release, or phase transition.

## Change History

- 2026-08-20: Added the provider documentation convention, lifecycle
  qualification, failed Orca fixture interpretation, internal doctor boundary,
  official Codex MCP source and non-authority rules.
