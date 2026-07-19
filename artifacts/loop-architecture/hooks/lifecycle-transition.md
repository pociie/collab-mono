# Lifecycle Transition Hook

## Purpose

Use this hook when a loop package changes lifecycle state.

## Lifecycle States

- candidate;
- draft;
- operating;
- improving;
- hardening;
- merging;
- retired.

## Checkpoint

1. Confirm the target lifecycle state.
2. Confirm the transition is supported by evidence.
3. Confirm package references and registry entries are updated.
4. Confirm report-only checks remain report-only unless hardening is approved.
5. Confirm retired or merged packages are marked or removed consistently.
6. When the transition delivers a completed slice, confirm source-control
   delivery evidence: commits, push status, pull request status, validation, and
   any handoff blocker.

## Hardening Rule

A report-only check may become a hard gate only when:

- the rule is stable;
- current violations are understood;
- the owner accepts the rule;
- a migration path exists;
- the rule is documented in the package or common architecture.
