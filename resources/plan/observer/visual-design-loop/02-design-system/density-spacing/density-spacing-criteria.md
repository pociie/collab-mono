# Density And Spacing Criteria

## Product Context

The app is a low-badge, table-first operational observer.

Density must support:

- fast module priority scanning
- technical path/code readability
- selected detail investigation
- evidence and rationale review
- mobile priority order

## Evaluation Criteria

### Scan Efficiency

- How many rows are visible before scrolling?
- Can critical rows be found without badge containers?
- Are module paths readable at table density?

### Evidence Readability

- Is the rationale text readable?
- Is raw trace/code text readable?
- Does line-height support Korean/English mixed labels?

### Control Proximity

- Are toolbar controls close to the table they affect?
- Is filter/reset/search grouping clear?

### Table-To-Detail Rhythm

- Does selecting a row naturally connect to detail?
- Is the gap between row and detail too tight or too loose?

### Responsive Behavior

- Desktop: preserve table and detail comparison.
- Tablet: stack detail while keeping controls near affected data.
- Mobile: status, filters, primary rows, detail, evidence.

## Option Notes

### Compact Scan

Best for: fast triage and maximum visible rows.

Risk: evidence and rationale can feel compressed.

### Balanced Operations

Best for: default daily use.

Risk: fewer visible rows than compact mode.

### Evidence Expanded

Best for: investigation and report reading.

Risk: slower module scanning.

Selection: selected.

Implementation baseline:

- table row height: `44px`
- table cell horizontal padding: `16px`
- panel padding: `20px`
- section gap: `16px`
- detail line-height: `20px`
- raw trace padding: `16px`

Rationale:

- The selected product direction prioritizes evidence review, selected module investigation, and report-like reasoning.
- Technical Inspector typography benefits from additional line-height in raw trace and rationale areas.
- Low-badge status communication needs enough row and text space for inline state labels.

### Split Density

Best for: compact table plus comfortable detail.

Risk: needs strict implementation rules to avoid inconsistency.
