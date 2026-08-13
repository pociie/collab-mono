# Metrics And Reconciliation

## Purpose

Measure whether work is classified, accountable, connected, and settled. Do not
rank people, agents, teams, or productivity from commits, terminal counts, token
usage, or elapsed time.

## Current Bootstrap Snapshot

Observed 2026-08-13:

- 78 Project items: 60 Done and 18 non-Done;
- only one item has Domain Team, Work Category, and Role Readiness;
- zero items populate the custom accountable-role fields;
- 18 open Issues, 11 without assignees;
- 47 Orca/Git worktrees, including 32 marked completed and none archived;
- 65 local branches, with 28 not merged into `origin/integration` at the
  observation;
- Git authorship appears under `judangs`, `judang`, and `Codex` identities.

These are dated observations, not phase state or acceptance evidence.

## Preferred Operational Metrics

| Metric                      | Population and unit                                                    | Desired interpretation               |
| --------------------------- | ---------------------------------------------------------------------- | ------------------------------------ |
| classification coverage     | non-Done Project items with primary team/category / all non-Done items | routing completeness                 |
| role coverage               | executable items satisfying category-role contract / executable items  | readiness quality                    |
| independent-review gap      | review-required candidates without eligible reviewer                   | staffing/flow constraint             |
| knowledge-context freshness | cross-team items with current source/digest refs                       | inference reconstructability         |
| mediation unknown rate      | translation records with unresolved semantic conflict                  | decision queue, not failure ranking  |
| Issue-Orca-Git-PR linkage   | active items with all required exact refs                              | traceability                         |
| settlement debt             | terminal worktrees/branches/resources lacking disposition              | cleanup and recovery load            |
| reconciliation age          | time since last provider/runtime/source reread                         | drift exposure                       |
| explicit-routing precision  | reviewed automatic routes accepted without team correction             | command-scoped routing quality       |
| requester-owned retention   | ordinary requests without automatic team/Task fan-out                  | default-policy conformance           |
| gap-draft conversion        | confirmed provider gap Issues / locally generated gap drafts           | draft usefulness, not creation quota |
| admission-to-local-start    | reviewed execute-now decision to actual first Task/Dispatch            | manual operation effort              |
| capacity forecast error     | planned versus observed worker/review/integration constraint           | schedule calibration                 |
| iteration rollover reason   | unfinished committed items by split/replan/blocker/stop disposition    | planning feedback                    |

Every metric observation records population, window, unit, source refs, data
quality, exclusions, and owner. Thresholds propose a review; they do not change
status, assignment, priority, or authority.

## Reconciliation Cadence

- Intake: verify team/category/role and knowledge context before Ready.
- Task assignment: compare explicit invocation, local decision digest, Project
  admission fields, and actual manual Issue or Run/Task effects.
- Daily active work: compare Issue, Project, Orca, Git, and PR exact refs.
- Review/integration: verify exact candidate/tree and reviewer independence.
- Completion: reconcile contribution, effect, knowledge, Issue, resource, and
  branch/worktree settlement independently.
- Monthly bootstrap review: classify open items and close stale link gaps.
- Quarterly organization review: stewardship, backup, permissions, cognitive
  load, deprecated teams, language drift, and recurrent mediation patterns.

Historical 60 Done items are not bulk rewritten by default. Migrate current
non-Done work first, sample history only when needed, and retain explicit
unknowns rather than fabricating roles from commit authorship.
