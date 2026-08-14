# Phase 0: Command Boundary And Baseline

- Phase ID: `phase-0-command-boundary-and-baseline`
- Plan status: `selected`
- Plan ref: `docs/plan/organization/task-assignment-local-operation/00-roadmap.md`
- Phase revision: `1`
- Owner: `domain-team-collaboration-steward`
- Predecessor phase: `none`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/task-assignment-local-operation/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Freeze the exact command boundary and implement the local admission planner,
explicit repository skill, staffing-gap draft, schedule policy, GitHub UI
projection, documentation, fitness, validation, and settlement as one bounded
single-writer slice.

## Entry Gate

Require the user's explicit command policy, PR #89 exact head, a clean isolated
child worktree, and `allow_single_writer` shared-worktree preflight.

## Inputs And Evidence

Use `AGENTS.md`, the agent workflow, domain-team operating model, work-routing
contract, responsibility registry, PR #89 head, and preflight receipt with
content digests retained in the canonical state ref.

## Owned Scope

Own the phase plan, admission package, explicit skill and discovery projection,
AGENTS routing, project-management guidance, staffing-gap Issue form, GitHub
Project desired fields/views, UI surface map, focused fitness, validation, and
child settlement under semantic domains `organization.task-assignment`,
`loop.team-work-admission`, `agent.skill.task-assignment`, and
`github.project-management`.

## Non-Scope

Do not mutate GitHub, run an Issue webhook listener, backfill Project items,
invite members, claim independent review, dispatch workers automatically,
merge PR #89, or promote `integration` to `main`.

## Allowed Task Kinds

Allow `baseline_observation`, `contract_implementation`, `skill_publication`,
`documentation_projection`, `desired_state_update`, `deterministic_test`,
`fitness_update`, `validation`, `commit`, `settlement`, and `transition_only`.

## Execution Contract

Record one exact baseline and one writer claim. Implement a deterministic
planner that distinguishes exact explicit aliases from ordinary requests,
assigns only compatible roles, preserves Review Partner independence, checks
bounded capacity, and writes local drafts/receipts only when requested. Publish
it through an explicit-only repository skill and project the same state to
documented GitHub fields and views.

## Observation

Capture exact Git head, parent branch/head, registry digest, invocation mode,
routing evidence, role assignments/vacancies, capacity and schedule state,
planner output digests, Project field/view parity, validation, candidate
commit/tree, and settlement decision.

## Completion Contract

The roadmap validates; planner tests prove explicit automatic routing,
requester-owned fallback, ambiguous routing hold, role/capacity gaps, and ready
execution; skill validation proves explicit-only discovery; UI and operating
documents agree; focused and wider checks pass; and the exact child candidate
is committed and ready for reviewed vertical integration.

## Stop Conditions

Stop on base drift, dirty unowned paths, conflicting assignment claims,
implicit skill activation, unsupported role assignment, author-as-reviewer
substitution, output outside declared local state, hidden network access,
provider mutation, failed validation, or a requirement that makes webhook
execution necessary.

## HITL Conditions

Require human direction for a different command name, implied invocation,
another GitHub member, tied team routing, provider Issue/Project mutation,
staffing/schedule exceptions, effectful execution, review bypass, or branch
target change.

## Worker Settlement

No parallel worker is dispatched. The current child is the only writer, has no
descendants, and must retain a clean or fully attributable path set. Runtime
planner output remains under ignored `.collab/memory/**` and settles before a
ref change.

## Validation

Run planner unit and schema/example tests, skill quick validation, phase plan
and shared-worktree checks, human-resources and GitHub UI fitness, formatting,
`npm run typecheck`, and `npm run fitness` against the exact candidate.
Independent review remains explicitly vacant and is never inferred from these
automated checks.

## Retry And Replan

Fingerprint the exact base, plan revision, command aliases, registry/input
digests, candidate tree, failed command, and finding set. Repeat the same
failure at most twice; a third rejection or unchanged blocker requires
replan/HITL.

## Blocked External Policy

GitHub provider mutation, local Issue publication, and parent/PR integration
are separately owned effects. Reassess only after an explicit owner decision
with a changed blocker digest.

## Transition And Successor

Complete the roadmap only from a digest-bound transition record naming the
accepted plan/phase revision, exact candidate commit/tree, validation decision,
settlement, and any accepted integration record. Otherwise retain this phase
as selected or record a blocked/replan transition outside `docs/plan/**`.

## Rollback

Supersede the plan revision and preserve baseline, planner, validation, and
settlement receipts. Revert tracked source by review; do not delete external
Issues or rewrite the parent branch.

## Evidence

Retain plan/phase digests, exact Git refs, registry digest, preflight report,
example decisions, test output, skill validation, UI manifest digest, changed
paths, candidate commit/tree, and settlement/integration decisions.

## Outputs

Produce the selected plan, deterministic admission package, explicit skill,
repository discovery projection, Issue draft contract, schedule/UI operating
documents and desired state, fitness, validated child commit, and final
transition evidence.
