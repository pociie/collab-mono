# Component Comparison Contract

## Purpose

This reference defines the component comparison evidence expected by the visual
parity remediation loop.

## Required Evidence

| Evidence | Purpose |
|---|---|
| target reference | design-system target or screenshot |
| current render | app state being judged |
| component registry | selectors, crop boxes, required slots, dynamic slots, masks, visual contracts |
| preflight report | artifact freshness, capture fingerprint, crop boundary, mask coverage, dynamic slot coverage |
| scorecard | component-level structural and visual drift |
| subpart matrix | component internals: selectors, rects, sample text, style contract, visibility |
| dispatch queue | routing decision for serial, parallel, read-only, or monitor work |
| component crops | visual evidence for current, target, and masked target |
| remediation packets | bounded subagent assignment material |

## Dynamic Data Policy

Dynamic values must be declared through registry slots or masks before scores
are used for remediation routing.

Accepted dynamic differences include:

- metric numbers;
- module names;
- timestamps;
- local workspace paths;
- runtime/live socket status values;
- chart point positions derived from live data;
- generated recommendation text.

These differences may still need layout protection. Masking a value must not
hide the component's chrome, controls, slot order, or visual hierarchy.

## Visual Contract Types

Common visual contracts include:

- `navigationStyle`;
- `commandStyle`;
- `barStyle`;
- `tableStyle`;
- `chartStyle`;
- `signalStyle`;
- `detailStyle`;
- `timelineStyle`;
- `recommendationStyle`.

Workers should route review by visual contract before making broad CSS changes.

## Blocking Conditions

Treat these as serial blockers:

- stale artifacts;
- wrong capture state;
- missing component selector;
- missing required slot;
- crop region mismatch;
- mask coverage too broad to judge component anatomy;
- dynamic values being scored as static text;
- shared write-scope conflict.

