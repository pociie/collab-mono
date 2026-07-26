# Design System Requirements

## Purpose

This stage converts the selected Option E direction into implementation-ready foundations for `Agent Runtime Observer`.

The design system should support:

- runtime trust diagnosis
- refactor priority review
- evidence-first module investigation
- report-like quality review
- dense operational scanning
- accessible status and action states
- low-badge, table-first status communication

## Stage Constraint

During this stage, do not generate additional full application screen concepts.

Allowed image outputs are focused design-system boards:

- token board
- typography board
- color theme board
- status tone board
- density and spacing board
- component foundation board
- style effects board
- motion interaction board

Badges, chips, and pill-like decorative labels should not be used as default status UI. Use them only when they are functionally necessary as buttons, filters, segmented controls, or explicit user actions.

Full app screens can resume after design-system decisions are recorded.

## Required Design-System Areas

### 1. Typography

Goal: make the application feel like an operational report and quality review surface without losing dashboard scan speed.

Must cover:

- app title
- workspace title
- section title
- metric value
- table header
- table row
- status label
- recommendation rationale
- code/path text
- raw trace snippet
- Korean/English mixed labels

Evaluation:

- Does it feel credible for reports and inspection?
- Are numbers and ratios easy to scan?
- Are module paths and trace snippets distinguishable?
- Does Korean/English mixed text remain balanced?
- Is table text compact without becoming cramped?

### 2. Color Theme

Goal: choose a harmonious, calm operational palette where status tones are clear but not noisy.

Must cover:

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
- selected row

Evaluation:

- Are status meanings clear?
- Does the palette support long-running operational use?
- Does it avoid one-note color dominance?
- Does it keep danger/warning visible without making the whole UI alarming?
- Does the theme still feel report-like?

### 3. Status Vocabulary And Low-Badge State Expression

Goal: make runtime, context, confidence, coordination, workflow, and static quality states consistent across rows, columns, cards, timelines, filters, and detail panels without relying on badge-heavy UI.

Must cover:

- live
- stale
- disconnected
- sufficient
- partial
- insufficient
- blocked
- healthy
- degraded
- critical
- pending
- approved
- required
- ignored
- deprecated

Evaluation:

- Is every status text-labeled?
- Can severity be understood without color?
- Are row, card, and timeline states consistent?
- Are stale and disconnected visually distinct from critical failure?
- Can the state be understood through table columns, inline labels, icons, row treatment, and detail text instead of badge/pill elements?
- Are badges/chips avoided except for functional controls such as filters, buttons, and segmented selectors?

### 4. Density And Spacing

Goal: preserve high information density while keeping reports readable and touch targets reasonable.

This is an adjustable design-system category and should be explored through `density-spacing-board.png`.

Must cover:

- compact density for nav, inline status text, table cell, toolbar control
- standard density for metric card, panel header, recommendation row
- expanded density for evidence rationale, selected detail, raw trace preview
- table row height
- panel padding
- toolbar height
- desktop/tablet/mobile density behavior
- spacing scale
- content grouping rhythm
- table-to-detail relationship

Evaluation:

- Can operators scan module priority quickly?
- Can reviewers read evidence and rationale comfortably?
- Does mobile preserve status, filter, rows, then detail?

### 5. Component Foundations

Goal: define reusable primitives before feature-specific components.

Must cover:

- button
- icon button
- state indicator
- inline status text
- metric card
- risk card
- data table row
- toolbar
- filter control
- detail pane
- timeline item
- recommendation card
- raw trace drawer
- empty/loading/error/disconnected states

Evaluation:

- Are component states reusable?
- Are focus, hover, selected, disabled, loading, empty, error, stale, and disconnected states defined?
- Can the same primitives support overview and investigation workspace?
- Are decorative badge/pill components excluded unless they serve as functional controls?

### 6. Data Visualization Rules

Goal: make metrics and relationships actionable without decorative charting.

Must cover:

- correlation chart
- sparkline
- threshold marker
- score display
- ratio/progress display
- evidence count
- risk rank

Evaluation:

- Does every chart answer a triage or prioritization question?
- Are thresholds visible?
- Are labels available for non-color interpretation?
- Are small charts readable at dashboard density?

### 7. Report-Like Writing Style

Goal: make recommendations and rationales feel clear, auditable, and actionable.

Must cover:

- section titles
- recommendation labels
- rationale sentence pattern
- "why this module" explanation
- approval and action labels
- evidence summary language

Evaluation:

- Does the writing sound like an inspection report rather than marketing copy?
- Can a reviewer understand cause, risk, and next action?
- Are action labels specific enough to guide work?

### 8. Style Effects

Goal: define the non-color visual styling that gives the app polish without creating decorative noise.

This is an adjustable design-system category and should be explored through `style-effects-board.png`.

Must cover:

- border strength
- surface layering
- elevation/shadow
- selected row treatment
- focus ring
- inset/raw trace surface
- skeleton/loading surface
- icon stroke style
- chart line and point style
- divider rhythm
- inline status marker style
- non-badge severity emphasis

Evaluation:

- Do effects support hierarchy rather than decoration?
- Are shadows restrained enough for a dense dashboard?
- Are selected, hover, focus, and active states visually distinct?
- Does the UI avoid decorative gradients and excessive glow?
- Can severity be expressed without chips or badges?

### 9. Motion And Interaction

Goal: define animation as a state-understanding aid, not as visual decoration.

Must cover:

- live update pulse
- row selection to detail transition
- drawer open/close
- filter result count update
- stale/disconnected emphasis
- risk severity change highlight
- loading skeleton transition
- reduced-motion fallback

Evaluation:

- Does the motion guide attention to state changes?
- Can users disable non-essential animation through reduced-motion settings?
- Are motion durations short enough for repeated operational use?
- Are critical changes visible even when motion is reduced?

## Source Of Truth

- Images are for visual comparison.
- Markdown files define the actual contract.
- Final implementation should translate decisions into code tokens, component primitives, and state vocabulary.
