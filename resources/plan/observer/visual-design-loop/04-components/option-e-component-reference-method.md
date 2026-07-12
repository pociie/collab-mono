# Option E Component Reference Method

## Problem

The first component workbench recreated components from the registry and data contract.

That made the workbench useful for rough component thinking, but it drifted away from `../01-style-directions/option-e.png`:

- the original screen coordinates were lost;
- component proportions changed;
- Korean/English mixed labels were simplified;
- some visible controls and status treatments changed;
- the workbench became a new design instead of an extraction surface.

## Correct Method

Use `option-e.png` as the visual source of truth before redrawing components.

The component loop should be:

```text
option-e.png
-> coordinate-based component reference HTML
-> per-component folder
-> component contract
-> editable HTML implementation
-> visual comparison against the source-backed HTML reference
-> recomposed screen
```

## Artifact Rules

- Component folders should be managed as HTML, not PNG.
- The reference view should use `option-e.png` through CSS background positioning instead of generating a separate crop image.
- The editable HTML component must be compared against the source-backed reference view.
- A component can be tuned only after naming its component id and source coordinates.
- The component workbench should show source-backed HTML components first, not newly invented samples.
- PDF is not generated unless fixed-page annotation is required.

## Individual Component Folder Rule

Each high-priority component should have a folder under `components/`.

Required files:

```text
components/{component-id}/README.md
components/{component-id}/{component-id}.html
```

Future implementation files:

```text
components/{component-id}/{component-id}-implementation.html
components/{component-id}/{component-id}-comparison.html
```

Do not generate PNG files inside `components/` by default.

Root-level screenshots can be generated only when a quick review artifact is explicitly needed. Component source of truth remains HTML.

## Review Questions

- Does the HTML reference view match the same visual region in `option-e.png`?
- Does the component contract describe the crop without inventing new structure?
- Can the component be implemented independently while preserving its original size/proportion?
- Can the component return to the full layout without changing hierarchy?
