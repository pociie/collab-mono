---
name: frontend-app-design-system-contract
description: >-
  Use when starting or redesigning a frontend app, dashboard, admin tool, product UI, or reusable component set and Codex needs to define implementation-ready design-system contracts for semantic tokens, typography, spacing, component anatomy, state vocabulary, responsive density, and code handoff rules before writing or refactoring UI.
---

# Frontend App Design System Contract

Use this skill before large UI implementation or redesign work. The goal is to turn product intent into a small contract that the code can actually follow.

## Core Rules

- Start with the product surface and user decisions, not colors.
- Define semantic tokens before styling components.
- Keep the contract implementable in the current stack.
- Treat state vocabulary as part of the design system.
- Prefer a few consistent primitives over many one-off component classes.
- Avoid copying a reference style literally; extract decisions, constraints, and anti-patterns.

## Workflow

1. Inventory the current surface.
   - Identify app type: dashboard, SaaS app, admin tool, content site, mobile flow, marketing page.
   - List primary user decisions and repeated UI elements.
   - Inspect existing CSS variables, component primitives, spacing, radii, typography, and state classes.

2. Define foundations.
   - Colors: `background`, `surface`, `surface-muted`, `surface-raised`, `text`, `muted`, `border`, `accent`, `success`, `warning`, `danger`, `info`.
   - Spacing: use a small scale such as `4`, `8`, `12`, `16`, `24`, `32`.
   - Radius: define restrained roles for controls, panels, repeated cards, and overlays.
   - Type: define page title, section title, metric value, body, label, helper, code/path.
   - Elevation: prefer border and surface contrast; use shadows sparingly.

3. Define component contracts.
   - Button: variants, sizes, disabled, loading, focus, destructive.
   - Badge/status: allowed statuses, tone mapping, text labels.
   - Table/list: density, selected row, hover, empty, overflow, sticky header.
   - Toolbar: search, filter, sort, reset, visible/total count.
   - Detail pane: selected entity, source/evidence, actions, empty state.
   - Form controls: label, helper, error, disabled, focus.

4. Define responsive density.
   - Desktop: preserve comparison surfaces and detail panes.
   - Tablet: stack secondary panels while keeping controls near affected data.
   - Mobile: prioritize status, filters, primary rows, then detail. Do not shrink tables until unreadable.

5. Write the implementation handoff.
   - Name files/classes/components to create or adjust.
   - Record token names and allowed component variants.
   - Note what must not be restyled ad hoc.
   - Include validation commands and viewport checks.

## Validation

- Can a new contributor identify the allowed colors, spacing, radii, and component states?
- Are statuses named consistently across badges, rows, charts, filters, and actions?
- Does every repeated component have a primitive or documented local pattern?
- Is the design contract reflected in code tokens/classes, not only prose?
- Did you inspect desktop, tablet, and mobile behavior after implementation?

## Avoid

- Starting with decorative palettes before information architecture.
- Creating tokens that are just color names like `blue-1` with no semantic role.
- Introducing many component variants that are not used.
- Letting marketing-page composition rules leak into dense operational apps.
- Leaving accessibility, focus, empty, loading, and error states out of the contract.
