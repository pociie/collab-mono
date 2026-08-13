# Phase 3: GitHub Teams, Project, And Pilot

- Phase ID: `phase-3-github-teams-project-and-pilot`
- Plan ref: `docs/plan/organization/domain-team-work-category-roles/00-roadmap.md`
- Phase revision: `1`
- Owner: `github-organization-and-project-owner`
- Predecessor: `phase-2-work-item-contract-and-repository-projection`
- Successor: `phase-4-validation-delivery-and-settlement`
- Canonical state ref: `.collab/memory/domain-work-category-role-operations/phases/phase-3/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`

## Purpose

Apply the verified domain-team hierarchy, least-privilege repository access,
Project classification/schedule fields, and one evidence-bounded open-work
pilot without inventing people or deleting recoverable resources.

## Entry Gate

Phase 2 source candidate and team/field manifests are accepted. Immediately
before mutation, reread organization plan/member/admin, repository identity,
all team IDs/permissions/memberships, Project ID/fields/access, issue graph, and
open PR/base state.

## Provider Operations

1. Create/update eight visible children of `Collab`.
2. Bind `judangs` as bootstrap maintainer and verify membership.
3. Grant seven teams write and platform engineering maintain.
4. Reduce `Collab` to read, then remove repository access from legacy function
   teams after effective access proves the replacement.
5. Create Domain Team, Work Category, Role Readiness, four text role fields,
   Iteration, Target Date, and Estimate; reread exact IDs/options.
6. Add the missing current open item(s) to Project when duplicate lookup is
   clear.
7. Classify a bounded pilot set from current evidence. Missing people remain
   Unassigned/Partial; do not schedule an item that is not role-ready.
8. Grant Project team access when the provider interface supports it; otherwise
   record the exact UI/API limitation.

## Completion Contract

Post-effect reads prove exact hierarchy, descriptions, memberships, effective
repository roles, legacy-team no-access state, Project fields/options, and
pilot item values. Every effect has one normalized receipt and no uncertain
outcome. The source runbook's applied-state section is updated from those reads.

## Stop And Replan

Stop on an unexpected user, ambiguous/colliding slug, inherited write from the
parent, permission loss, provider 4xx/5xx with uncertain outcome, missing
Project capability, or issue evidence insufficient to classify a role-ready
item. Preserve partial successful state and reconcile before retry.

## Validation And Rollback

Reread every changed resource and effective permission. Roll back only the
exact applied grant/field item value through an explicit inverse operation;
do not delete teams or fields. Provider receipts remain sanitized outside
tracked plans.
