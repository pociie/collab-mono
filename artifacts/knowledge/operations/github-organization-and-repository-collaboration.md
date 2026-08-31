# GitHub Organization And Repository Collaboration

## Knowledge Identity

- Knowledge ID: `knowledge:operation:github-organization-repository-collaboration`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `GitHub organization membership, teams, repository roles, ownership, review, security, and access lifecycle`
- Owners: `organization owner, repository administrator, and access-review owner`
- Tags: `GitHub, organization, team, repository-role, CODEOWNERS, review, least-privilege, 2FA`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on GitHub plan, membership, role, team, repository, or security-policy change`
- Content revision: `github-organization-repository-collaboration/v1`

## Summary

GitHub collaboration works best when organization membership, teams,
repository roles, code ownership, review responsibility, and runtime work roles
are managed as separate layers. Organization owners define the security and
membership boundary; teams group durable responsibilities; repository roles
grant the least capability needed; CODEOWNERS routes review but does not by
itself enforce approval; branch protection or rulesets enforce merge policy
only when the repository plan supports them.

## Scope And Applicability

Use this procedure to design or audit a GitHub organization that owns shared
repositories. It covers member onboarding and offboarding, team structure,
repository permissions, review routing, owner continuity, 2FA, and periodic
access review. It does not choose project priorities, assign a runtime task,
prove reviewer independence, authorize a provider mutation, or replace a
repository's source-control and branch-operation policy.

## Knowledge Claims

| Claim ID                                   | Kind      | Statement                                                                                                                                                                                         | Confidence | Source refs                                                                                  |
| ------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------- |
| `claim:github-org:layered-access`          | fact      | GitHub separates organization roles, team roles, and repository roles; these layers should be modeled independently because each grants a different kind and scope of permission.                 | high       | `source:github:organization-roles`, `source:github:repository-roles`                         |
| `claim:github-org:least-privilege`         | procedure | Repository access should use the lowest standard role that supports the responsibility: read, triage, write, maintain, or admin.                                                                  | high       | `source:github:repository-roles`, `source:github:base-permissions`                           |
| `claim:github-org:team-responsibility`     | fact      | Teams provide reusable membership, mentions, review requests, and repository access; nested teams inherit structure and therefore require access auditing before use.                             | high       | `source:github:teams`                                                                        |
| `claim:github-org:codeowner-boundary`      | fact      | CODEOWNERS can route review only when its user or visible team has explicit write access, and required code-owner approval still depends on branch protection or rulesets.                        | high       | `source:github:codeowners`, `source:github:protected-branches`                               |
| `claim:github-org:review-separation`       | inference | Authoring, review, merge authorization, and administration should be separate responsibilities; a team name or requested review does not prove that a non-author performed an independent review. | high       | `source:github:repository-roles`, `source:local:agent-role-governance`                       |
| `claim:github-org:plan-capability`         | fact      | Branch protection is available for public repositories on GitHub Free, but private repositories require GitHub Pro, Team, Enterprise Cloud, or Enterprise Server.                                 | high       | `source:github:protected-branches`                                                           |
| `claim:github-org:security-baseline`       | procedure | Require 2FA after checking impact, keep organization ownership continuous, minimize base permission, restrict uncontrolled repository creation, and audit members, teams, apps, and access.       | high       | `source:github:2fa`, `source:github:organization-roles`, `source:github:repository-creation` |
| `claim:github-org:runtime-role-separation` | inference | GitHub roles grant provider capabilities; they do not grant Git/Orca worktree ownership, agent tool authority, source acceptance, or business decision authority.                                 | high       | `source:local:agent-role-governance`, `source:local:branch-governance`                       |

## Sources And Provenance

| Source ID                            | Authority        | Locator                                                                                                                                                                                                                            | Revision or observation           | Supports                                                                                                    | Limitations                                                                    |
| ------------------------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `source:github:organization-roles`   | primary-external | [Roles in an organization](https://docs.github.com/en/organizations/managing-peoples-access-to-your-organization-with-roles/roles-in-an-organization)                                                                              | official docs observed 2026-08-13 | `claim:github-org:layered-access`, `claim:github-org:security-baseline`                                     | Available predefined/custom roles depend on plan.                              |
| `source:github:repository-roles`     | primary-external | [Repository roles for an organization](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization)                            | official docs observed 2026-08-13 | `claim:github-org:layered-access`, `claim:github-org:least-privilege`, `claim:github-org:review-separation` | Capability tables do not assign project responsibility.                        |
| `source:github:base-permissions`     | primary-external | [Setting base permissions](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization)                                | official docs observed 2026-08-13 | `claim:github-org:least-privilege`                                                                          | Higher direct or team grants override the base permission.                     |
| `source:github:teams`                | primary-external | [About organization teams](https://docs.github.com/en/organizations/organizing-members-into-teams/about-teams)                                                                                                                     | official docs observed 2026-08-13 | `claim:github-org:team-responsibility`                                                                      | Membership and repository access remain mutable provider state.                |
| `source:github:codeowners`           | primary-external | [About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)                                                                         | official docs observed 2026-08-13 | `claim:github-org:codeowner-boundary`                                                                       | Review requests are routing, not acceptance or enforcement.                    |
| `source:github:protected-branches`   | primary-external | [Managing protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches)                                                                              | official docs observed 2026-08-13 | `claim:github-org:codeowner-boundary`, `claim:github-org:plan-capability`                                   | Plan and repository visibility determine availability.                         |
| `source:github:2fa`                  | primary-external | [Requiring two-factor authentication](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-two-factor-authentication-for-your-organization/requiring-two-factor-authentication-in-your-organization) | official docs observed 2026-08-13 | `claim:github-org:security-baseline`                                                                        | Enabling can remove noncompliant outside collaborators or block member access. |
| `source:github:repository-creation`  | primary-external | [Restricting repository creation](https://docs.github.com/en/organizations/managing-organization-settings/restricting-repository-creation-in-your-organization)                                                                    | official docs observed 2026-08-13 | `claim:github-org:security-baseline`                                                                        | Organization owners retain repository-creation capability.                     |
| `source:local:agent-role-governance` | owner-document   | [Agent Knowledge-role Governance](../../agents/spec/agent-knowledge-role-governance.md)                                                                                                                                 | current branch revision           | `claim:github-org:review-separation`, `claim:github-org:runtime-role-separation`                            | Provider-neutral project policy, not GitHub behavior.                          |
| `source:local:branch-governance`     | owner-document   | [Branch Operation Governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)                                                                                                                                         | current branch revision           | `claim:github-org:runtime-role-separation`                                                                  | Project delivery policy; live provider permission is separate.                 |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `knowledge publication and GitHub operations review`
- Method: `official feature and security documentation comparison, local authority-boundary review, and plan-capability cross-check`
- Residual uncertainty: `live members, team permissions, repository plan, rules, apps, and identity-provider state require current provider observation`

## Operating Model

### Responsibility layers

| Layer                     | Primary responsibility                                            | Typical GitHub surface                        | Must remain separate from                             |
| ------------------------- | ----------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- |
| organization governance   | ownership continuity, security baseline, member lifecycle         | owner/member, 2FA, audit log, member settings | repository implementation and runtime task assignment |
| team management           | durable grouping and team maintainers                             | teams, nested teams, team mentions            | code acceptance and Git branch ownership              |
| repository administration | settings, integrations, access, destructive repository operations | admin                                         | ordinary contribution and independent review          |
| maintenance               | repository operation without destructive administration           | maintain                                      | organization ownership                                |
| contribution              | branch creation, push, issue/PR implementation                    | write                                         | self-approval and merge-policy bypass                 |
| triage                    | issue, PR, label, milestone, discussion coordination              | triage                                        | source push                                           |
| review                    | evidence-backed non-author review                                 | write or higher when approval must count      | authoring the exact candidate                         |
| runtime execution         | bounded task, worktree, tool, and source claims                   | outside GitHub role semantics                 | inferred provider permission                          |

### Access lifecycle

1. Define the responsibility and required repository action before selecting a
   person or team.
2. Prefer team grants over repeated direct collaborator grants.
3. Keep organization base permission at `none` or `read` unless all members
   need more.
4. Add people as members or outside collaborators according to their durable
   organization relationship; never share accounts or deploy keys as identity.
5. Grant the narrowest repository role and record the owner and expiry for
   temporary access.
6. Verify team membership, inherited access, app/installations, and effective
   repository permission after every change.
7. On transfer or offboarding, settle work, preserve reachable contributions,
   transfer owned resources, revoke provider access, and reread audit evidence.

### Review and ownership

- CODEOWNERS describes responsibility and routes requests from the base branch.
- A requested review is not a completed or independent review.
- A reviewer whose approval must satisfy a protected-branch rule needs write or
  higher permission.
- The exact candidate commit/tree and unresolved conversations must be checked
  again after the last author update.
- When no eligible non-author exists, record the limitation and keep CI,
  administrator authorization, and local validation separate; do not describe
  an administrator bypass as an approval.

### Recurring audit

At least quarterly and on every membership, plan, visibility, or ownership
change, inspect organization owners, 2FA compliance, outside collaborators,
team maintainers and nested inheritance, direct collaborators, repository
roles, installed apps, deploy keys, secrets, branch/ruleset support,
CODEOWNERS validity, stale invitations, and audit-log anomalies.

## Relationships

- `knowledge:tool:github`
- `knowledge:tool:git`
- `knowledge:operation:agent-role-persona-dynamic-composition`
- `knowledge:operation:git-branching-promotion-strategies`
- [GitHub Work-item Governance](../../agent-loop/work/github-issue-planning/github-work-item-governance.md)

## Retrieval Cues

`GitHub organization`, `organization owner`, `team maintainer`, `repository
role`, `least privilege`, `CODEOWNERS`, `review team`, `2FA`, `outside
collaborator`, `access review`, `branch protection plan`, `self review`.

## Unknowns And Conflicts

Organization plan, repository visibility, inherited enterprise policy, SSO,
custom roles, rulesets, branch protection, merge queue, app permissions, and
current membership vary at runtime. Team-based CODEOWNERS improves routing but
cannot create an independent reviewer when every team contains only the author.
GitHub Free private repositories may require procedural compensating controls
or a plan upgrade for enforceable protected branches.

## Invalidation And Refresh

Refresh on GitHub documentation or plan changes; organization transfer;
membership, ownership, team, repository-role, app, visibility, SSO, 2FA,
CODEOWNERS, branch protection, or ruleset changes; or any API response that
contradicts a claim.

## Non-Authority Boundary

This page does not authorize invitations, removals, role or team changes, 2FA
enforcement, repository settings, branch protection, rulesets, review,
approval, merge, Git mutation, worktree claims, runtime dispatch, or access to
credentials.

## Change History

- 2026-08-13: Established layered organization/team/repository responsibility,
  least-privilege access lifecycle, review separation, security baseline, and
  GitHub plan-capability boundaries.
