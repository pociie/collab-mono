---
name: visual-parity-loop-operation
description: Use when operating a UI visual parity remediation loop from a target screenshot or design reference, current app render, component registry, scorecard, subpart matrix, dispatch queue, and remediation packets. The skill helps agents distinguish component design-system drift from dynamic runtime data differences and assign bounded subagent work.
---

# Visual Parity Loop Operation

Operate a component-level visual parity loop from current evidence.

## Core Rules

- Start from current target/current evidence, not prior conversation memory.
- Treat the target reference as a component contract, not as exact mock data.
- Compare component existence, region placement, slot hierarchy, typography role, surface grammar, density, chart/bar anatomy, and overflow behavior.
- Do not fail parity because exact runtime values, timestamps, module names, metric counts, or local/live data differ.
- Read preflight before assigning UI work.
- Read scorecard and subpart matrix before writing code.
- Use the dispatch queue to choose serial-first, parallel-safe, read-only-review, or monitor.
- Preserve registered `data-component` and `data-slot` selectors unless the coordinator explicitly owns a registry change.
- Keep registry, crop, mask, threshold, and validation-script changes serial.

## Workflow

1. Discover the target reference, current app URL, viewport, workspace/data state, registry, visual audit command, and generated artifacts.
2. Confirm artifact freshness and capture fingerprint.
3. Inspect crop boundary confidence, mask coverage, dynamic slot coverage, and selector identity.
4. Read the component scorecard for drift ranking.
5. Read the subpart matrix for the internal component area involved.
6. Read the dispatch queue for lane classification and candidate subparts.
7. Assign only one serial measurement fix, or assign parallel component lanes with non-overlapping write scopes.
8. After writes, run validation and compare score deltas against the previous scorecard.
9. Record accepted dynamic-data differences separately from visual drift.
10. Update the active plan or completion audit, not this reusable skill, with run-specific status.

## Comparison Priorities

Judge these before pixel similarity alone:

- component identity and placement;
- required slot presence;
- slot order and relative geometry;
- typography role and casing rhythm;
- border, background, radius, shadow, chip, and badge grammar;
- row/card density and visible item count;
- chart grid, axis, point, tooltip, and insight-card anatomy;
- bar/sparkline/progress treatment;
- clipping, overlap, scroll exposure, and first-viewport readability.

## Avoid

- Do not copy target mock values into a live/local app just to improve visual similarity.
- Do not send subagents from a full-page screenshot alone.
- Do not patch visual polish while capture state, crop boundary, registry, or mask coverage is failing.
- Do not let two parallel workers edit the same global CSS tokens, layout grid, registry, or validation script.
- Do not promote a one-time target screenshot path into this reusable package.

## References

- [Component Comparison Contract](./references/component-comparison-contract.md)
- [Subagent Dispatch Protocol](./references/subagent-dispatch-protocol.md)
- [Legacy Design Review Skills](./references/legacy-design-review-skills.md)
