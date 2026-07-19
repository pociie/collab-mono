# Subagent Dispatch Protocol

## Purpose

This reference defines how component work is split for bounded subagents in a
visual parity remediation loop.

## Dispatch Classes

| Class | Meaning | Action |
|---|---|---|
| `serial-first` | measurement, capture, registry, mask, selector, or threshold issue blocks useful UI work | coordinator fixes serial issue and reruns audit |
| `parallel-safe` | component-local drift with isolated write scope | assign a remediation worker |
| `read-only-review` | component is above threshold but has visible hotspot bands or strict-polish concern | assign reviewer first, convert to write only with concrete drift |
| `monitor` | component passes current contract with no concrete drift | no patch |

## Packet Requirements

A subagent packet should include:

- component id and label;
- visual contract type;
- current and target crop paths;
- candidate subparts;
- failing dimensions or hotspot bands;
- accepted dynamic slots;
- allowed write scope;
- forbidden files or shared resources;
- validation commands;
- reporting expectations.

## Parallel Safety Check

Parallel work is allowed only when packets do not share:

- registry files;
- validation scripts;
- global layout grids;
- global design tokens;
- the same component files;
- crop or mask configuration;
- score thresholds.

When in doubt, serialize through the coordinator.

