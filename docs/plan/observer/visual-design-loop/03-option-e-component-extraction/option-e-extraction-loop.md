# Option E Extraction Loop

## Purpose

Define the repeatable loop for extracting, tuning, and recomposing components from `option-e.png`.

## Loop

### 1. Observe Screen Region

Pick one region from `option-e-screen-decomposition.md`.

Record:

- visual boundaries;
- user decision supported;
- visible data;
- repeated elements;
- interaction hints.

### 2. Extract Components

Add components to `option-e-component-tree.md` and `option-e-component-registry.md`.

Only extract a component when it owns:

- reusable structure;
- data contract;
- state contract;
- interaction;
- or a tuning handle.

### 3. Define Data Contract

Update `option-e-data-contract.md`.

Each component should know:

- required data;
- optional data;
- empty/loading/error behavior;
- status vocabulary.

### 4. Map Design Tokens

Update `option-e-design-token-map.md`.

Each component should reference:

- typography role;
- surface role;
- border role;
- status role;
- spacing role;
- effect role.

### 5. Build Or Update Workbench

Use the registry as the source of truth.

The workbench should show:

- actual sample UI;
- component states;
- tuning handles;
- screen region source.

Do not add workbench components that are not in the registry.

### 6. Vibe-Code Component

When adjusting a component, record:

- target component id;
- design issue;
- changed tokens or CSS;
- affected data/state contract;
- before/after artifact.

### 7. Recompose Screen

Apply the tuned component back to an Option E screen layout.

Validate:

- screen hierarchy still matches Option E;
- runtime observer identity is preserved;
- static quality supports refactor priority without taking over the product.

## Exit Criteria

The extraction loop is complete when:

- every visible Option E region has a component tree;
- every extracted component has data/state/token mapping;
- every high-priority component has a workbench sample;
- the full screen can be recomposed from registered components;
- browser screenshots pass visual validation.
