# GitHub Provider, CLI, And MCP Capability Profile

## Knowledge Identity

- Knowledge ID: `knowledge:tool:github`
- Knowledge type: `system`
- Status: `current`
- Scope: `GitHub repository provider state accessed through the GitHub API, GitHub CLI, connected applications, and GitHub MCP Server`
- Owners: `GitHub integration and delivery-governance owners`
- Tags: `GitHub, CLI, MCP, API, repository, issue, pull-request, review, Actions, checks`
- Last reviewed: `2026-08-12`
- Review cadence: `30 days or on GitHub CLI, MCP server, API, auth, or project delivery-policy change`
- Content revision: `GitHub CLI 2.96.0 observation plus official API and MCP sources 2026-08-12`

## Summary

GitHub owns hosted repository, issue, pull-request, review, check, Actions, and
provider identity state. The GitHub CLI, connected application, REST/GraphQL
API, and GitHub MCP Server are alternate access surfaces with different
capabilities, authentication, pagination, and mutation semantics. Select the
narrowest observed surface for the task and reread provider state before and
after mutation. Local Git and Orca runtime state remain separate.

## Scope And Applicability

Use this profile when a task must read or change GitHub-owned state. It covers
stable capability families and the locally observed GitHub CLI 2.96.0. It does
not assert that any particular MCP host exposes every GitHub tool, that an
authenticated account has the needed repository permission, or that provider
success implies local Git or runtime convergence.

## Knowledge Claims

| Claim ID                         | Kind        | Statement                                                                                                                                                                                   | Confidence | Source refs                                                      |
| -------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| `claim:github:provider-owner`    | fact        | GitHub provider APIs own issue, pull-request, review, check, Actions, and hosted repository observations; exact owner/repository and item identity are required for unambiguous operations. | high       | `source:github:rest-pr`, `source:github:cli-manual`              |
| `claim:github:pr-issue-split`    | fact        | Pull requests are also issues for shared fields such as labels, assignees, and milestones, so those mutations use issue semantics rather than assuming one universal PR endpoint.           | high       | `source:github:rest-pr`                                          |
| `claim:github:mcp-variance`      | fact        | GitHub MCP capability depends on configured toolsets, individual tools, read-only mode, authentication, and the host integration; default presence does not prove a needed write tool.      | high       | `source:github:mcp-server`                                       |
| `claim:github:cli-auth`          | fact        | `gh auth status` tests active account authentication per host, but authentication is not repository permission or task authority and token display must not be retained.                    | high       | `source:github:cli-auth`, `source:local:tool-governance`         |
| `claim:github:checks`            | fact        | `gh pr checks` reads CI status for one pull request and distinguishes passing, failing, pending, skipping, and cancelled states; current-branch inference should be avoided for automation. | high       | `source:github:cli-checks`                                       |
| `claim:github:reread`            | procedure   | Provider mutations require an exact repository/item target, current provider reread, bounded idempotency or duplicate detection, normalized receipt, and post-effect reread.                | high       | `source:local:branch-governance`, `source:local:tool-governance` |
| `claim:github:local-observation` | observation | GitHub CLI 2.96.0 was installed and an active authenticated GitHub host was observed on 2026-08-12; credentials and scopes were intentionally not retained.                                 | high       | `source:github:local-cli`                                        |

## Sources And Provenance

| Source ID                        | Authority           | Locator                                                                                                                  | Revision or observation                     | Supports                                                     | Limitations                                                           |
| -------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------- |
| `source:github:rest-pr`          | primary-external    | [GitHub REST pull-request endpoints](https://docs.github.com/en/rest/pulls/pulls)                                        | versioned official docs observed 2026-08-12 | `claim:github:provider-owner`, `claim:github:pr-issue-split` | Endpoint docs do not grant repository access or local task authority. |
| `source:github:cli-manual`       | primary-external    | [GitHub CLI manual](https://cli.github.com/manual/)                                                                      | official manual observed 2026-08-12         | `claim:github:provider-owner`                                | Online manual can be newer than the installed CLI.                    |
| `source:github:cli-auth`         | primary-external    | [`gh auth status`](https://cli.github.com/manual/gh_auth_status)                                                         | official manual observed 2026-08-12         | `claim:github:cli-auth`                                      | Auth state is host/account specific and mutable.                      |
| `source:github:cli-checks`       | primary-external    | [`gh pr checks`](https://cli.github.com/manual/gh_pr_checks)                                                             | official manual observed 2026-08-12         | `claim:github:checks`                                        | Does not by itself prove merge eligibility or target deployment.      |
| `source:github:mcp-server`       | primary-external    | [GitHub MCP Server](https://github.com/github/github-mcp-server)                                                         | owner repository observed 2026-08-12        | `claim:github:mcp-variance`                                  | Host configuration and enabled toolsets remain runtime facts.         |
| `source:github:local-cli`        | runtime-observation | `gh --version` and redacted `gh auth status`                                                                             | GitHub CLI 2.96.0, observed 2026-08-12      | `claim:github:local-observation`                             | Account, scope, token, and host details are deliberately excluded.    |
| `source:local:tool-governance`   | owner-document      | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md) | current branch revision                     | `claim:github:cli-auth`, `claim:github:reread`               | Project policy, not GitHub product behavior.                          |
| `source:local:branch-governance` | owner-document      | [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)         | current branch revision                     | `claim:github:reread`                                        | Delivery policy; provider capability still needs observation.         |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `GitHub integration and knowledge publication reviewer`
- Method: `official REST, CLI, and MCP owner-source comparison plus installed CLI/auth-state observation and local delivery-policy review`
- Residual uncertainty: `the active account's repository-specific permissions, enabled MCP toolsets, API rate limits, and target state vary at execution time`

## Capability Map

| Capability family     | Read or write effect                       | Representative surface                                      | Preconditions/evidence                                                         | Project use                                                        |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| identity/auth context | read                                       | connected app context, `gh auth status`, API viewer context | exact host, active account, authentication state; never retain token           | establish which host/account a request would target                |
| repository/content    | read or hosted-content mutation            | repository/content API, `gh repo`, MCP `repos`/`git`        | owner/repository, ref/SHA, permission, pagination                              | provider-side source and repository metadata                       |
| issues                | read or external mutation                  | issue API, `gh issue`, MCP `issues`                         | owner/repository, issue number, current revision, permission                   | backlog, handoff, labels, assignees, comments                      |
| pull requests/reviews | read or external mutation                  | PR/review API, `gh pr`, MCP `pull_requests`                 | base/head repositories and refs, PR number, review state, permission           | delivery, review, thread and merge-state evidence                  |
| checks and Actions    | read or external workflow mutation         | checks/Actions API, `gh pr checks`, `gh run`, MCP `actions` | exact PR/run/job, required-check policy, permission, current provider snapshot | diagnose and reconcile CI without treating it as source acceptance |
| labels/projects/orgs  | read or external mutation                  | API, `gh`, optional MCP toolsets                            | exact owner/resource, enabled toolset, permission                              | classification and project views                                   |
| generic API fallback  | read or external mutation with wider scope | `gh api`, REST/GraphQL                                      | endpoint/schema/API version, pagination, auth, idempotency/retry policy        | only when higher-level surface lacks required semantics            |

## Project Use

- Prefer the connected GitHub application for repository, issue, PR, review,
  and flat check reads when it exposes the necessary operation and receipt.
- Use `gh` for current Actions logs, check watching, or another capability not
  exposed by the connected surface. Use `gh api` only with an exact endpoint,
  version/schema understanding, pagination, and a documented fallback.
- For thread-level review state, verify resolution status and inline context;
  a flat comment list is not equivalent to unresolved-thread evidence.
- Before mutation, bind host, owner/repository, item number or ref, expected
  state, authority, and duplicate/idempotency strategy. Reread afterward.
- Keep Git commit/ref evidence, GitHub PR/check evidence, and Orca runtime
  evidence on separate axes. A push, open PR, green check, merge, and deployed
  target are distinct facts.

## Version And Freshness

The observed local CLI was GitHub CLI 2.96.0. Refresh installed help after an
upgrade or rejected option. Refresh the MCP tool inventory after host/server,
toolset, read-only, auth, or permission changes. GitHub REST is versioned;
record the selected API version for direct API integrations. Always reread the
target immediately before a write even when this page is current.

## Failure And Recovery Boundaries

- Authentication success without repository permission is `authority_missing`
  or `unsupported`, not a retry signal.
- Rate limits and transient service errors may be retryable only under bounded
  provider guidance; an uncertain write outcome must be reread before retry.
- A mutation that may have succeeded uses duplicate detection or an idempotent
  owner operation. Never submit the same comment, PR, issue, or workflow action
  blindly after a timeout.
- Merge, close, delete, release, workflow dispatch/rerun, label/reviewer change,
  and publication are external effects requiring exact targets and authority.
- Never store tokens, credential output, private repository payloads, or
  replayable authorization in reusable knowledge.

## Relationships

- `knowledge:tool:git`
- `knowledge:tool:orca-cli`
- `knowledge:operation:external-tool-context-acquisition`
- [GitHub issue operations](../../../docs/operations/github-issue-operations.md)
- [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)

## Retrieval Cues

`GitHub`, `gh`, `GitHub MCP`, `issue`, `pull request`, `review thread`, `checks`,
`Actions`, `provider reread`, `REST`, `GraphQL`, `repository permission`,
`delivery target`, `merge state`.

## Unknowns And Conflicts

The connected application, local CLI, and configured MCP host can expose
different subsets and receipt detail. The official MCP server supports
toolsets and read-only mode, but the current host configuration is a runtime
fact. Required checks, merge rules, branch protection, permissions, rate-limit
state, and deployment targets are repository/provider facts that must be
observed for each operation.

## Invalidation And Refresh

Refresh on CLI or MCP server change, tool rename/toolset change, host or account
switch, auth/permission change, API version change, repository transfer,
delivery-policy change, or any provider response that contradicts the profile.

## Non-Authority Boundary

This profile does not grant authentication, repository permission, issue/PR
scope, review acceptance, workflow authority, merge authority, source
ownership, or permission to publish an external effect.

## Change History

- 2026-08-12: Added GitHub API, CLI, connected-application, and MCP capability
  boundaries with provider reread and credential-retention rules.
