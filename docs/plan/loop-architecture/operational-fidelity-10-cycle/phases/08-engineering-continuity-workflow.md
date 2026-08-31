# Cycle 08 — Engineering-Continuity Workflow

## Input fingerprint

Cycle 07 selection contract plus all migrated composable Loop ports.

## Change

Create a Workflow under `artifacts/workflows` that owns cross-Loop order, joins,
conditional branches, settlement convergence, and user-interaction checkpoints.

## Acceptance

The Workflow composes only conforming Loops, contains no provider-specific
execution mechanism, and cannot grant authority or acceptance.

## Validation and handoff

Run Workflow and reference validation. Pass representative paths to cycle 09.
