# External Tool Context Acquisition And Gap Resolution

## Knowledge Identity

- Knowledge ID: `knowledge:operation:external-tool-context-acquisition`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `version-aware discovery, selection, validation, progressive disclosure, and gap handling for external CLI, MCP, API, and runtime tools`
- Owners: `tool integration governance and knowledge publication owners`
- Tags: `external-tool, CLI, MCP, API, capability, source-gap, compatibility, progressive-disclosure`
- Last reviewed: `2026-09-04`
- Review cadence: `90 days or on tool, contract, or source-policy change`
- Content revision: `external-tool-context-acquisition/plugin-profile-routing-v2`

## Summary

An external tool is usable only after the task's required capability is mapped
to a currently observed surface, the evidence hierarchy is reconciled, and
missing or conflicting information receives an explicit disposition. Reusable
external-surface capability claims and use rubrics belong in domain-oriented
Artifact Plugin packages; project-specific tool composition
belongs in `docs/reference/**`; exact mutable locators and credentials stay in
runtime-only storage. Missing official documentation produces a bounded gap
record, never an invented capability or an implicit product-source project.

## Scope And Applicability

Apply this procedure before a material operation through a CLI, MCP server,
provider API, SDK, desktop runtime, or automation. It supports consumer-side
use of externally owned products. It does not require access to the product's
source repository unless the selected task is explicitly to change, build, or
ship that product.

## Knowledge Claims

| Claim ID                                      | Kind      | Statement                                                                                                                                                                                                   | Confidence | Source refs                                                     |
| --------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------- |
| `claim:tool-context:capability-first`         | procedure | Start from the required capability and effect, then select a surface; the existence of a command or MCP tool is not task authority.                                                                         | high       | `source:local:tool-governance`, `source:local:knowledge-policy` |
| `claim:tool-context:evidence-hierarchy`       | procedure | Reconcile version-matched owner guidance, official documentation, installed help/status, project owner policy, and just-in-time provider state; record where they differ instead of blending them.          | high       | `source:local:knowledge-policy`, `source:orca:version-guide`    |
| `claim:tool-context:consumer-source-boundary` | fact      | Product source and build commits are required for product implementation, but not for bounded consumer operation through a documented and observed public surface.                                          | high       | `source:local:tool-governance`, `source:github:mcp-owner`       |
| `claim:tool-context:gap-is-data`              | procedure | When official coverage is missing, retain the missing topic, searched sources, installed observation, risk, owner, expiry, bounded probe or change-request route, and a fail-closed decision when material. | high       | `source:local:knowledge-policy`, `source:local:knowledge-hook`  |
| `claim:tool-context:progressive-disclosure`   | procedure | Disclose a safety/authority header and tool descriptor first, capability procedure at the decision point, exact runtime binding immediately before effect, and completion evidence after the effect.        | high       | `source:local:knowledge-hook`, `source:local:tool-governance`   |
| `claim:tool-context:surface-variance`         | fact      | MCP hosts and toolsets can expose different capabilities, so server existence or a generic tool list does not prove the selected host's current tool availability.                                          | high       | `source:github:mcp-owner`, `source:orca:version-guide`          |

## Sources And Provenance

| Source ID                       | Authority           | Locator                                                                                                                  | Revision or observation                    | Supports                                                                                                                          | Limitations                                                       |
| ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `source:local:tool-governance`  | owner-document      | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md) | current branch revision                    | `claim:tool-context:capability-first`, `claim:tool-context:consumer-source-boundary`, `claim:tool-context:progressive-disclosure` | Provider-neutral; does not enumerate current provider capability. |
| `source:local:knowledge-policy` | owner-document      | [Knowledge repository policy](../governance/knowledge-repository-policy.md)                                              | current branch revision                    | `claim:tool-context:capability-first`, `claim:tool-context:evidence-hierarchy`, `claim:tool-context:gap-is-data`                  | Publication policy, not runtime readiness.                        |
| `source:local:knowledge-hook`   | owner-document      | [Context Resolution Governance](../../agent-loop/execution-preparation/context-resolution/governance.md)                 | current branch revision                    | `claim:tool-context:gap-is-data`, `claim:tool-context:progressive-disclosure`                                                     | Requires specialization for external tools.                       |
| `source:orca:version-guide`     | runtime-observation | `orca skills get orca-cli`                                                                                               | installed binary guide observed 2026-08-12 | `claim:tool-context:evidence-hierarchy`, `claim:tool-context:surface-variance`                                                    | Local installation; refresh after runtime change.                 |
| `source:github:mcp-owner`       | primary-external    | [GitHub MCP Server](https://github.com/github/github-mcp-server)                                                         | owner repository observed 2026-08-12       | `claim:tool-context:consumer-source-boundary`, `claim:tool-context:surface-variance`                                              | Host configuration and granted permissions remain local facts.    |

## Acquisition Procedure

### 1. Freeze the need

Record the objective, target revision, operation class, required capabilities,
effect class, risk, intended consumer, and failure concerns. Do not begin by
listing every tool command.

### 2. Resolve evidence in order

1. Read the selected project's authority and safety owners.
2. Run Plugin Capability Resolution and bind an exact package ID and version.
3. Read only the selected package capability profile and version-matched owner
   guidance when the tool supplies it.
4. Consult official product/protocol documentation for stable semantics.
5. Observe installed version, help, advertised capabilities, authentication
   state, and selected host/runtime without retaining secrets.
6. Immediately before a mutation, reread the exact target and provider state.

No source class replaces another: official documentation explains supported
semantics, installed output explains local availability, project documents
explain authority, and provider rereads explain current target state.

### 3. Classify every missing fact

Use one of:

- `official_missing`: the owner has no discoverable documentation for the
  required topic;
- `version_unverified`: documentation exists but cannot be tied to the
  installed revision;
- `surface_undocumented`: the observed CLI/MCP/API behavior is absent from the
  owner material;
- `capability_unavailable`: the selected host/runtime does not advertise or
  permit the required capability;
- `project_policy_missing`: the tool can act, but this repository has no owner
  decision for the effect.

### 4. Choose a bounded disposition

- Use a non-mutating empirical probe when it can establish availability
  without pretending to establish product guarantees.
- Publish a dated compatibility note only when its version, environment,
  limitations, invalidation trigger, and reviewer are explicit.
- File a knowledge change request for reusable missing coverage.
- Route a product documentation or capability request to the external owner
  when the project cannot safely compensate.
- Ask a human or block when the unknown affects target identity, authority,
  destructive behavior, acknowledgement, or recovery.

The absence of product source is not itself a gap for consumer operation. It
becomes a blocker only when the selected outcome requires product internals,
rebuilding the product, or a guarantee the public surface cannot provide.

## Progressive Disclosure Model

| Level | Disclosed content                                                                | Persistence boundary                  | Stop condition                                      |
| ----- | -------------------------------------------------------------------------------- | ------------------------------------- | --------------------------------------------------- |
| 0     | authority ceiling, prohibited effects, risk, sensitive-data boundary             | portable task context                 | missing authority or unsafe data                    |
| 1     | selected tool IDs, versions, capability names, source revisions, limitations     | portable context/reference            | required capability absent or stale                 |
| 2     | capability-specific procedure, preconditions, fallback, validation               | portable context                      | blocking gap or unresolved conflict                 |
| 3     | exact repository/worktree/PR/terminal/provider locators and current receipts     | runtime-only local execution envelope | target drift, stale handle, auth/permission failure |
| 4     | normalized effect receipt, reread result, unknown/duplicate/reconciliation state | approved evidence boundary            | uncertain external outcome remains unresolved       |

Levels are cumulative only as needed. Runtime locators, tokens, mutable
handles, raw outputs, and replayable approvals never move back into reusable
knowledge.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `tool-context publication owner`
- Method: `project governance reconciliation, version-matched Orca guide review, official GitHub MCP comparison, privacy and authority-boundary review`
- Residual uncertainty: `individual hosts, accounts, permissions, remote runtimes, and future versions require just-in-time observation`

## Relationships

- `tooling/workspace-agent-operations`
- `tooling/source-collaboration`
- `tooling/container-build-delivery`
- `knowledge:operation:task-context-knowledge-reuse`
- [Tool Adapter And Procedural Extension Contract](../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)

## Retrieval Cues

`external tool context`, `CLI capability`, `MCP tool`, `official docs missing`,
`version mismatch`, `capability gap`, `tool selection`, `progressive disclosure`,
`consumer-side integration`, `bounded probe`, `knowledge change request`.

## Unknowns And Conflicts

An owner may document a capability that the selected host does not expose, or
the installed surface may precede its public documentation. A successful
non-mutating probe establishes only the observed case. Undocumented mutation,
atomicity, idempotency, acknowledgement, and destructive recovery guarantees
remain unknown unless the owner surface or a project-owned wrapper proves them.

## Invalidation And Refresh

Refresh when the selected binary, MCP host/server, provider API version,
authentication method, advertised capability set, project authority policy, or
tool-context contract changes; also refresh after any observed mismatch or
repeated undocumented workaround.

## Non-Authority Boundary

This procedure cannot grant tool availability, credentials, repository access,
work scope, source ownership, mutation authority, product guarantees, or
acceptance. It can only produce evidence and a readiness recommendation.

## Change History

- 2026-08-12: Established consumer-side capability acquisition, progressive
  disclosure, and explicit official-documentation gap handling.
- 2026-09-04: Moved reusable external-tool profiles and use rubrics into
  domain-oriented Artifact Plugin packages and made Plugin discovery precede
  Tool binding.
