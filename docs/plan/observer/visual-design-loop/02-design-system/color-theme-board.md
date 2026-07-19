# Color Theme Board

Visual artifact: `color-theme-board.png`

Selection: `High Clarity`

## Intent

Compare harmonious color theme candidates for a calm, dense, report-like operational dashboard.

## Candidate Themes

### Clinical Light

- Crisp white and cool neutral surfaces.
- Strong readability and report clarity.
- Risk: can feel too sterile.

### Teal Operations

- Keeps the selected Option E teal accent.
- Strong operational identity.
- Risk: can become too teal-dominant if overused.

### Slate Report

- Blue-gray document tone.
- Strong report and inspection feeling.
- Risk: may feel muted unless status tones are clear.

### Warm Review

- Softer neutral base with warmer warning/danger balance.
- Good for quality review and recommendations.
- Risk: can drift toward beige if not constrained.

### High Clarity

- Stronger contrast for triage and critical states.
- Good for fast risk scanning.
- Risk: can become too alert-heavy for long sessions.
- Selected as the baseline theme.
- Use high-clarity tones for semantic status, focus, selected rows, thresholds, and critical action visibility.
- Keep neutral surfaces dominant so the app still feels like a report and inspection tool.

## Required Samples

For each theme, show:

- background
- surface
- surface-muted
- surface-raised
- surface-inset
- text
- muted
- border
- accent
- success
- warning
- danger
- info
- focus ring
- inline status text
- state indicator
- metric card
- selected table row

## Review Questions

- Which theme best supports long-running operational use?
- Which theme best supports report-like review?
- Which theme makes warning/danger clear without overwhelming the UI?
- Which theme avoids one-note color dominance?
- Which theme should be used as the implementation baseline?

## Implementation Notes

- Define semantic roles first, then map values: `background`, `surface`, `surface-muted`, `surface-raised`, `surface-inset`, `text`, `muted`, `border`, `accent`, `success`, `warning`, `danger`, `info`, `focus-ring`, `selected-row`.
- Every status color must be paired with a text label.
- Prefer inline status text, table columns, and state indicators over badges or pills.
- Warning and danger should be visible in tables and timelines without dominating neutral panels.
