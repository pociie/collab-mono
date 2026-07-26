# Option E Density Baseline

## Purpose

Cache density, spacing, and hierarchy observations from `option-e.png` for later parity loops.

The values below are approximate. They should guide proportions and review thresholds, not pixel-perfect reproduction.

## Source Scale

- source image: `1536 x 1024`
- sidebar: `205px` wide
- topbar: `45px` high
- main content left gutter: about `21px` after sidebar
- primary content width: about `1287px`

## Vertical Rhythm

| Region | Source y | Height | Density role |
|---|---:|---:|---|
| topbar | `0` | `45` | compact global command layer |
| header | `58` | about `39` | compact board identity |
| runtime overview | `104` | `123` | compact trust decision strip |
| intelligence row | `235` | `349` | primary work surface and secondary analysis |
| investigation row | `596` | `310` | selected module to evidence to action workflow |
| system status | `934` | `63` | compact telemetry strip |

The first viewport should not contain large vertical whitespace before the shell, runtime decision strip, or table.

## Horizontal Proportions

| Row | Panel | Width | Proportion note |
|---|---|---:|---|
| shell | sidebar | `205` | dark persistent navigation |
| shell | main area | `1331` | command bar plus dashboard |
| runtime | overview strip | `1287` | spans all main content panels |
| intelligence | module priority | `710` | dominant primary surface |
| intelligence | correlation | `327` | secondary explanation panel |
| intelligence | architecture signals | `229` | narrow supporting signal stack |
| investigation | selected detail | `371` | context/facts |
| investigation | evidence timeline | `411` | sequence/evidence |
| investigation | recommendations | `485` | widest action queue |
| status | strip | `1287` | spans full dashboard width |

## Component Density Targets

### Sidebar

- compact grouped nav rows;
- group labels are small, uppercase, and muted;
- active section uses a restrained teal selected surface;
- footer settings remains visible near bottom;
- visual weight is strong because the whole sidebar is dark.

### Topbar

- one compact row;
- controls are product-level selectors and commands;
- search is wide but low height;
- icons/avatar are compact;
- developer/import controls should not dominate the closed state.

### Page Header

- title is large enough to identify the board, but not hero-scale;
- subtitle is one line or visually compact;
- last updated and refresh are small utility controls.

### Runtime Overview

- cards are short and horizontally dense;
- metric value is prominent but not oversized;
- sparklines are low-height;
- status is communicated through text, rail, and subtle card treatment.

### Module Priority

- table rows are dense enough to show about eight modules in the reference panel;
- table columns are many but scannable;
- selected row uses a subtle surface and rail;
- action controls are compact.

### Correlation And Architecture

- correlation chart is secondary, not bigger than the table;
- architecture cards are compact stacked rows;
- metrics are visible but not decorative.

### Investigation Row

- all three panels align at the same top coordinate;
- selected detail uses compact facts and issue rows;
- evidence timeline rows are compressed but readable;
- recommendations use compact cards with action buttons aligned right.

### Status Strip

- short strip with vertical dividers;
- status values are compact;
- active alert counts use icon/text treatment, not large badges.

## Current App Drift To Watch

- topbar closed height and content density may be acceptable but information architecture differs;
- current sidebar is light, reducing shell similarity;
- current module priority visible row count is lower than the reference;
- current intelligence row can leave large empty area if table height and side panels do not align;
- current lower panels start in the viewport but still read less like one integrated workflow.
