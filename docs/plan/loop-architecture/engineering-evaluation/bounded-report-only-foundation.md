# Engineering Evaluation Bounded Report-Only Foundation

## Selection

This document is the selected bounded implementation plan for adding work and
reusable-artifact evaluation to Loop Architecture. It is one executable phase,
not a mutable runtime record or a roadmap that authorizes later activation.

- Owner domain: `quality_gates_evaluation_and_promotion`
- Primary mode: `single_task`
- Mutation intent: repository documentation, schemas, examples, deterministic
  checkers, tests, and generated registry projections only
- Control strength: `report_only`

## Outcome

Provide one reusable engineering-evaluation kernel with two profiles:

1. `work`, which evaluates a revision-bound request, task, phase, slice,
   change set, delivery, or session without ranking a person, team, model, or
   provider; and
2. `reusable_artifact`, which evaluates intrinsic responsibility, contextual
   applicability, typed interoperability, adoption risk, negative transfer,
   realized outcome, and lifecycle sustainability.

The kernel compiles goal/question/metric intent into a frozen evaluation plan,
selects the smallest valid evaluation method for each claim, validates an
evidence-bound report, and calibrates false allow, false block, abstention, and
chance-corrected agreement. It grants no authority, acceptance, promotion,
migration, reuse activation, or effect.

## Changed Artifacts

- common engineering-evaluation governance;
- reusable package schemas, method catalog, work and reusable-artifact
  profiles, examples, checker, fixtures, and tests;
- one report-only operation profile;
- reusable knowledge and source analysis;
- authored compatibility registry and generated documentation projections;
- central checker registry when the package-local checks are stable.

## Compatibility

This work is additive. It does not rename or change the current semantics of
engineering rubrics, engineering gates, operational observations, phase
realization, reusable-artifact discovery, component interoperability, or
artifact RSI. Existing evidence-level identifiers remain compatible, while
their common definitions are copied into the new catalog pending a separately
accepted vocabulary-extraction migration.

The evaluation result is decision support. Existing acceptance, phase,
authority, integration, migration, and effect owners remain unchanged.

## Validation

1. Validate profile, plan, report, and calibration examples through the new
   checker.
2. Run regression tests for method compatibility, protected non-compensation,
   evidence floors, digest binding, role separation, zero denominators,
   model-judge controls, negative transfer, and calibration arithmetic.
3. Regenerate and validate the documentation surface after registry changes.
4. Run Loop Architecture checks and repository fitness.

## Stop And Rollback

Stop if the new kernel duplicates an existing owner, introduces a scalar
architecture/work score, lets missing evidence pass, allows a rubric or model
grader to grant authority, or requires changing an existing runtime contract.
Rollback is deletion of the additive package, operation, knowledge, plan, and
registry entries followed by regeneration of documentation projections. Do
not revert unrelated dirty-checkout changes.
