# Phase 12 App-Owned Source Mapper Implementation

- added `design-editor/component-recipe-source-mapping/v1`
- added the runtime-correlation mapper ID, revision, source adapter, and exact target
- validated registry/manifest/recipe/renderer/target/capability/data-binding pins
- revalidated the closed compiled-prop schema before producing an operation
- generated a deterministic canonical operation hash
- added `designEditor.mapComponentRecipeSource` and browser-safe routing
- removed hardcoded target file, abstract write scopes, and mapping revision from
  `DesignEditorApp`
- recomputed the operation hash during candidate construction
- included mapper ID, revision, operation hash, target file, adapter, and write
  scopes in candidate identity and source artifact projection
- added `runtimeCorrelationSourceDefault.ts` as the source-owned baseline
- changed preview reset to read the source-owned baseline
- displayed the pinned operation hash in the Source Candidate panel
- extended placement smoke to prove the mapping call and absence of source mutation
