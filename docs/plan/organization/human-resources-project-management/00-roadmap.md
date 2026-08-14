# Human Resources And Project Management Roadmap

- Plan ID: `human-resources-project-management`
- Plan status: `active`
- Selected phase: `phase-3-github-projection-fitness-delivery-and-settlement`
- Selected by: `user request on 2026-08-13`
- Predecessor checkpoint: `PR #89 candidate 320a2ef95e73ab41daa6556d6fc2ddc7f8ca89f5`
- Owner: `domain-team-collaboration-steward`
- Canonical mutable state: `.collab/memory/human-resources-project-management/`

## Objective

Separate durable people/team responsibility under `docs/human-resources/**`
from work classification, assignment, scheduling, and reconciliation under
`docs/project-management/**`. Give every current domain/platform team a
source-backed knowledge home. Compose cross-team translation and mediation from
the current team knowledge selected for one work item instead of freezing a
global provider-consumer relationship matrix.

## Phase Sequence

| Order | Phase                                                | Contract                                                                                                                              | Contract status |
| ----- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 0     | objective change, ownership, and baseline            | [phase-0-objective-change-and-baseline.md](./phases/phase-0-objective-change-and-baseline.md)                                         | completed       |
| 1     | human-resources and project-management structure     | [phase-1-human-resources-and-project-management.md](./phases/phase-1-human-resources-and-project-management.md)                       | completed       |
| 2     | team knowledge inference and bounded mediation       | [phase-2-team-knowledge-inference-and-mediation.md](./phases/phase-2-team-knowledge-inference-and-mediation.md)                       | completed       |
| 3     | GitHub projection, fitness, delivery, and settlement | [phase-3-github-projection-fitness-delivery-and-settlement.md](./phases/phase-3-github-projection-fitness-delivery-and-settlement.md) | selected        |

## Invariants

- `docs/human-resources/**` owns durable people, team, role-candidate, and
  membership responsibility; it does not own current work assignment.
- `docs/project-management/**` owns work classification and operating
  procedure; mutable assignment remains in GitHub Issue/Project records.
- GitHub login `@judangs` is the sole current organization member and bootstrap
  candidate. It is never normalized to the distinct account `@judang`.
- Review Partner remains vacant when independence from the author cannot be
  satisfied.
- A team knowledge page supplies scoped evidence and vocabulary candidates, not
  a frozen glossary or permission to overwrite another context's language.
- AI translation is an evidence-bound inference with alternatives, confidence,
  unknowns, owners, and human confirmation; it is not authority or an automatic
  source/provider effect.
- No static all-team provider-consumer matrix predetermines future
  collaboration.
- GitHub, Orca, Git, knowledge, and effect state remain separate axes.

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Frozen ordinary-work base: `origin/integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`
- Work branch: `judangs/domain-work-category-role-operations`
- Source-control mode: `continue_current_branch`
- Predecessor contribution: `320a2ef95e73ab41daa6556d6fc2ddc7f8ca89f5`
- Existing PR: `pociie/collab-mono#89`, target `integration`
- Update policy: commit and push additive successor changes; never rebase or
  force push
- External provider effects: none in this plan revision

## Completion Contract

- Human-resources and project-management roots have clear ownership and routing.
- Eight team knowledge homes resolve from one machine-readable GitHub
  responsibility registry.
- Bootstrap role candidates use `@judangs`; Review Partner vacancy remains
  explicit.
- Issue/PR contracts request the smallest team knowledge context and record
  cross-domain translation/mediation evidence only when needed.
- Static fitness rejects missing teams, knowledge pages, source refs, role
  separation, or a fixed interaction matrix.
- The exact candidate is published to Draft PR #89 and remains review-pending.

## Stop And Rollback

Stop on path ownership conflict, account/team drift, contradiction with the
module boundary map, invented product authority, fixed relationship inference,
failed knowledge/governance validation, or PR target drift. Roll back source by
reviewed revert. No provider data mutation or historical item backfill belongs
to this plan.
