# <Phase ID>: <Phase Name>

- Phase ID: `<stable-id>`
- Plan status: `planned`
- Plan ref: `<roadmap-relative-or-repository-path>`
- Phase revision: `1`
- Owner: `<role-or-owner-ref>`
- Predecessor phase: `none`
- Successor phase: `none`
- Canonical state ref: `<run .collab/memory reference>`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

State the one outcome this phase owns.

## Entry Gate

List accepted predecessor decisions, governing-contract digests, and required
settlement conditions.

## Owned Scope

List exact paths, behavior, and semantic conflict domain.

## Non-Scope

List tempting adjacent work that this phase must not absorb.

## Execution Contract

Describe bounded Tasks, ownership, inputs, and allowed task kinds.
Require every attempt Task to carry this phase id, phase revision, and a stable
work or retry fingerprint. Name how worker terminal presence and release state
will be captured before transition.

## Completion Contract

Define observable completion independently from worker completion.

## Validation

Name commands, independent reviewer role, and exact candidate commit/tree
binding.

## Retry And Replan

Define attempt fingerprint, lower local limits if any, and replan/HITL route.

## Blocked External Policy

Name blocker owner, digest, wake condition, and reassessment rule.

## Transition And Successor

Name allowed transition, transition owner, successor activation, and required
transition record.

## Rollback

Describe checkpoint, supersession, and recovery without destructive cleanup.

## Evidence

List durable decision and validation references. Do not paste mutable live
status into this section.
