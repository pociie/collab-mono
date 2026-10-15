# Phase 20 — Authoring Guide And Reference Examples

- Phase ID: `prompt-authoring-phase-20-guide-examples`
- Plan status: `planned`
- Plan ref: `docs/plan/loop-architecture/prompt-authoring-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-prompting-end-to-end-owner`
- Predecessor phase: `prompt-authoring-phase-10-contract-baseline`
- Successor phase: `prompt-authoring-phase-30-evaluation-checker`
- Canonical state ref: `.collab/memory/loop-prompting-end-to-end/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Provide a concrete authoring surface and reference-only normalized examples
that let a requester express engineering intent without selecting architecture
internals.

## Entry Gate

- Phase 10 has an accepted, digest-bound boundary decision;
- the v2 schema and privacy contract still match the bound revision;
- exact guide/example write paths remain unclaimed by another writer.

## Inputs And Evidence

- accepted Phase 10 boundary;
- `prompt-work-request.v2.schema.json`;
- default Composition runtime-adapter boundary;
- six-mode routing dimensions as downstream facts, not user-selected labels.

## Owned Scope

- the prompt-authoring guide and its request templates;
- minimal and bounded-loop v2 reference examples;
- Composition/Loop Architecture navigation to the guide.

## Non-Scope

- raw prompt retention, live model evaluation, runtime adapter implementation;
- changes to mode, pattern, architecture, swarm, provider, or worker selection;
- application source and other artifact-owner contracts.

## Allowed Task Kinds

- `documentation_authoring`: write templates, crosswalks, examples, and
  anti-patterns;
- `reference_fixture`: create synthetic, opaque-ref v2 examples;
- `bounded_correction`: repair one schema/semantic/link failure fingerprint.

## Execution Contract

1. Write a guide with a compact request template, a complete template,
   field-to-owner crosswalk, good/bad synthetic examples, correction handling,
   and explicit stop conditions.
2. Add a smallest complete v2 example for a bounded single change.
3. Add a bounded-loop v2 example with finite iteration, validation, rollback,
   and material-change refs.
4. Label the existing example as a richer compatibility case rather than the
   baseline authors should copy first.

Every attempt binds the Phase 10 decision, phase revision, and example schema
digest. Examples are reference-only and cannot become runtime evidence.

## Observation

Observe schema-required field coverage, objective revision equality, privacy
flags, prompt-body absence, link targets, mode/worker preselection language,
and changes to the source schema or six-mode policy.

## Completion Contract

- examples contain opaque refs and synthetic descriptions only;
- a prompt may state contribution facts but may not select `orchestration` by
  naming agents or delegation;
- absence and conflict stay explicit;
- success criteria, validation, retry limit, and stop conditions are direct;
- repository presence never proves runtime availability or permission.
- guide crosswalk covers every required v2 engineering-context group;
- all reference examples validate against the v2 schema;
- objective revisions agree at both required locations;
- privacy remains `runtime_only` and `promptBodyStored: false`.

## Stop Conditions

Stop if a useful example requires a real prompt body, private transcript,
provider-specific command state, or facts owned only by a runtime adapter.

## HITL Conditions

Require owner input for a requested raw-prompt fixture, a schema meaning
change, a real credential/runtime locator, or a conflict between authoring
clarity and native owner boundaries.

## Worker Settlement

One writer owns the guide and examples. Any independent reviewer remains
read-only; its terminal state and exact reviewed candidate must settle before
transition.

## Validation

Run the v2 JSON Schema checker, objective-revision semantic check, Prettier,
strict local-link checks, and `git diff --check` over the exact candidate.

## Retry And Replan

Allow two bounded corrections for a changed schema, semantic, format, or link
fingerprint. An unchanged failure stops the phase.

## Blocked External Policy

Preserve an unavailable schema owner, validator, or acceptance owner with its
digest and wake condition. Do not substitute a guessed fact.

## Transition And Successor

Phase 30 receives only the reference examples and their declared validation
obligations. It does not treat an example as factual acceptance evidence.
A digest-bound transition must bind the guide/examples candidate before Phase
30 can be selected.

## Rollback

Revert or supersede the guide and new examples as one bounded source unit;
preserve the existing rich v2 example and unrelated documentation.

## Evidence

- guide and crosswalk digest;
- schema-valid example refs and checker receipt;
- privacy/forbidden-field report;
- format/link receipts bound to the candidate.

## Outputs

- one human-facing authoring guide;
- minimal and bounded-loop v2 reference examples;
- navigation links and a typed Phase 30 handoff.
