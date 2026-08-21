# Agent Engineering External Tool Surface Problem Report

## Scope

This report examines why exact Orca CLI, MCP, GitHub and OpenAI owner guidance
does not fit safely when it is copied directly into reusable agent
architecture. Runtime execution and provider mutation are excluded.

## Problems

### P-AETS-001 — Capability visibility is confused with project authority

- Trigger: an agent sees an installed CLI command, MCP tool or connected app
  and treats it as permission to use it.
- Impact: unintended effects, wrong targets and unreviewed access.
- Cause: capability, authority, phase admission and effect ownership are not
  represented as separate decisions at the consumer boundary.
- Disposition: `implementation-selected` through an advisory readiness role,
  default-deny bindings and explicit `authorityEffect: none`.

### P-AETS-002 — Exact provider procedure is copied into common contracts

- Trigger: exact commands, request fields or provider response assumptions are
  embedded in framework or role prose.
- Impact: common architecture drifts whenever a provider or installed version
  changes, and provider semantics become falsely project-owned.
- Cause: no explicit owner-guide layer between reusable capability profiles and
  local execution.
- Disposition: `implementation-selected` through the four-layer document
  convention and source-managed skill.

### P-AETS-003 — “Current version” has no bounded meaning

- Trigger: a CLI, plugin, connector, API and reusable knowledge profile are
  described as one current version.
- Impact: commands and schemas are selected from stale or unrelated evidence.
- Evidence: Orca app `1.4.185` was observed while the reusable Orca profile
  still records `1.4.180`; GitHub CLI `2.96.0` does not identify a connected
  app or MCP server revision.
- Disposition: `implementation-selected` through per-surface revision,
  observation time, freshness and invalidation fields.

### P-AETS-004 — Generic MCP and provider-specific APIs exceed the current schema

- Trigger: an agent tries to record every external provider as a tool in
  `external-tool-context/v1`.
- Impact: invented identifiers bypass the closed schema or force unrelated
  owner semantics into Orca/Git/GitHub entries.
- Cause: the current contract intentionally enumerates only `orca`, `git` and
  `github`.
- Disposition: `bounded-limitation`; official MCP/OpenAI guidance is source
  evidence now, while new tool IDs require a versioned schema/profile plan.

### P-AETS-005 — Reusable instructions can retain unsafe or private material

- Trigger: skills or agent profiles contain raw command output, prompt bodies,
  credentials, absolute paths, runtime handles or copied provider manuals.
- Impact: leakage, non-portability, stale instructions and hidden authority.
- Cause: skill authoring, prompt-quality metadata and tool context were not
  composed for this use case.
- Disposition: `implementation-selected` through a concise skill, local
  references, a prompt-engineering contract and privacy checks.

### P-AETS-006 — One generic agent role becomes an external-tool super-owner

- Trigger: skill routing, documentation research, permission decisions,
  execution and acceptance are assigned to one agent profile.
- Impact: role inflation and self-validation.
- Cause: the absence of a distinct report-only readiness output encourages
  behavior to accumulate in an existing coordinator or curator.
- Disposition: `implementation-selected` as the advisory
  `external-tool-surface-curator`; effect and acceptance owners stay separate.

## Non-Authority Boundary

This report selects a documentation and report-only architecture candidate. It
does not grant tool access, select runtime instructions, authorize provider
effects, accept the candidate, integrate it into another worktree or settle
resources.
