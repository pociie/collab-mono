---
name: codex-git-workflow
description: Use when coordinating multiple Codex agents with Git branches, PRs, Git Flow style branch roles, collaboration-scoped work ownership, conflict avoidance, and safe multi-agent development loops.
---

# Codex Git Workflow

Use this skill when multiple Codex agents or parallel workstreams must coordinate through Git. Treat branches as collaboration units that move one goal forward, not as arbitrary technical buckets.

## Core Intent

Each branch should represent one goal-oriented collaboration:

- a user-visible outcome,
- a domain event or business capability,
- a bounded refactor step,
- an integration agreement between modules,
- or a release/hotfix stabilization task.

Do not start by naming files or implementation tasks. First identify the goal, the collaboration needed to reach it, and the agent scope inside that collaboration.

## Branch Model

Use a Git Flow inspired model:

```text
master
  stable, releasable state

develop
  integration branch for active development

feature/<collaboration-scope>/<goal-summary>
  goal-oriented feature, refactor, documentation, or architecture work

release/<version-or-date>
  release preparation and stabilization

hotfix/<collaboration-scope>/<issue-summary>
  urgent fix from master
```

Prefer collaboration and domain language in branch names:

```text
feature/team-storage/configure-runtime-adapter
feature/workspace-collaboration/prepare-mission-snapshot
feature/skill-operations/manage-skill-lifecycle
hotfix/storage-auth/restore-obsidian-status
```

Avoid implementation-flow names when possible:

```text
feature/handler-refactor
feature/manager-cleanup
feature/move-files
feature/fix-stuff
```

## Collaboration Inventory

Before creating a branch, write a small collaboration inventory.

| Item | Purpose |
|---|---|
| Goal | The user/system outcome this branch should achieve |
| Collaboration | Domain or workflow collaboration needed to achieve the goal |
| Agent owner | Which Codex agent owns this branch |
| Owned scope | Files/modules this branch may change freely |
| Shared scope | Files that may conflict with other agents |
| Public contract | API, type, schema, event, or behavior other branches may depend on |
| Verification | Commands, tests, screenshots, or review checks required before PR |
| PR target | Usually `develop`; `master` only for hotfix |

If the collaboration cannot be stated clearly, do not create the branch yet. Clarify the goal first.

## Multi-Agent Ownership Rules

- One branch has one agent owner.
- One agent works on one active branch unless the user explicitly asks otherwise.
- Agents do not edit another agent's branch without explicit coordination.
- Branch ownership is scoped by collaboration, not by raw file list alone.
- Shared files must be declared before editing when possible.
- If two agents need the same public contract, create or merge the contract branch first.
- Large file moves should be isolated so other agents can pause work in that area.

## Work Loop

Follow this loop for ordinary feature work:

1. Sync:
   ```bash
   git fetch origin
   git checkout develop
   git pull origin develop
   ```

2. Create a collaboration branch:
   ```bash
   git checkout -b feature/<collaboration-scope>/<goal-summary>
   ```

3. Record the collaboration inventory in the task notes or PR body.

4. Work in small, goal-aligned steps.

5. Verify the narrowest relevant scope first.

6. Commit meaningful increments:
   ```bash
   git status --short
   git add <owned-files>
   git commit -m "<type>: <collaboration outcome>"
   ```

7. Update from `develop` before PR:
   ```bash
   git fetch origin
   git merge origin/develop
   ```

8. Re-run relevant verification.

9. Push:
   ```bash
   git push -u origin feature/<collaboration-scope>/<goal-summary>
   ```

10. Open a PR targeting `develop`.

## Commit Rules

- Commit by completed collaboration step, not by random file batch.
- Commit messages should describe the outcome.
- Do not mix unrelated collaborations in one commit.
- Do not include generated output, caches, or build artifacts unless intentionally required.
- Check `git status --short` before every commit.

Example commit messages:

```text
refactor: split workspace storage composition by capability
feat: expose team storage runtime selection
docs: add skill lifecycle management plan
fix: restore rsc vite helper resolution
```

## PR Rules

Open PRs as collaboration records.

PRs should answer:

- What goal does this branch achieve?
- Which collaboration does it represent?
- Which agent owned it?
- Which files/modules were owned?
- Which shared files were touched?
- Which verification was run?
- What follow-up remains?

PR body template:

```markdown
## Goal

## Collaboration

## Agent Scope

- Owner:
- Owned scope:
- Shared scope:

## Changes

## Verification

- [ ] Typecheck
- [ ] Test
- [ ] Build
- [ ] Fitness or architecture check
- [ ] Manual review

## Risks

## Follow-up
```

## Conflict Avoidance

- Prefer smaller PRs over long-lived branches.
- Merge `origin/develop` regularly when other agents are active.
- Avoid broad formatting changes in shared files.
- Avoid touching package-level configuration unless the collaboration requires it.
- If a shared file must change, explain why in the PR.
- If a conflict occurs, preserve both agents' intended outcomes and resolve at the collaboration level.

## Release and Hotfix Rules

Use `release/<version-or-date>` only when preparing a releasable state.

- Branch from `develop`.
- Allow stabilization fixes only.
- Merge back to `master` and `develop` after release.

Use `hotfix/<collaboration-scope>/<issue-summary>` only for urgent production fixes.

- Branch from `master`.
- Keep the fix minimal.
- Merge back to `master` and `develop`.

## Safety Rules

- Never revert another agent's work unless the user explicitly requests it.
- Do not use destructive commands such as `git reset --hard` or `git checkout -- <file>` without explicit instruction.
- Do not resolve conflicts by deleting unfamiliar changes.
- Do not commit unrelated dirty work.
- Do not create one PR that mixes feature, refactor, docs, infra, and formatting work unless they are one explicit collaboration.
- Do not depend on another unmerged branch unless the dependency is stated in the PR.

## Review Checklist

Before finalizing a branch, check:

- Is the branch named after a collaboration goal?
- Is there exactly one branch owner?
- Are owned and shared scopes clear?
- Does the PR target the right base branch?
- Are public contracts stable enough for other agents?
- Were relevant checks run?
- Did the branch avoid unrelated changes?
- Does the PR explain risks and follow-up?

## Output Expectations

When using this skill, describe Git work in terms of collaboration goals, branch ownership, base branch, verification, and PR readiness. If asked to implement, keep changes scoped to the branch's collaboration inventory.
