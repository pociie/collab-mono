# Phase 4B Fan-In Decision

## decision

`proceed-with-source-disabled-executable-preview`

## accepted

1. `design-preview` owns generic recipe descriptors, executable candidates,
   renderer ports, validation, receipts, and reset semantics.
2. `agent-runtime-observer` owns the correlation recipe registry, canonical
   runtime read model, closed prop schemas, and React renderers.
3. MCP owns registry publication, strict provider prompting/compilation,
   recipe-variant artifacts, revision/idempotency guards, discard, and selection.
4. Design Editor owns live registry cross-checking, gallery presentation,
   click/drag orchestration, and browser-safe tool routing.
5. Style preview and recipe preview reset each other so one frozen preview
   baseline remains authoritative.
6. A selected recipe remains a design direction with
   `sourceApplyAllowed: false`; it is not source approval.

## pilot_renderers

- scatter
- bubble
- heatmap
- small multiples
- table hybrid

These are registry capabilities, not a fixed generation trio or default output
order. The prompt planner chooses only directions relevant to the request.

## rejected

- arbitrary provider code, markup, selector, or graph AST
- DOM mutation as a recipe renderer
- recipe apply without exact registry/binding/capability/revision proof
- fake image output when no production image provider is configured
- source approval inferred from preview, drag, shortlist, or selection
