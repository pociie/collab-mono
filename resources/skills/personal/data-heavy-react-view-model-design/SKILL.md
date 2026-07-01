---
name: data-heavy-react-view-model-design
description: Use when refactoring or building a data-heavy React dashboard, observer UI, metrics page, command center, table-heavy screen, or report viewer where raw API/report DTOs need to be converted into stable UI view models before rendering.
---

# Data-Heavy React View Model Design

Use this skill to keep React dashboard components focused on user decisions instead of raw report shapes.

## Core Rules

- Separate raw DTO types, projection builders, and rendering components.
- Keep fetch/socket state in hooks or app containers; keep sorting, filtering, risk ranking, and action queue creation in view-model functions.
- Give components props that match the UI surface: summary metrics, rows, selected detail, actions, empty state, and evidence links.
- Do not make components reach through deep DTO paths when the value has a screen meaning.
- Preserve source ids, paths, commands, timestamps, and raw evidence access so users can reproduce decisions.
- Prefer pure functions for report-to-view-model conversion; they should be easy to typecheck and test without a browser.

## Workflow

1. Inventory raw inputs: report DTOs, runtime events, socket state, filters, selected ids, and manual user input.
2. Name the user decision surface before writing code, such as `RiskOverview`, `RefactorQuality`, `RuntimeTrace`, or `Validation`.
3. Create or update an `app/*view-model.ts` module for pure projection logic.
4. Move ranking/filtering/action builders out of component render bodies.
5. Return stable arrays and small objects from view-model functions. Include display-ready labels only when they encode domain meaning.
6. Keep local UI state close to the component when it is purely interaction state, such as selected row id or collapsed details.
7. Pass raw JSON only to explicit evidence/detail surfaces, never as the primary view model.

## Validation

- Run TypeScript checks after moving types and projection functions.
- Confirm components no longer duplicate the same sort/filter/risk ranking logic.
- Check that empty, missing, stale, and disconnected states still have explicit view-model values.
- Verify the rendered dashboard after the refactor when layout or visible data order changes.

## Avoid

- Moving all state into one large global object.
- Hiding domain rules inside JSX expressions.
- Renaming DTO fields into view-model fields without changing the responsibility boundary.
- Dropping raw evidence links, source paths, commands, or ids during projection.
- Treating a hook as a view model when it still mixes network effects with ranking and display decisions.
