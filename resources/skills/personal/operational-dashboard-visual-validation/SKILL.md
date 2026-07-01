---
name: operational-dashboard-visual-validation
description: Use when validating operational dashboard UI changes with screenshots, responsive viewport checks, horizontal overflow checks, key shell visibility, and state rendering review.
---

# Operational Dashboard Visual Validation

Use this skill after changing a dashboard, observer page, command center, data-heavy table view, detail pane, or responsive app shell. The goal is to prove the UI is usable, not merely that it builds.

## Core Rules

- Validate the app in a real browser, not only with typecheck or build.
- Check at least one desktop and one mobile viewport.
- Confirm the first viewport shows the page title, current state, primary action, and highest-risk summary.
- Check `documentElement.scrollWidth > documentElement.clientWidth` to catch accidental horizontal page overflow.
- Capture screenshots and inspect them visually before calling the UI work done.
- Treat disconnected backend state as acceptable only when the UI renders it clearly as a state.

## Workflow

1. Run the narrow static checks first.

```bash
npm --prefix <app-path> run typecheck
npm --prefix <app-path> run build
```

2. Start the local app in a foreground terminal when the environment does not keep background processes alive.

```bash
npm --prefix <app-path> run dev
```

3. Use Playwright or an equivalent browser check for desktop and mobile.

```js
const { chromium } = require('playwright');

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
];
```

4. For each viewport, verify:

- the app route returns successfully,
- `h1` or page title is visible,
- main panel or workspace count is nonzero,
- risk summary or primary status controls are visible,
- horizontal overflow is false,
- screenshot file is nonempty.

5. Inspect screenshots for:

- clipped or overlapping text,
- controls wider than their containers,
- unreadable status badges,
- table overflow leaking to the page instead of staying inside a scroll container,
- mobile layout preserving priority instead of shrinking desktop columns.

## Evidence To Report

Report the commands and browser checks that passed. Include viewport names, whether horizontal overflow was detected, and screenshot paths when useful.

Example:

```text
typecheck: passed
build: passed
desktop 1440x1000: horizontalOverflow=false, screenshot=/tmp/app-desktop.png
mobile 390x844: horizontalOverflow=false, screenshot=/tmp/app-mobile.png
```

## Avoid

- Claiming visual quality from build output alone.
- Ignoring mobile because desktop looks good.
- Hiding page overflow with `overflow-x: hidden` before confirming the overflowing element is intentionally scrollable or fixed.
- Treating a backend connection error as a UI failure when the state is clearly rendered.
- Leaving screenshots unchecked after generating them.
