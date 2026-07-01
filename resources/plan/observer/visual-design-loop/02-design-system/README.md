# Design System Exploration

This folder is the active design-system exploration stage for `Agent Runtime Observer`.

At this stage, do not generate more full application screen options. The selected product direction is already based on Option E, with Synth E1 as the main overview reference and Synth E2 as the investigation workspace reference.

The purpose of this folder is to review design-system choices as visual boards and record decisions before UI implementation begins.

Component workbench artifacts in this folder are foundation references. The implementation-driving component workflow now starts from `../03-option-e-component-extraction/`, where `option-e.png` is decomposed into regions, component tree, registry, data contract, and token map. Do not add new app-specific components to this folder's workbench unless they are traceable to the Option E component registry.

Badge and pill-like visual elements are not part of the default direction. They should be avoided unless they function as real controls such as filters, segmented controls, or action buttons. Status should be communicated through table columns, inline text, icons, row treatment, panel hierarchy, and detail copy.

## Current Baseline

- Baseline board: `token-board.png`
- Product direction: runtime-led refactor intelligence
- Main overview reference: `../02-direction-synthesis/synth-e1-runtime-led-refactor-intelligence.png`
- Detail/workbench reference: `../02-direction-synthesis/synth-e2-evidence-first-refactor-workbench.png`
- Selected typography: `Technical Inspector`
- Selected color theme: `High Clarity`
- Selected density and spacing: `Evidence Expanded`
- Selected style effects: `Evidence Inset`

## Board Sequence

1. `token-board.png`
   - Baseline semantic token board.
   - Use this only as a starting point, not as final implementation truth.

2. `typography-board.png`
   - Report-like typography direction.
   - Compare title, section, table, metric, rationale, code/path, and Korean/English mixed text.

3. `color-theme-board.png`
   - Harmonized theme candidates.
   - Compare background, surface, text, border, accent, status tones, selected row, focus ring, and metric card samples.

4. `status-tone-board.png`
   - Status vocabulary and severity mapping.
   - Confirm that status is never color-only and does not depend on badges/pills.

5. `density-spacing-board.png`
   - Compact, standard, and expanded density.
   - Confirm table row height, panel padding, toolbar rhythm, and detail readability.
   - Adjustable category.

6. `component-foundation-board.png`
   - Core primitives before feature components.
   - Confirm buttons, state indicators, table rows, controls, detail panes, timeline items, and recommendation cards.

7. `style-effects-board.png`
   - Surface, border, elevation, focus, selected, and raw trace styling.
   - Confirm polish without decorative noise.
   - Adjustable category.

8. `motion-interaction-board.png`
   - Productive motion and attention motion rules.
   - Confirm reduced-motion fallback before implementation.

## Current Generated Boards

- `token-board.png`
- `typography-board.png`
- `color-theme-board.png`
- `density-spacing-board.png`
- `style-effects-board.png`
- `density-spacing-decision-matrix.png`
- `style-effects-difference-matrix.png`
- `style-effects-state-sequence.png`
- `status-tone/status-tone-options.png`
- `status-tone/status-tone-matrix.png`
- `component-foundation/component-foundation-overview.png`
- `component-foundation/component-state-matrix.png`
- `component-foundation/component-workbench.png`

## Category Artifact Folders

Use these folders for final review of subtle categories:

- `density-spacing/`
  - `density-spacing-options.html`: source artifact
  - `density-spacing-options.png`: static review snapshot
  - `density-spacing-criteria.md`: decision criteria
- `style-effects/`
  - `style-effects-options.html`: source artifact
  - `style-effects-options.png`: static review snapshot
  - `style-effects-state-sequence.html`: source state sequence
  - `style-effects-state-sequence.png`: high-resolution state sequence
  - `style-effects-criteria.md`: decision criteria
- `status-tone/`
  - `status-tone-options.html`: source artifact for low-badge status strategy comparison
  - `status-tone-options.png`: static review snapshot
  - `status-tone-matrix.html`: source artifact for semantic status mapping
  - `status-tone-matrix.png`: static review snapshot
  - `status-tone-criteria.md`: decision criteria
  - `status-tone-contract.md`: implementation-oriented status vocabulary draft
- `component-foundation/`
  - `component-foundation-overview.html`: source artifact for primitive anatomy and grouping
  - `component-foundation-overview.png`: static review snapshot
  - `component-state-matrix.html`: source artifact for state comparison
  - `component-state-matrix.png`: static review snapshot
  - `component-workbench.html`: source artifact for full component inventory, layout role, anatomy, states, and tuning
  - `component-workbench.png`: static review snapshot
  - `component-foundation-criteria.md`: decision criteria
  - `component-foundation-contract.md`: implementation-oriented component contract
  - `component-inventory.md`: full component inventory from Option E and Synth E1/E2
  - `component-samples.md`: realistic sample data for rendered component examples
  - `screen-to-component-map.md`: target screen to component mapping
  - `component-tuning-log.md`: vibe-coding adjustment log

Registry-driven follow-up:

- `../03-option-e-component-extraction/option-e-screen-decomposition.md`
- `../03-option-e-component-extraction/option-e-component-tree.md`
- `../03-option-e-component-extraction/option-e-component-registry.md`
- `../03-option-e-component-extraction/option-e-data-contract.md`
- `../03-option-e-component-extraction/option-e-design-token-map.md`

## Comparison Artifact Rule

Subtle categories such as density, spacing, border, elevation, selected state, and focus ring should not rely only on generated visual mood boards.

Use `comparison-artifact-guidelines.md` to decide whether the artifact should be:

- a measurement matrix,
- a difference matrix,
- a state sequence strip,
- or a GIF/motion capture when timing is the actual decision.

See `artifact-format-guide.md` when deciding which formats are needed for a design question.

See `comparison-artifact-guidelines.md` when the chosen format needs a specific comparison structure such as a measurement matrix, difference matrix, or state sequence.

## Prompt Log

Generation prompts are recorded in `image-prompts.md`.

## Decision Log

Record selected choices in `design-system-decisions.md`.

Do not treat generated image text, sample dates, or incidental numbers as final requirements. The markdown files are the source of truth for names, roles, and implementation constraints.
