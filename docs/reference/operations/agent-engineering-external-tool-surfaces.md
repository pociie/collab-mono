# Agent Engineering External Tool Surfaces

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agent-engineering-external-tool-surfaces`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `consumer-side CLI, API, MCP, connected-app, and owner-guide use by agent engineering`
- Owners: `owner:tool-integration`, with provider and project effect owners retaining their own decisions
- Tags: `agent-engineering, external-tool, Artifact-Plugin, CLI, API, MCP, Orca, Codex, Git, GitHub, Docker, adapter, skill, capability, authority`
- Last reviewed: `2026-09-05`
- Review cadence: `30 days or on provider, plugin, CLI, schema, permission, or project-policy change`
- Content revision: `agent-engineering-external-tool-surfaces/plugin-profile-v2`

## Summary

Agent engineering needs current, exact provider information, but provider
manuals, installed versions and visible tools cannot safely become common
architecture or project authority. This procedure composes project policy,
task-selected Artifact Plugin profiles, current owner guidance and installed observation
into portable readiness evidence while keeping mutable execution data local.

## Scope And Applicability

Use this page when selecting or documenting an externally owned CLI, API, MCP,
connected-app or local tool for a reusable skill, agent profile, adapter or
planned operation. It covers the workspace-agent, source-collaboration, and
container-build packages plus generic MCP/OpenAI evidence as source families.
Runtime execution, provider mutation, product implementation,
credential management and hard enforcement are outside this slice.

## Decision

Externally owned tools are managed as a four-layer composition, not as prompt
text and not as one universal adapter:

| Layer                                                 | Owns                                                                                              | Must not own                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| common loop contract                                  | capability intent, effect class, evidence, target, stop and reconciliation semantics              | provider commands, credentials, session handles, permissions |
| task-selected Artifact Plugin and adapter manifest    | reusable capability vocabulary, scoped Skill/rubric, supported surfaces, normalized input/output/error mapping | assignment, approval, acceptance, current provider state |
| version-matched owner guide or official documentation | exact CLI/API/MCP syntax, current fields, limits, version meaning and provider failure behavior   | project authority or project acceptance                      |
| local execution envelope and receipt                  | exact mutable target, current auth/permission observation, attempt identity, pre/post observation | portable knowledge or reusable instructions                  |

The first three layers can produce a portable
`external-tool-context/v2`. The fourth remains runtime-private. Tool
availability is evidence of capability only. It never proves authorization,
correct target selection, successful effect, acknowledgement, acceptance, or
settlement.

## Knowledge Claims

| Claim ID                                      | Origin  | Kind       | Statement                                                                                                                                   | Confidence | Source/input refs                                                                |
| --------------------------------------------- | ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| `claim:agent-tool:availability-not-authority` | derived | constraint | Installed or advertised capability does not grant project authority, phase admission or effect ownership.                                   | high       | `source:tool-governance`, `source:mcp-tools`, `source:openai-model-guidance`     |
| `claim:agent-tool:four-layer-separation`      | derived | interface  | Common semantics, reusable profiles/adapters, exact owner procedure and local execution evidence have different owners and retention rules. | high       | `source:tool-governance`, `source:tool-adapter-contract`                         |
| `claim:agent-tool:version-is-per-surface`     | derived | procedure  | CLI, plugin, connector, MCP server and API revisions remain separate unless their owner publishes compatibility.                            | high       | `source:orca-owner-guide`, `source:github-mcp-toolsets`                          |
| `claim:agent-tool:least-toolset`              | source  | procedure  | Agent tool exposure should be narrowed to the relevant capabilities and include explicit input, output, error and stopping semantics.       | high       | `source:mcp-tools`, `source:github-mcp-toolsets`, `source:openai-model-guidance` |
| `claim:agent-tool:closed-schema-gap`          | project | constraint | The portable context accepts Orca, Codex, Git, GitHub, and Docker through exact domain Plugin IDs; other provider IDs require a versioned package and schema migration. | high       | `source:tool-adapter-contract`                                                   |
| `claim:agent-tool:qualification-boundary`     | project | interface  | Lifecycle qualification, provider-specific detail mapping, private inspection and activation authority remain separate surfaces.            | high       | `source:tool-qualification`, `source:tool-adapter-contract`                      |

## Sources And Provenance

| Source ID                      | Authority         | Locator                                                                                                                               | Revision/observation                         | Supports                                                                                 | Limitations                                                      |
| ------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `source:tool-governance`       | owner-document    | [Tool Capability Resolution Governance](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md) | current branch                               | authority/effect and common/adapter boundaries                                           | provider-neutral                                                 |
| `source:tool-adapter-contract` | owner-contract    | [Tool Adapter Contract](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)      | `external-tool-context/v2`                   | portable record, evidence classes and closed vocabulary                                  | no live truth or authority                                       |
| `source:orca-owner-guide`      | primary-external  | version-matched guide returned by the public Orca CLI                                                                                 | installed app `1.4.185`, observed 2026-08-20 | exact installed CLI surface and version meaning                                          | mutable environment observation; no public stable URL            |
| `source:mcp-tools`             | primary-external  | [MCP tools specification](https://modelcontextprotocol.io/specification/draft/server/tools)                                           | draft observed 2026-08-20                    | tool discovery/schema and safety responsibilities                                        | draft and server-specific variance                               |
| `source:github-mcp-toolsets`   | primary-external  | [GitHub MCP toolset guidance](https://docs.github.com/en/copilot/how-tos/provide-context/use-mcp-in-your-ide/configure-toolsets)      | observed 2026-08-20                          | capability narrowing                                                                     | does not prove installed server/plugin revision or permission    |
| `source:openai-model-guidance` | primary-external  | [OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model)                                                   | observed 2026-08-20                          | relevant-tool selection, descriptions, handoff, stop and evaluation guidance             | provider/model-specific and changeable                           |
| `source:openai-codex-mcp`      | primary-external  | [Codex MCP documentation](https://developers.openai.com/codex/extend/mcp/)                                                            | observed 2026-08-20                          | Codex MCP configuration, inventory and timeout meaning                                   | configuration does not prove initialization or tool-call success |
| `source:tool-qualification`    | project procedure | [Tool Adapter Qualification](tool-adapter-qualification.md)                                                                           | v1 candidate                                 | provider documentation convention, lifecycle stages, evidence and internal-tool boundary | report-only; no activation authority                             |

## Required Record Convention

Every material agent-engineering tool selection records:

1. consumer objective, six-mode route, risk, requested effect and authority
   ceiling;
2. selected tool and surface, required capabilities, and explicit non-scope;
3. project owner policy, reusable knowledge profile, version-matched owner
   guide or official documentation, and installed observation when relevant;
4. observation time, owner revision or installed version, freshness status,
   invalidation triggers, conflicts, unknowns and missing capabilities;
5. reviewed adapter or operation-binding reference, exact output/error
   contract and bounded fallback;
6. privacy classification, validation result, acceptance owner and the
   statement `authorityEffect: none`.

Do not store command transcripts, raw MCP responses, prompt bodies, private
reasoning, credentials, absolute paths, terminal identifiers, approval tokens,
or other mutable handles in the portable record.

## Evidence Order

Evidence is composed by responsibility, not collapsed into one precedence
list:

1. project owner documents decide what the project permits and what evidence
   it requires;
2. task-selected Artifact Plugin profiles state provider-neutral capabilities,
   version observations, use rubrics, and known limitations;
3. version-matched owner guides or current official documentation decide exact
   provider syntax and response meaning;
4. installed observations establish only what the selected environment
   advertises now;
5. compatibility notes preserve bounded discrepancies without rewriting
   provider or project policy.

Conflicting facts remain explicit. A newer provider guide cannot widen project
authority, and a project rule cannot redefine provider response semantics.

## Source Families

### Workspace and agent operations

- Select `tooling/workspace-agent-operations` for Orca/Codex capabilities and
  limitations, then disclose only the relevant profile section.
- Query the public CLI's bundled, version-matched owner guide immediately
  before exact command construction. The observed Orca application version on
  2026-08-20 was `1.4.185`; this is an observation, not a compatibility promise.
- Keep worktree lineage, terminal handles, browser page IDs and orchestration
  Run identifiers in the local envelope.
- Orca state does not choose a Git base, GitHub target or project authority.

### MCP

- Treat advertised tools as model-controlled capabilities whose schemas and
  annotations are untrusted input until validated.
- Bind only the smallest required toolset. Record tool name, input schema,
  expected output/error shape, access boundary and confirmation requirement.
- MCP discovery or tool visibility does not authorize invocation. Host,
  connector, plugin and project permission decisions remain separate.
- Use the current [MCP tools specification](https://modelcontextprotocol.io/specification/draft/server/tools)
  as owner semantics and a provider-specific guide for the concrete server.

### Source collaboration

- Select `tooling/source-collaboration`, then choose Git or GitHub and one
  surface for the exact capability. An alternate surface is fallback only when
  the operation policy permits it and target/auth evidence is reread.
- The locally observed GitHub CLI version on 2026-08-20 was `2.96.0`; it does
  not establish connected-app or MCP revision parity.
- Restrict MCP exposure to the required toolsets or individual tools using
  current [GitHub MCP toolset guidance](https://docs.github.com/en/copilot/how-tos/provide-context/use-mcp-in-your-ide/configure-toolsets).
- Provider success must be followed by the project-required state reread and
  receipt. It does not settle Orca or Git resources.

### OpenAI agent tool guidance

- OpenAI model or API guidance is an official-owner source for OpenAI-specific
  tool selection and prompt/tool interface behavior, not project permission.
- Expose only tools relevant to the task; describe expected return fields,
  types and errors; state approval, retry, stopping and handoff boundaries; and
  evaluate the final answer as well as intermediate program output. See
  [OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model).
- The current `external-tool-context/v2` vocabulary binds Orca and Codex to
  `tooling/workspace-agent-operations`, Git and GitHub to
  `tooling/source-collaboration`, and Docker to
  `tooling/container-build-delivery`. Other OpenAI/API surfaces remain source
  evidence until a domain package extension is owner-qualified.

For Codex MCP diagnosis, distinguish configuration, server startup, inventory
visibility and successful tool calls. User or trusted-project `config.toml`,
`codex mcp list`, the TUI `/mcp` inventory, server startup timeout and per-tool
timeout have different meanings in the current official
[Codex MCP documentation](https://developers.openai.com/codex/extend/mcp/).
None proves Orca worker readiness or project authority.

## Internal Engineering Tool Boundary

Use `apps/tools/tool-surface-doctor` when repeated provider lifecycle ambiguity
needs deterministic evaluation or sanitized local inspection. The private CLI
implements a hexagonal internal-tool boundary:

- domain owns canonical lifecycle results and qualification policy;
- application owns evaluate and inspect ports;
- outbound adapters own the closed Orca/Codex read-only command mapping;
- inbound CLI owns bounded JSON-file and agent-safe output handling;
- composition wires the provider adapters without exporting a package API.

Its `inspect` command is inventory only. Its `evaluate` command consumes the
portable qualification contract. Neither performs a runtime probe, sends
terminal input, mutates MCP configuration, creates/stops/releases a worker,
changes Git, or grants an effect. Reusable provider procedure stays in skills
and version-matched owner guides rather than the common domain.

## Agent And Skill Composition

Use the source-managed
`external-tool-surface-management` skill when an agent must select, refresh or
document an external tool surface. Bind
`external-tool-surface-curator` only when the work needs the distinct
`external-tool-surface-readiness-report` output. The role is advisory and
report-only; it cannot invoke a mutating surface, grant access, approve an
effect, accept a candidate or settle a resource.

Use the generic `tool-surface-doctor` skill after surface selection when
qualification, failed-stage diagnosis or archive/release separation is needed.
Provider-specific skills, such as Orca orchestration execution, consume its
result and still run their own current-guide and authority gates.

Work-area MCP manifests remain empty by default. Add a binding only when a
reviewed adapter manifest and capability ID exist and the consuming role's
authority envelope permits the effect. Do not copy exact commands, secrets or
session data into an agent profile or MCP manifest.

## Compatibility And Gap Handling

Classify missing information as `official_missing`, `version_unverified`,
`surface_undocumented`, `capability_unavailable` or
`project_policy_missing`. Record searched evidence, blocking state, owner,
disposition and refresh trigger. Permitted dispositions are the bounded set in
the tool-adapter contract; absence of evidence never defaults to permission.

The present compatibility limitations are:

- package profiles record dated compatibility observations, while exact syntax
  still requires current provider help or a version-matched owner guide;
- GitHub CLI, connected-app and MCP revisions are separate and must not be
  treated as one version;
- a generic MCP server or unlisted provider is not a tool ID; adding one
  requires a domain package, schema/profile migration, tests, and owner
  acceptance;
- this slice intentionally excludes runtime execution, runtime adapter
  implementation and automatic permission enforcement.

## Validation And Promotion Boundary

Validate portable contexts with the tool-adapter checker, role/profile changes
with agent-composition fitness, and reusable instruction metadata with the
prompt-engineering contract checker. These checks prove declared shape and
local invariants only. Promotion to runtime enforcement needs representative
pilots, false-positive/negative review, permission and effect-owner evidence,
rollback, and a separate lifecycle decision.

## Relationships

- `knowledge:operation:external-tool-context-runtime`
- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:operation:tool-adapter-qualification`
- `tooling/workspace-agent-operations`
- `tooling/source-collaboration`
- `tooling/container-build-delivery`
- `knowledge:ai:prompt-design-quality-engineering`
- [Agent Workflow](../../operations/agent-workflow.md)
- [External Tool Surface Management Skill](../../../artifacts/agents/agent-operation/skill/external-tool-surface-management/SKILL.md)
- [Tool Surface Doctor Skill](../../../artifacts/agents/agent-operation/skill/tool-surface-doctor/SKILL.md)

## Retrieval Cues

`external owner surface`, `agent tool incompatibility`, `Orca CLI version`,
`MCP toolset`, `GitHub MCP`, `OpenAI tool guidance`, `adapter pattern`, `tool
skill`, `availability is not authority`, `owner guide`, `current version`,
`runtime excluded`.

## Unknowns And Conflicts

- The reusable Orca profile observation trails the installed Orca app.
- No installed GitHub MCP server/plugin revision was selected or observed.
- Generic MCP and OpenAI are source families but not current tool-context IDs.
- Provider guidance can change independently of project policy and reusable
  profiles; conflicts must remain source-scoped.

## Invalidation And Refresh

Refresh on Orca/CLI update, MCP specification or server/toolset change,
GitHub plugin/connector/API change, OpenAI model/tool guidance change, project
authority change, tool-adapter schema change, repeated compatibility failure,
or a selected capability absent from current owner guidance.

## Non-Authority Boundary

This page cannot authorize tool use, data access, writes, delegation, provider
effects, runtime activation, acceptance, integration or settlement. Its dated
version observations and readiness records are evidence only.

## Change History

- 2026-08-20: Added the four-layer owner-surface convention, source families,
  agent skill/role composition, compatibility gaps and runtime-excluded
  promotion boundary.
- 2026-08-20: Added qualification lifecycle, official Codex MCP evidence and
  private tool-surface-doctor boundary.
