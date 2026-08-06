# Phase 4 Recipe Contract Fan-In Decision

## decision

`proceed-report-only`

## accepted_contract

1. Generic `design-preview` owns serializable component-recipe descriptors,
   candidates, placement reports, the renderer report port, and an opt-in
   `report-component-recipe` request.
2. The request identifies a registered zone, never a selector. The host resolves
   the zone and checks target-scoped capability, mode, layout revision,
   recipe ID/revision/hash, binding, and candidate hash.
3. `agent-runtime-observer` owns the runtime-correlation recipe registry,
   canonical read model, closed prop schemas, graph DAG validation, renderer
   keys, and data binding.
4. MCP owns a separate component-recipe variant artifact and a closed proposal
   compiler. It does not change the meaning of style `AiDesignVariant`.
5. Direct recipe selection and image-reference conversion use different,
   versioned prompt profiles and provenance.
6. The initial renderer port reports compatibility only. Apply/reset is a
   separate decision after report-only validation proves data, accessibility,
   target, revision, and rollback contracts.

## pilot_registry

The observer may register these five IDs without making them a fixed generation
set:

- scatter
- bubble
- heatmap
- small multiples
- table hybrid

The direction planner selects only relevant IDs. Registry membership is an
allowlist, not recommendation order or generation policy.

## canonical_names

- variant kind: `component-recipe`
- protocol request: `report-component-recipe`
- pilot capability:
  `component-recipe:runtime-static-correlation`
- binding:
  `agent-runtime-observer/runtime-correlation-read-model/v1`

The legacy preview hit-test candidate name `recipe` may remain readable, but new
recipe flows use `component-recipe`.

## rejected_options

- encoding recipes as CSS, class, attribute, or text operations
- provider-generated graph AST, markup, or code
- generic preview package importing correlation domain types
- automatic image selection or drag conversion
- report-only structural mutation
- recipe ID without revision/hash
- source approval inferred from selection or preview success
