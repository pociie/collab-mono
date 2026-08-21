# Loop Documentation Progressive-Disclosure Improvement Plan

## Document Role

- role: `candidate_plan`;
- lifecycle: `candidate`;
- disclosure tier: `history_or_explicit_review`;
- authority effect: `none`;
- predecessor commit: `326439712bdf172df404347026d6549195b2f84a`;
- allowed write root: `artifacts/`;
- execution structure: `single_task + pipeline` on one isolated writer;
- explicitly not selected: `fan_out_fan_in`, because this slice has one shared
  documentation surface, overlapping semantic ownership, and no independent
  write lanes.

This plan is candidate evidence. It is not a reusable package entry, default
context, route decision, phase acceptance, integration approval, publication,
or settlement record.

## Problem Statement

The loop architecture has strong individual contracts but weak information
architecture. A reader cannot reliably distinguish normative governance,
structural contracts, examples, current candidate evidence, and history from
the root and registry surfaces. The registry proves path presence, while
document role, authority class, lifecycle, audience, disclosure tier, and
canonical responsibility remain prose-only or absent.

Pattern support has a second asymmetry. The workflow executor validates six
canonical patterns, but its only committed full example is fan-out/fan-in.
Research and common execution prose then reuse lane and fan-in terminology
before or outside pattern selection. This makes one historical example look
like a general architecture requirement.

## Required Outcomes

1. Every registered artifact entry receives machine-readable document role,
   authority class, lifecycle, disclosure tier, audience, primary domain, and
   default-context metadata.
2. Candidate plans and review evidence remain addressable but cannot enter
   default guaranteed context.
3. Canonical responsibility bindings have exactly one owner and explicit
   consumers.
4. Readers receive compact intent, lifecycle, and pattern views before the flat
   registry.
5. Common workflow prose uses pattern-neutral aggregation and synthesis terms.
6. All six canonical patterns have checked, human-discoverable example records
   and symmetric selection guidance.
7. The generated catalog and views remain exact projections of the registry,
   coverage index, pattern vocabulary, and explicitly declared non-default
   evidence surfaces.

## Ordered Slices

### Slice 1 — Documentation Surface Contract

Add a report-only package that composes, rather than replaces, Context
Documentation Governance. Its machine catalog must bind the exact registry,
architecture-domain coverage index, and canonical pattern vocabulary.

The contract owns structural classification and deterministic drift checks. It
does not decide prose meaning, accept a lifecycle transition, publish a
document, or make a candidate current.

### Slice 2 — Progressive-Disclosure Views

Generate compact views by intent, lifecycle, and pattern. Replace the root
README's default path with a small routing surface, and demote its directory
tour and long reading-order lists to explicit exhaustive lookup. Preserve the
flat registry as an exhaustive compatibility view.

### Slice 3 — Pattern Neutrality

Move lane and fan-in requirements behind the `fan_out_fan_in` selection. Use
`aggregation`, `synthesis`, `pattern result`, and `output reconciliation` in
common contracts. Reorder research guidance so dependency and independence
analysis precede work-lane materialization.

### Slice 4 — Symmetric Pattern Examples

Retain the existing fan-out/fan-in fixture and add checked examples for
pipeline, expert pool, generator-validator, supervisor, and hierarchical
delegation. Publish one comparison index that includes activation signals,
disqualifiers, and rejected alternatives.

### Slice 5 — Fitness And Migration Evidence

Check exact registry coverage, metadata completeness, lifecycle/default-context
separation, canonical owner uniqueness, route validity, six-pattern example
coverage, generated-view drift, and integrity. Refresh dependent registry and
coverage digests. Keep central strict-gate promotion separate.

## Validation Ladder

1. documentation-surface schema, catalog, generator, and adversarial tests;
2. six workflow-pattern examples and executor tests;
3. architecture-domain coverage and package fitness;
4. formatting, artifact links, registry, and loop-package checks;
5. loop-architecture and repository governance fitness.

## Stop Conditions

Stop and replan if:

- another owner changes the registry, coverage index, pattern vocabulary, root
  README, or workflow execution package;
- document metadata would assert an unproven lifecycle or authority state;
- pattern-neutral wording would weaken pattern-specific completion evidence;
- a generated view becomes a second source of truth;
- a candidate or review document would enter default execution context;
- an existing public identifier must be renamed without migration; or
- the predecessor or target changes before validation freezes the candidate.

## Promotion Boundary

This change remains a stacked report-only candidate. It may be reviewed after
local validation, but integration still requires predecessor settlement,
target reconciliation, independent review, and a separate acceptance decision.
