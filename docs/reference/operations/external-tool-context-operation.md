# External Tool Context Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:external-tool-context-runtime`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab-mono selection and use of Orca, Git, and GitHub through CLI, MCP, connected applications, and provider APIs`
- Owners: `tool integration, source-control, delivery, and knowledge-context owners`
- Tags: `Orca, Git, GitHub, CLI, MCP, external-tool, context, capability-gap, progressive-disclosure`
- Last reviewed: `2026-08-12`
- Review cadence: `30 days or on selected tool, runtime, repository authority, or context-contract change`
- Content revision: `external-tool-context-operation/v1 at repository baseline b7fe8c15aca1ebba58beede03af9fdfa1084f421`

## Summary

Collab-mono consumes Orca, Git, and GitHub as externally owned tools. The
project does not need their product source repositories to use their public,
documented, and locally observed surfaces. It does need a reconstructable
context that explains which tool owns each fact, which capability is required,
what was observed in the current environment, what authority applies, which
facts remain unknown, and when the information must be refreshed.

This page composes the three reusable tool profiles and the external-tool gap
procedure into a project operating view. A machine-readable
`external-tool-context/v1` record is the pre-effect evidence. Exact mutable
locators remain in the local execution envelope.

## Scope And Applicability

Use this page for worktree and terminal operations in Orca, repository and
history operations in Git, GitHub issue/PR/review/check/Actions operations, and
mixed workflows that cross those systems. It is not an Orca product
implementation plan, a Git tutorial, a grant of GitHub permission, or a
replacement for source-control, branch-operation, worktree, or issue owners.

The current dated compatibility snapshot is:

| Tool/surface            | Sanitized observation on 2026-08-12                                                | What it proves                                              | What it does not prove                                            |
| ----------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------- |
| Orca CLI/runtime        | application 1.4.180, ready runtime, advertised capability-name inventory           | selected runtime was reachable and advertised named support | product source revision, operation authority, atomic start/ack    |
| Git local binary        | Git 2.39.3 (Apple Git-146)                                                         | installed Git revision family                               | GitHub PR/CI, work ownership, semantic validity                   |
| GitHub CLI/auth surface | GitHub CLI 2.96.0 and one active authenticated host; credentials were not retained | CLI availability and authenticated host context             | repository-specific permission, enabled MCP tools, mutation scope |

Every item is an observation with a refresh trigger, not a permanent
environment guarantee.

## Projection Binding

- Projection profile ref:
  `knowledge-projection:collab-mono:external-tool-context:<target-revision>`.
- Purpose: select the minimum Orca/Git/GitHub knowledge and owner constraints
  needed for one tool-using objective.
- Intended consumers: issue pre-route, plan/assignment composer, tool adapter,
  operator, validator, and post-effect reconciler.
- Target revisions: exact repository HEAD plus current tool-profile revisions;
  runtime/provider target identities are bound separately at level 3.
- Reusable inputs: `knowledge:operation:external-tool-context-acquisition`,
  `knowledge:tool:orca-cli`, `knowledge:tool:git`, and
  `knowledge:tool:github`.
- Risk: medium by default; high for destructive source, external publication,
  merge/close, broad workflow, credential, or uncertain retry operations.
- Authority: evidence only, `authorityEffect=none`.

The projection excludes full command manuals, unrelated capability families,
credential values, raw status output, mutable runtime identifiers, absolute
paths, terminal/page handles, and product implementation assumptions. Those
exclusions keep the packet bounded and portable.

## Knowledge Claims

| Claim ID                                            | Origin  | Kind             | Statement                                                                                                                                                                  | Confidence | Source/input refs                                                                  |
| --------------------------------------------------- | ------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| `claim:external-runtime:consumer-scope`             | derived | inference        | For the selected consumer outcome, Orca product source and exact product build commit are not entry gates; public-surface evidence and current capability observation are. | high       | `knowledge:operation:external-tool-context-acquisition`, `knowledge:tool:orca-cli` |
| `claim:external-runtime:three-owner-model`          | derived | inference        | Orca owns managed runtime/workspace evidence, Git owns local repository/object/worktree evidence, and GitHub owns hosted issue/PR/review/check state.                      | high       | `knowledge:tool:orca-cli`, `knowledge:tool:git`, `knowledge:tool:github`           |
| `claim:external-runtime:availability-not-authority` | source  | procedure        | A command, MCP tool, authentication state, or advertised capability must be paired with project authority and an exact target before mutation.                             | high       | `knowledge:operation:external-tool-context-acquisition`, `source:tool-governance`  |
| `claim:external-runtime:record-before-effect`       | derived | procedure        | Material effects require a valid `external-tool-context/v1`; exact runtime binding and a fresh provider reread are then added just in time.                                | high       | `source:tool-context-contract`, `source:tool-governance`                           |
| `claim:external-runtime:gap-route`                  | source  | procedure        | Missing official information becomes a classified gap with searched evidence, risk, owner, bounded disposition, refresh trigger, and blocking decision.                    | high       | `knowledge:operation:external-tool-context-acquisition`, `source:knowledge-hook`   |
| `claim:external-runtime:no-false-atomicity`         | derived | decision-context | A CLI sequence may reduce risk through verify-act-reread, but cannot be documented as a product-level atomic transaction or durable acknowledgement unless proved.         | high       | `knowledge:tool:orca-cli`, `knowledge:operation:external-tool-context-acquisition` |

## Sources And Provenance

| Source ID                      | Authority      | Locator                                                                                                                                                   | Revision/observation                   | Supports                                                                                                                         | Limitations                                                      |
| ------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `source:tool-governance`       | owner-document | [Tool Capability Resolution Governance](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/governance.md)                     | current branch revision                | `claim:external-runtime:availability-not-authority`, `claim:external-runtime:record-before-effect`                               | Provider-neutral owner policy.                                   |
| `source:tool-context-contract` | owner-contract | [Tool Adapter And Procedural Extension Contract](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md) | `external-tool-context/v1`             | `claim:external-runtime:record-before-effect`                                                                                    | Structural/semantic validation cannot prove live provider truth. |
| `source:knowledge-hook`        | owner-document | [Context Resolution Governance](../../../artifacts/agent-loop/execution-preparation/context-resolution/governance.md)                                     | current branch revision                | `claim:external-runtime:gap-route`                                                                                               | General discovery flow, specialized here for tools.              |
| `source:orca-profile`          | reusable       | [Orca CLI capability profile](../../../artifacts/knowledge/tools/orca-cli-capability-profile.md)                                                          | reviewed 2026-08-12                    | `claim:external-runtime:consumer-scope`, `claim:external-runtime:three-owner-model`, `claim:external-runtime:no-false-atomicity` | Requires live runtime refresh.                                   |
| `source:git-profile`           | reusable       | [Git capability profile](../../../artifacts/knowledge/tools/git-capability-profile.md)                                                                    | Git 2.39.3 observation                 | `claim:external-runtime:three-owner-model`                                                                                       | GitHub/provider state remains separate.                          |
| `source:github-profile`        | reusable       | [GitHub capability profile](../../../artifacts/knowledge/tools/github-provider-cli-mcp-capability-profile.md)                                             | GitHub CLI 2.96.0 observation          | `claim:external-runtime:three-owner-model`                                                                                       | Host permissions/toolsets require execution-time observation.    |
| `source:external-procedure`    | reusable       | [External tool acquisition procedure](../../../artifacts/knowledge/operations/external-tool-context-acquisition-and-gap-resolution.md)                    | `external-tool-context-acquisition/v1` | all derived/source procedure claims                                                                                              | Does not grant runtime authority.                                |

## Reusable Knowledge Inputs

| Knowledge ID                                            | Selected content                                                                                    | Project application                                   |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `knowledge:operation:external-tool-context-acquisition` | evidence hierarchy, gap classification, progressive disclosure, consumer/product boundary           | controls discovery and unknown handling               |
| `knowledge:tool:orca-cli`                               | runtime/worktree/terminal/orchestration capabilities, lineage boundary, handle and atomicity limits | selects Orca only for managed runtime facts           |
| `knowledge:tool:git`                                    | object/ref/worktree/status/remotes and destructive boundaries                                       | selects exact local repository and revision evidence  |
| `knowledge:tool:github`                                 | provider/CLI/MCP capability variance, item identities, checks, auth and reread boundaries           | selects GitHub for hosted work-item/delivery/CI facts |

Candidate pages unrelated to these tool families were excluded. The full Orca
command guide, full Git manual, full GitHub API, raw observations, and product
source analysis were excluded from the portable projection because they exceed
the current purpose or cross the runtime/private boundary.

## Tool And Evidence Routing

| Task decision/effect                       | Primary owner/surface                    | Required companion evidence                                           | Do not infer                                          |
| ------------------------------------------ | ---------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------- |
| choose/create/inspect managed worktree     | Orca CLI/runtime                         | Git worktree inventory, actual HEAD, ownership/settlement policy      | Orca lineage equals Git base                          |
| inspect dirty/index/commit/ref state       | Git local binary                         | exact repository/worktree and project source-control policy           | clean means accepted or owned                         |
| start/send/wait on an Orca terminal/worker | Orca CLI/runtime                         | fresh handle, selected worktree, current instruction/context evidence | terminal exists means correct worker or completion    |
| read/change issue or PR                    | GitHub connected app/MCP/CLI/API         | exact host/repository/item, current provider reread, authority        | local branch or Orca card equals provider state       |
| inspect PR checks or Actions logs          | GitHub app or `gh` Actions/check surface | exact PR/run/job, required-check policy, post-read snapshot           | green checks mean merge/acceptance/deployment         |
| commit local contribution                  | Git local binary                         | owned paths, staged diff, validation, accepted target/base            | commit means push or PR                               |
| push/open/update PR                        | Git then GitHub provider                 | exact remote URL/refspec, head/base repository/ref, duplicate reread  | remote name or current branch selects delivery target |
| merge/close/release                        | owning provider plus project owner       | current state, explicit authority, post-effect reread, reconciliation | one completed axis closes all lifecycle axes          |

## Progressive Context Procedure

1. Publish level 0: objective, risk, effect ceiling, prohibited data/effects,
   and stop conditions.
2. Publish level 1: selected tool profiles/revisions, installed observations,
   required capability names, limitations, and refresh triggers.
3. Publish level 2 only at the relevant decision: capability-specific
   procedure, fallback, gap/unknown treatment, and expected evidence.
4. Create and validate `external-tool-context/v1`.
5. Immediately before an effect, construct level 3 in a local execution
   envelope: exact repository/worktree/item/handle/account binding and current
   receipts. Revalidate after any wait, navigation, target revision, auth, or
   capability change.
6. Execute once within authority. On timeout or uncertain outcome, reread
   before retry.
7. Publish level 4 normalized evidence: observed result, post-effect reread,
   duplicate/unknown status, residual gap, and reconciliation owner.

## Official-Information Gap Workflow

If the required semantics cannot be found in version-matched guidance or
official owner documentation:

1. Record the exact missing question rather than “documentation insufficient.”
2. Record searched owner sources, installed help/status, tool/server/host
   version observations, and the project owner document.
3. Classify the gap using the external-tool acquisition procedure.
4. Decide whether a read-only bounded probe can answer only the local
   availability question.
5. If the project can safely compensate, publish a dated compatibility note
   with limitations and refresh triggers; otherwise create an external-owner
   request or one consolidated human decision.
6. Block any operation whose safety depends on unproven atomicity,
   idempotency, acknowledgement, destructive recovery, target identity, or
   authority.
7. Feed reusable conclusions through a knowledge change set; do not silently
   mutate a profile from one runtime transcript.

For Orca 1.4.180, the public consumer surfaces observed here do not establish a
single atomic compare-and-start transaction or durable completion
acknowledgement. Therefore the project may use verify-act-reread with explicit
limitations for bounded operations, but must not claim those stronger
guarantees. If a future task truly requires them, route a capability/document
request to Orca's owner or implement a project-owned wrapper with tests—do not
request the Orca product source merely to continue ordinary consumer use.

## Verification And Evaluation

The composition requires revision for consumer operation because no eligible
distinct reviewer acceptance is bound to this exact page revision. Validate
each machine record with `check_external_tool_context.py`, then perform a live
preflight for the chosen surfaces. Evaluate:

- selected capability coverage;
- source and version freshness;
- exact target completeness;
- gap/unknown disposition completeness;
- privacy/portability;
- provider reread and uncertain-outcome handling;
- whether the consumer used, rejected, or found stale each selected claim.

Feedback becomes a knowledge observation/change request, contract correction,
or owner-document update. It does not retroactively grant an effect.

## Verification Record

- Decision: `revise`
- Verified by: `unsupported inherited self-attestation only; exact-candidate independent review is unbound`
- Method: `machine-record checks, bounded live preflight requirements, source/version review, and privacy boundary review`
- Residual uncertainty: `provider capabilities require a current live preflight, and this heading migration does not independently re-accept the exact page candidate`

## Execution-context Boundary

The portable consumer context includes the projection digest, selected tool
profiles and revisions, required/observed capabilities, evidence classes,
limitations, gaps, unknowns, risk, decision, and invalidation triggers. It
contains no credentials, absolute paths, mutable terminal/runtime handles, raw
output, or replayable approvals.

The local execution envelope adds exact live locators, current auth/permission
state, provider revisions, idempotency inputs, and pre/post receipts under a
runtime retention policy. It is not committed to `artifacts/knowledge` or
`docs/reference`.

## Relationships

- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:tool:orca-cli`
- `knowledge:tool:git`
- `knowledge:tool:github`
- `knowledge:system:project-knowledge-context-operation`
- [Agent Workflow](../../operations/agent-workflow.md)
- [External tool context contract](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)

## Retrieval Cues

`외부 도구 소비자`, `Orca CLI`, `GitHub MCP`, `Git context`, `공식 문서 없음`,
`tool-context record`, `capability gap`, `progressive disclosure`, `product
source not required`, `compare-and-start`, `provider reread`, `후속 작업
컨텍스트`.

## Unknowns And Conflicts

- Current repository-specific GitHub permissions and enabled MCP toolsets were
  not persisted and must be observed just in time.
- Orca's runtime capability names do not establish every command's semantics,
  atomicity, idempotency, or acknowledgement guarantee.
- Git 2.39.3 is older than current online documentation; local help governs
  version-specific flags.
- A connected application and CLI may return different detail or pagination;
  adapters must normalize without erasing uncertainty.
- No project-owned production adapter is selected by this reference page.

## Invalidation And Refresh

Refresh on Orca/Git/GitHub CLI update, Orca runtime/environment switch, MCP
host/server/toolset change, GitHub host/account/permission change, repository
target or default-base change, provider API version change, tool-profile or
contract revision, repeated undocumented behavior, or a context checker
failure.

## Non-Authority Boundary

This page cannot authorize work, tool mutation, source writes, product changes,
credential use, dispatch, push, issue/PR modification, merge, close, cleanup,
or publication. A valid context proves only that evidence selection and known
gaps are structurally ready for the separately authorized operation.

## Change History

- 2026-08-12: Published the Collab-mono consumer operating model for Orca,
  Git, and GitHub, including progressive disclosure, dated compatibility,
  source-gap routing, and the external-tool context gate.
