# Typography Board

Visual artifact: `typography-board.png`

Selection: `Technical Inspector`

## Intent

Explore typography settings that give `Agent Runtime Observer` a report-like, inspection-oriented tone while keeping dense dashboard data easy to scan.

## Candidate Directions

### Report Professional

- More formal title rhythm.
- Clear report headings.
- Slightly stronger section labels.
- Good for quality review and audit surfaces.

### Operational Sans

- Neutral product UI tone.
- Fast table scanning.
- Lower visual personality.
- Good for repeated daily operation.

### Technical Inspector

- Strong code/path and trace readability.
- More technical hierarchy.
- Good for module investigation and evidence review.
- Selected as the typography direction.
- Use it as the base for code/path, trace snippets, module tables, evidence timelines, and selected module detail.
- Keep report readability by pairing it with clear section titles, measured line height, and restrained weights.

### Executive Review

- Polished summary and rationale emphasis.
- Clear high-level reading.
- Good for stakeholder quality reviews.

## Required Samples

- app title
- workspace title
- section title
- metric value
- table header
- table row
- status label
- recommendation rationale
- code/path
- raw trace snippet
- Korean/English mixed paragraph

## Review Questions

- Which direction feels most credible for reports?
- Which direction keeps table scanning fastest?
- Which direction handles code/path text best?
- Does Korean/English mixed text feel balanced?
- Should overview and investigation workspace share one type system or use emphasis variants?

## Implementation Notes

- Define type roles as tokens: `app-title`, `workspace-title`, `section-title`, `metric-value`, `body`, `label`, `helper`, `code-path`, `raw-trace`.
- Avoid applying monospace everywhere. Reserve technical type emphasis for paths, event ids, trace snippets, and code-like values.
- Korean/English mixed UI should prefer readable line height and stable weights over narrow condensed text.
