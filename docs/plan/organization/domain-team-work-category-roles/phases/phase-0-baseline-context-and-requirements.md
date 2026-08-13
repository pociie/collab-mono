# Phase 0: Baseline, Context Map, And Requirements

- Phase ID: `phase-0-baseline-context-and-requirements`
- Plan ref: `docs/plan/organization/domain-team-work-category-roles/00-roadmap.md`
- Phase revision: `1`
- Owner: `organization-and-domain-operations-owner`
- Predecessor: `none`
- Successor: `phase-1-knowledge-and-operating-model`
- Canonical state ref: `.collab/memory/domain-work-category-role-operations/phases/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`

## Purpose

Freeze the exact integration base, worktree ownership, source context map,
GitHub organization/team/repository/Project state, open-work state, and
available identities; derive bounded requirements without mutation.

## Entry Gate

The integration checkout is not used for source writing. The selected child is
clean at the exact accepted `origin/integration` commit, worktree settlement is
`allow_current_writer`, shared-worktree preflight is
`allow_isolated_writer`, and PR #88 is an explicit integration predecessor.

## Inputs

- `AGENTS.md`, module boundary map, project/module operating models;
- engineering capabilities and current source-control flow;
- Git/Orca worktree and branch facts;
- GitHub organization, members, teams, repository permissions, Project fields,
  open issues, and current pull requests;
- DDD, Team Topologies, and official GitHub primary sources.

## Outputs

- immutable baseline snapshot and limitations;
- candidate domain/platform ownership map;
- work-category and role requirements;
- exact write-path and semantic-domain claims;
- selected roadmap and all executable phase contracts.

## Completion Contract

The baseline names exact commit, repository and Project IDs, team/member counts,
permission gaps, review limitation, open-work assignment gap, module-to-owner
candidate map, source references, and a bounded provider target. No source or
provider mutation has occurred. A transition binds the roadmap/phase digest and
baseline observation digest.

## Stop And Replan

Stop on changed integration head, unresolved dirty owner, unexpected member,
lost admin, missing Project, conflicting source owner, or sensitive provider
data. Replan when the current context map cannot yield one primary owner for a
surface.

## Validation And Settlement

Run worktree settlement and shared-worktree preflight; verify Git HEAD/tree and
dirty digest; reread provider facts; keep snapshots sanitized and ignored. The
single writer owns only declared paths.
