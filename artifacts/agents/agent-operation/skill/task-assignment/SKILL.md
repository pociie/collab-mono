---
name: task-assignment
description: Route and admit project work only when the user explicitly invokes `/task-assignment` or `$task-assignment`; classify the domain team and work category, bind compatible roles, check staffing and schedule capacity, prepare a local GitHub staffing-gap Issue draft when blocked, or prepare a human-reviewed local Orca execution handoff when ready. Use only for the exact explicit command aliases, never from an implicit match or ordinary request.
---

# Task Assignment

Use the deterministic admission package; do not recreate its decisions in prose.

## Procedure

1. Confirm the invocation is exactly `/task-assignment` or
   `$task-assignment` and was explicit. Otherwise set `explicit: false`, run
   the requester-owned path, and do not distribute or dispatch work.
2. Read `AGENTS.md`,
   `docs/project-management/task-assignment-and-local-execution.md`, the
   selected team knowledge home, and the smallest affected-team knowledge set.
3. Refresh the GitHub Issue/Project facts, exact Git base, Orca worktree state,
   role availability, and worker/review/integration capacity. Do not flatten
   those states into one status.
4. Create a sanitized v1 input under `.collab/memory/task-assignment/<work-id>/`
   and run:

   ```bash
   python3 artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/scripts/team_work_admission.py \
     --input <input.json> \
     --registry config/github/team-responsibility-registry.json \
     --output-dir <local-output-directory> \
     --pretty
   ```

5. Follow exactly one decision branch:

   - `requester_owned`: keep the requester as compatible role owner within the
     requester team. Do not create team Tasks or start a worker automatically.
   - `ask_human`: show routing or schedule ambiguity and wait. Do not guess.
   - `create_gap_issue`: review `staffing-gap-issue.md` locally. Create or
     update a GitHub Issue only after the user confirms that provider effect.
   - `execute_now`: review `execution-handoff.json`, then manually create/bind
     one Orca Run, create dependency-aware Tasks, and start workers in the
     exact accepted worktree. A Run alone does not schedule work.

6. Retain the decision digest and actual Run/Task/Dispatch or Issue reference
   separately. Re-run admission when the registry, staffing, capacity,
   schedule, objective, category, or selected team changes.

## Hard Boundaries

- Do not listen for or act on GitHub webhooks.
- Do not create a provider Issue from the planner or because a draft exists.
- Do not treat `execute_now` as runtime, Git, review, integration, or effect
  evidence.
- Do not assign the author as Review Partner.
- Do not make an unavailable member available by exception. Record the gap.
- Do not use schedule estimates to rank individual productivity.
- Do not let GitHub membership, Project fields, Orca state, and Git ancestry
  substitute for one another.

Read [operation protocol](./references/operation-protocol.md) when preparing a
gap Issue or starting an admitted local workflow.
