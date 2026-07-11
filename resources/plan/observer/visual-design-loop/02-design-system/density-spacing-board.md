# Density And Spacing Board

Visual artifact: `density-spacing-board.png`

Decision artifact: `density-spacing-decision-matrix.png`

Primary review artifacts:

- `density-spacing/density-spacing-options.html`
- `density-spacing/density-spacing-options.png`
- `density-spacing/density-spacing-criteria.md`

## Intent

Define compact, standard, and expanded density rules for the dashboard and investigation workbench.

This is an adjustable design-system category. It should be reviewed with the decision that decorative badges and status pills are avoided by default.

## Density Modes

### Compact

Use for:

- navigation
- table rows
- inline status text
- toolbar controls
- event timeline rows

### Standard

Use for:

- metric cards
- risk cards
- panel headers
- recommendation rows
- filter groups

### Expanded

Use for:

- selected module detail
- evidence rationale
- source reference preview
- raw trace preview
- empty/error recovery states

## Review Questions

- Is the table dense enough for module triage?
- Is evidence text readable enough for review?
- Are toolbar controls close to the data they affect?
- Can mobile stack status, filters, primary rows, detail, then evidence?
- Does the layout still communicate status clearly without badges or pills?

## Improved Comparison Method

Use a measurement matrix when reviewing this category.

The matrix must show exact values for:

- row height
- cell padding
- panel padding
- section gap
- evidence line-height
- raw trace padding
- mobile behavior

The current visual mood board is useful for overall feel, but the decision should be made from the HTML source, static PNG snapshot, and criteria markdown in `density-spacing/`.
