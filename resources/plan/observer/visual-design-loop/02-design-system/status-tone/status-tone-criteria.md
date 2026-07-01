# Status Tone Criteria

## Purpose

Define how status is communicated in `Agent Runtime Observer` without relying on decorative badges or status pills.

## Baseline Constraints

- Typography: `Technical Inspector`
- Color theme: `High Clarity`
- Density and spacing: `Evidence Expanded`
- Style effects: `Evidence Inset`
- Badge/pill usage: decorative status badges are avoided by default

## Decision Types

- Comparison decision: compare status treatment strategies under the same samples.
- State decision: verify that each state is distinguishable from related states.
- Contract decision: define state names, meanings, and presentation rules that can become components and tokens.

## Information Types

- Repeated comparison: the same dashboard sample is rendered with each strategy.
- Status vocabulary: each status has meaning, negative definition, visual signal, and usage context.
- Implementation contract: selected presentation rules must map to primitives such as `StateIndicator`, `InlineStatusText`, table row treatment, timeline marker, and detail copy.

## Required Status Groups

- System connection: `live`, `stale`, `disconnected`
- Context readiness: `sufficient`, `partial`, `insufficient`
- Execution decision: `continue`, `degraded`, `blocked`
- Coordination: `open`, `pending`, `approved`, `required`, `blocked`
- Workflow health: `healthy`, `degraded`, `critical`
- Static quality: `good`, `needs-work`, `at-risk`, `critical`
- Code maintenance: `ignored`, `deprecated`, `wrapper`, `generated`

## Evaluation Criteria

### Semantic Clarity

- The user can tell what the status means without opening a legend.
- `critical`, `blocked`, `stale`, and `disconnected` are visually and textually distinct.
- Warning states communicate attention, not immediate failure.

### Low-Badge Fit

- The primary status expression does not use pill or chip containers.
- Status is expressed through table columns, inline text, marker dots, row treatment, panel hierarchy, timeline markers, and detail copy.
- Functional controls may still use button, segmented-control, toggle, or filter shapes.

### Operational Usefulness

- The status treatment helps triage runtime confidence, context sufficiency, coordination blockers, workflow health, and refactor priority.
- The table remains scannable.
- The detail pane explains next action clearly.

### Accessibility

- Status is never communicated by color alone.
- Focus and selected states remain distinct from severity.
- Critical and warning tones remain readable on neutral and selected surfaces.

### Implementation Readiness

- Every status maps to a token role and component primitive.
- The same status vocabulary can be reused in tables, metrics, timelines, detail panels, and recommendations.
- Raw trace and evidence surfaces remain visually calmer than primary decision states.

## Review Questions

- Does the option preserve report-like readability?
- Can operators quickly distinguish stale data from a runtime failure?
- Can blocked execution be distinguished from critical-but-running risk?
- Does the row treatment help attention without creating an alert wall?
- Does the detail copy explain what to do next?
- Can this become reusable component primitives without one-off CSS?
