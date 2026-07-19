# Style Effects Criteria

## Product Context

The app uses Technical Inspector typography and High Clarity color.

Style effects must support:

- low-badge status communication
- table-first scanning
- clear selected row state
- accessible focus
- raw trace and evidence inspection
- restrained operational polish

## Evaluation Criteria

### Selection Clarity

- Can the selected row be found in one glance?
- Does selected state avoid looking like severity state?

### Focus Accessibility

- Is focus visible without depending on color alone?
- Does the focus ring work on buttons, table rows, and drawer controls?

### Surface Hierarchy

- Are table, detail, evidence, and raw trace surfaces distinct?
- Does layering avoid excessive shadows?

### Low-Badge Severity

- Can severity be read through inline text, markers, and row treatment?
- Are badge/pill containers avoided?

### Technical Evidence

- Does raw trace/code feel inspectable?
- Is inset styling strong enough without becoming heavy?

## Option Notes

### Linework Minimal

Best for: quiet table-first interfaces.

Risk: selected state can be too subtle.

### Layered Surfaces

Best for: separating panels and sections.

Risk: can become card-heavy.

### Focused Selection

Best for: keyboard-first workflows and strong selected row visibility.

Risk: selected/focus states can dominate if overused.

### Evidence Inset

Best for: trace and evidence-heavy workspaces.

Risk: hover and selection can feel less dramatic.

Selection: selected.

Implementation baseline:

- border: `#d6dde8`
- selected fill: `#f4f8ff`
- selected line: `#93c5fd`
- focus: `#2563eb`
- inset surface: `#eef2f7`
- shadow: restrained inset treatment

Rationale:

- The app's strongest inspection work happens in evidence, source reference, and raw trace surfaces.
- Inset styling clarifies technical evidence without adding decorative cards or badges.
- Selection remains visible but does not overpower evidence hierarchy.
- This option fits the low-badge direction because severity can be expressed through inline text, markers, row treatment, and evidence surfaces.
