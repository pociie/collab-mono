# Pointer Anatomy Editing

Use this reference when implementing hover, click, overlay selection, or
component sub-element editing in the design editor.

## Target Resolution

Pointer selection should resolve in this order:

1. promoted anatomy target with stable selector and runtime measurement;
2. inspect-only anatomy target with stable selector but no safe edit action;
3. DOM/source candidate shown in diagnostics only;
4. blocked target with a visible disabled reason when the user explicitly tries
   to edit it.

Do not let arbitrary DOM hit testing create permanent editable targets.

## Functional Selected Element Surface

The selected element UI should answer:

- What part is selected?
- What can I do now?
- Which controls affect it?
- Which actions are preview-only?
- Which actions are disabled, and why?

It should not foreground:

- raw selectors;
- node ids;
- CSS variable names;
- source adapter ids;
- source file paths;
- artifact ids.

## Action Policy

| Action | Default Behavior |
|---|---|
| select | Always allowed for promoted or inspect-only targets. |
| highlight | Reversible preview operation. |
| style | Allowed only through style controls bound to the target. |
| resize | Allowed when layout capability exists. |
| hide/show | Reversible preview operation for targets marked visibility-editable. |
| content edit | Static design copy only. Runtime values stay protected. |
| delete | Structural proposal only; no source mutation from the UI. |
| reorder | Disabled until repeated-group mapping and source approval exist. |

## Implementation Checks

- Hover overlay and selected target must use the same target id.
- Reset clears all preview-only operations for the selected target.
- Dynamic text targets can be styled but not rewritten as static copy.
- Candidate-only targets stay out of the default anatomy tree.
- Technical target metadata remains available in diagnostics.
