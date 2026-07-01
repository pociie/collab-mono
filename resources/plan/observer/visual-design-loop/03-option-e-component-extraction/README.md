# Option E Component Extraction

This stage replaces the previous component-first workbench approach.

The goal is to treat `../01-style-directions/option-e.png` as the target application screen, decompose it into layout regions, extract every required component from the screen, and connect each component to data contracts, state contracts, design-system tokens, and vibe-coding tuning handles.

## Why This Stage Exists

The earlier component workbench started from expected component names. That created a risk:

- components could be invented before the target screen was understood;
- component granularity could become arbitrary;
- Option E layout hierarchy could be lost;
- vibe-coding changes could drift away from the application screen.

This stage reverses the process:

```text
option-e.png
-> screen regions
-> component tree
-> component registry
-> data contracts
-> design-token map
-> component workbench
-> screen recomposition
```

## Source Of Truth

- Primary target image: `../01-style-directions/option-e.png`
- Source notes: `../01-style-directions/option-e.md`
- Synthesis reference, overview identity: `../02-direction-synthesis/synth-e1-runtime-led-refactor-intelligence.png`
- Synthesis reference, investigation detail: `../02-direction-synthesis/synth-e2-evidence-first-refactor-workbench.png`
- Design decisions: `../02-design-system/design-system-decisions.md`

## Artifacts

- `option-e-screen-decomposition.md`
  - screen regions, information flow, and user decisions.
- `option-e-component-tree.md`
  - page, section, component, and primitive tree.
- `option-e-component-registry.md`
  - every extracted component with purpose, parent, children, data, state, tokens, and tuning handles.
- `option-e-data-contract.md`
  - runtime, static module, timeline, recommendation, and system status data contracts.
- `option-e-design-token-map.md`
  - component-to-token mapping based on selected design-system decisions.
- `option-e-implementation-sequence.md`
  - implementation order from skeleton to validated UI.
- `option-e-extraction-loop.md`
  - recurring workflow for extracting, tuning, and recomposing components.

## Output Rule

Do not create component mockups before the component registry exists.

After the registry is reviewed, use it to build or update a workbench. The workbench must be derived from screen-extracted components, not from a guessed component list.

## Current Registry Status

The initial registry has been reviewed against `option-e.png` and expanded to include:

- sidebar/topbar controls;
- runtime risk card variants;
- module table rows and cells;
- correlation chart pieces;
- selected module detail internals;
- evidence timeline row internals;
- recommendation card internals;
- system status strip items.

Next workbench or implementation artifacts should use `option-e-component-registry.md` as the source of truth.

## Current Layout Recomposition

The first desktop recomposition artifact is available in `../03-layout/`.

- `../03-layout/option-e-layout-skeleton.html`
  - browser layout source for the Option E desktop screen.
- `../03-layout/option-e-layout-skeleton.png`
  - quick review snapshot.
- `../03-layout/option-e-layout-skeleton-notes.md`
  - layout region and validation criteria.

This artifact checks the whole-screen structure before component internals are tuned.

## Vibe-Coding Rule

Every vibe-coding adjustment must name:

- target component id;
- source region in `option-e.png`;
- affected design tokens;
- affected data/state contract;
- resulting workbench or screen recomposition artifact.

This keeps visual adjustments connected to the target application.
