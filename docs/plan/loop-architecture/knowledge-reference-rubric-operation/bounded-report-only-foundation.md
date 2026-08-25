# Knowledge And Reference Rubric Operation — Bounded Report-Only Foundation

## Selection

This is the selected bounded implementation plan for the 2026-08-24 request.
Six-mode resolution selects `loop`: the work introduces a reusable lifecycle
rubric profile, deterministic validation, adversarial tests, reusable knowledge
guidance, a project operation Projection, and owner-hook integration. It does
not publish through a runtime adapter, approve a page, materialize prompt
context, mutate an index automatically, or promote a hard gate.

The integration checkout already contains material knowledge, reference,
rubric, and generated-portfolio work. This plan uses one serialized writer,
preserves those changes, extends the existing Knowledge Context Assessment
responsibility, and does not regenerate repository-wide artifact portfolio or
semantic-graph snapshots.

## Gap

The repository already separates:

- strict structural checks for IDs, indexes, sensitive content, claim/source
  linkage, and current-page verification;
- state and publication ownership;
- graph and dependency closure;
- retrieval/Projection/Execution Context schemas; and
- need coverage through `knowledge-context-assessment/v1`.

It lacks one stage-bound semantic interface that states when placement,
source quality, applicability, conflict materiality, representation coverage,
transformation fidelity, context omission, consumer fit, negative transfer,
and refresh priority require rubric evidence. Without that interface, a rubric
can be applied too late, applied to exact invariants, or used as an authority-
like total score.

## Outcome

Provide a reusable mechanism that:

1. binds one exact knowledge/reference target revision and digest;
2. activates only the criteria relevant to the current lifecycle stage;
3. preserves a protected authority, privacy, provenance, conflict, revision,
   and no-implicit-effect floor;
4. permits expiring user/task criteria only from cited context evidence;
5. reduces mandatory and qualifying evidence non-compensatorily;
6. selects a report-only next candidate compatible with the stage; and
7. records separate observations for coverage, false allow/block,
   disagreement, negative transfer, correction, drift, latency, and cost.

## Lifecycle Stages

| Stage                        | Primary semantic question                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `intake`                     | Does this item belong in reusable knowledge, project reference, or neither?             |
| `source_assurance`           | Are claims, sources, applicability, counterevidence, and context facets adequate?       |
| `pre_publication`            | Is the candidate reviewable and safe enough to request publication?                     |
| `projection_composition`     | Does a project/task Projection preserve source meaning and omissions?                   |
| `retrieval_selection`        | Does the selected claim set cover the declared need without unsafe fill?                |
| `execution_context_assembly` | Is the bounded delivery fit for this consumer, purpose, risk, and budget?               |
| `post_use_observation`       | What use, rejection, contradiction, outcome, or negative transfer occurred?             |
| `feedback_refresh`           | Does evidence justify a change, refresh, recompose, quarantine, or no change candidate? |

These are rubric activation stages, not mutable workflow or plan-phase state.

## Mechanism Allocation

| Requirement                                             | Owning mechanism                                       |
| ------------------------------------------------------- | ------------------------------------------------------ |
| schema, ID, digest, index, exact sets, expiry           | deterministic checker                                  |
| publication/add/update/supersede/archive lifecycle      | existing state and publication contracts               |
| graph reachability, cycles, dependency closure          | graph algorithm                                        |
| placement, applicability, conflict and fidelity meaning | lifecycle rubric and independent review                |
| retrieval/context sufficiency                           | existing context assessment plus selected-stage rubric |
| comparative candidate or refresh priority               | protected eligibility, then separate comparison        |
| publication, source mutation, context use, effect       | separately named owner and admission contract          |

Tests validate the mechanism; they do not become the mechanism that defines
semantic truth.

## Owned Scope

- `artifacts/loop-architecture/package/knowledge-context-assessment-contract/**`;
- `artifacts/loop-architecture/package/knowledge-repository-gate-policy.json`;
- `artifacts/loop-architecture/core/knowledge-governance.md`;
- knowledge discovery, assessment, and publication hooks;
- `artifacts/knowledge/**` routing and reusable operation guidance;
- `docs/reference/**` routing and project operation guidance; and
- this plan document.

Generated repository-wide registries, portfolio snapshots, semantic graphs,
runtime adapters, provider indexes, hard-gate activation, and live publication
are outside the selected scope.

## Deliverables

- `knowledge-lifecycle-rubric-profile/v1` and metric catalog;
- `knowledge-lifecycle-rubric-assessment/v1` closed schema;
- digest-bound `require_context` example, checker, and adversarial tests;
- reusable lifecycle-rubric knowledge and project operation Projection;
- README, governance, hook, and repository gate-policy integration; and
- index entries for both knowledge surfaces.

## Validation

```sh
node artifacts/loop-architecture/package/knowledge-context-assessment-contract/scripts/build_knowledge_lifecycle_rubric_example.cjs --check
node artifacts/loop-architecture/package/knowledge-context-assessment-contract/scripts/check_knowledge_lifecycle_rubric.cjs --check-all --pretty
node --test artifacts/loop-architecture/package/knowledge-context-assessment-contract/scripts/test_check_knowledge_lifecycle_rubric.cjs
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
node governance/documentation/knowledge-repository-boundary-fitness.mjs
```

## Completion And Promotion Boundary

The bounded implementation is complete when the profile, catalog, schemas,
example, checker, tests, knowledge page, reference Projection, and integration
prose pass targeted validation. Passing proves only structural binding,
activation-set resolution, protected-union retention, expiry, closed routing,
privacy scanning, and non-compensatory derivation.

Historical publication/retrieval labels, live consumer receipts, representative
affected-viewpoint review, calibrated promotion thresholds, runtime adapters,
and hard-gate activation remain dormant successors. They require separate
selection, independent labels, migration, waiver, rollback, and effect owners.
