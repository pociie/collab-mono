# Phase 2: Work-Item Contract And Repository Projection

- Phase ID: `phase-2-work-item-contract-and-repository-projection`
- Plan ref: `docs/plan/organization/domain-team-work-category-roles/00-roadmap.md`
- Phase revision: `1`
- Owner: `work-item-and-repository-policy-owner`
- Predecessor: `phase-1-knowledge-and-operating-model`
- Successor: `phase-3-github-teams-project-and-pilot`
- Canonical state ref: `.collab/memory/domain-work-category-role-operations/phases/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`

## Purpose

Make the model executable and reviewable through a backward-readable v2
work-item packet, report-only checker, templates, and CODEOWNERS projection.

## Owned Scope

- GitHub work-item core governance;
- work-item contract schema, checker, tests, example, README, and bounded issue
  template;
- repository issue and pull-request templates;
- `.github/CODEOWNERS`.

## Execution Contract

Schema v1 remains readable. V2 adds Domain Team, affected domains, Work
Category, Role Readiness, and organizational role assignments while retaining
runtime `owners`. The checker enforces category-required roles only for
executable states, Review Partner separation, integration ownership, and
effect ownership/gates. It remains report-only and provider-neutral.

CODEOWNERS references only team slugs in the Phase 3 target manifest. Provider
teams must exist before the source candidate is externally delivered.

## Completion Contract

- schema JSON parses and the v2 example is valid;
- tests cover legacy v1, category role absence, review independence,
  integration owner, product decision owner, and effect owner;
- strict checker accepts the canonical examples;
- issue/PR templates collect the same fields as the architecture model;
- every mapped source surface has one primary CODEOWNER and cross-cutting
  governance routes to platform engineering.

## Stop And Replan

Stop on breaking v1 without migration evidence, a checker that invents provider
state, CODEOWNERS slugs without verified future permission, or role fields that
conflate organizational and Orca runtime owners.

## Validation And Settlement

Run Python unit tests, strict examples, JSON parsing, template/YAML checks,
CODEOWNERS mapping review, Markdown/link checks, and loop fitness. Bind exact
changed-path manifest and candidate tree in the transition.
