# Option E Baseline Extraction

## Purpose

Index the cached baseline files created for Loop 0.

The detailed baselines are split into smaller files so later parity loops can load only the context they need.

## Baseline Files

| File | Use |
|---|---|
| `option-e-region-map.md` | source coordinates, region hierarchy, first-viewport structure |
| `option-e-visible-copy.md` | visible labels, headings, table columns, recommendation copy, unknown text |
| `option-e-density-baseline.md` | heights, gaps, row rhythm, panel proportions, density targets |
| `option-e-color-roles.md` | shell, panel, text, border, selected, and semantic status color roles |

## Baseline State

- Loop 0: `closed`
- later implementation evidence is recorded in `visual-parity-audit.md` and `../04-components/option-e-component-tuning-log.md`
- active restart work is owned by `option-e-restart-queue.md`

## Refresh Rule

Refresh these baseline files only when:

- `option-e.png` changes;
- accepted deviations change the reference interpretation;
- a later loop discovers that a cached baseline is wrong or too ambiguous.

Do not refresh them as part of every implementation pass.
