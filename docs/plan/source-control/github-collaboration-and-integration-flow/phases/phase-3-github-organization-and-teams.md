# Phase 3: GitHub Organization And Teams

- Phase ID: `phase-3-github-organization-and-teams`
- Plan status: `completed`
- Plan ref: `docs/plan/source-control/github-collaboration-and-integration-flow/github-collaboration-and-integration-flow-roadmap.md`
- Phase revision: `2`
- Owner: `github-organization-administrator`
- Predecessor phase: `phase-2-repository-controls-and-ci`
- Successor phase: `phase-4-main-acceptance-and-integration-activation`
- Canonical state ref:
  `.collab/memory/github-collaboration-operations/phases/phase-3/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Apply least-privilege organization, team, and repository settings that support
the accepted collaboration model without inventing people or bypassing GitHub
plan limits.

## Entry Gate

Phase 2 candidate and external-tool context are accepted; organization owner,
repository admin, exact target, membership, 2FA compliance, and plan capability
are reread immediately before mutation.

## Inputs And Evidence

Use the project reference, GitHub capability profile, official role/team/2FA
documentation, current provider snapshots, exact API help/schema, and target
state manifest in the local execution envelope.

## Owned Scope

- Organization 2FA requirement and member repository-creation policy.
- `engineering-maintainers`, `engineering-contributors`, and
  `engineering-reviewers` teams.
- Team repository permissions and the current owner's maintainer membership.
- Repository branch cleanup and update-branch settings.

## Non-Scope

No user invitation, paid-plan purchase, existing team deletion, branch
protection claim, ruleset claim, merge, default-branch change, or branch creation.

## Allowed Task Kinds

Verify-act-reread provider operations with duplicate detection and normalized
receipts.

## Execution Contract

Existing resources are updated idempotently; missing teams are created once;
reviewer and contributor teams remain empty until explicit user identities are
selected; the current owner is added only to maintainers.

## Observation

Capture pre-effect authentication, plan, member and 2FA impact facts; exact
organization, team, membership, repository-permission and repository-setting
deltas; provider receipts; post-effect rereads; and unsupported-control errors.

## Completion Contract

Provider reread shows member repository creation restricted, three named teams
with expected repository roles/memberships, and repository branch cleanup
settings. Organization 2FA is either enabled through an authenticated Settings
session or retained as an explicit UI-session limitation. Unsupported
protection remains an explicit limitation.

## Stop Conditions

Stop on unexpected members/outside collaborators, noncompliant 2FA identities,
lost admin permission, changed plan, ambiguous team slug, uncertain mutation,
or a provider response that differs from the expected target.

## HITL Conditions

Require user identity decisions before invitations or reviewer/contributor
membership, an authenticated organization-owner browser session before the 2FA
UI effect, and a separate purchase decision for GitHub Team.

## Worker Settlement

One provider-effect owner acts. No source writer or parallel provider mutation
continues until each target reread settles.

## Validation

Reread organization, members, outside collaborators, teams, memberships,
repository team permissions, repository settings, plan, and protection API.

## Retry And Replan

Fingerprint by endpoint, target id/slug, expected state, response class, and
post-effect observation. Uncertain writes are never blindly repeated.

## Blocked External Policy

Private Free protection/ruleset 403 remains a stable limitation until the plan
or visibility changes. Organization 2FA remains a UI-session blocker until an
authenticated owner session exists. Do not create equivalent API retries for
either limitation.

## Transition And Successor

Activate Phase 4 after source and supported-provider receipts settle, the 2FA
UI-session limitation is carried explicitly, and the exact delivery target
contract is frozen.

## Rollback

Restore prior non-destructive settings through explicit API operations. Do not
delete teams or revoke people as automatic rollback.

## Evidence

Retain redacted auth/capability observations, request target summaries,
provider resource ids, post-effect snapshots, and transition receipt.

## Outputs

Produce provider receipts, limitations, and an accepted Phase 3 target state.
