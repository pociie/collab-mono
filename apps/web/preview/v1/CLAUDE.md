# Collab.AI Prototype

## Running the App
Open `Collab.AI Prototype.html` directly in a browser — no build step, no npm install.
Live-reload: save a .jsx/.css file and hard-refresh (⌘⇧R / Ctrl+Shift+R).

## Architecture
Browser-only prototype. React 18 + Babel standalone loaded via CDN.
**No module system** — all files share `window` as the global scope.

### File Load Order (matters — must match HTML script tag order)
1. `ds-primitives.jsx`  — Icon, Button, Badge, Avatar, AgentAvatar, AGENTS
2. `tweaks-panel.jsx`   — TweaksPanel, useTweaks (edit-mode infrastructure)
3. `shell.jsx`          — Sidebar, Topbar, NAV
4. `decisions.jsx`, `orchestrator.jsx`, ...feature files
5. `dashboard.jsx`      — Dashboard variants + PlansTab + PlanCreateModal
6. `notion-dashboard.jsx` — DashboardNotion variant
7. `app.jsx`            — Root App, view routing (loaded last)

## Key Patterns

### Adding a new view
Three places must be updated together:
1. `shell.jsx` → `NAV` array (sidebar entry + Topbar titles map)
2. `app.jsx` → `renderView()` switch-case + global comment at top
3. `Collab.AI Prototype.html` → add `<script type="text/babel" src="newview.jsx">`

### Exporting from a JSX file
```js
Object.assign(window, { MyComponent, MY_DATA });
```

### Referencing globals from another file
```js
/* global React, Icon, Button, MY_DATA */
```

### useState alias (avoid collision across files)
Each file uses a unique alias — do not use bare `useState`:
```js
const { useState: useStateMyView } = React;
```

### Edit mode tweaks
JSON between `/*EDITMODE-BEGIN*/` and `/*EDITMODE-END*/` in `TWEAKS_DEFAULTS`
is editable via the tweaks panel at runtime. Do not reformat this block.

## Styling
CSS variables defined in `tokens.css`. Theme toggled via `data-theme="dark|light"` on `<html>`.
Accent color and density are applied dynamically in `app.jsx` via `useEffect`.

Common layout classes (`app.css`, `kit.css`):
- `.card`, `.card.compact` — elevated surface
- `.h-stack`, `.v-stack` — flex row/column with gap
- `.grid-2`, `.grid-3`, `.grid-4` — CSS grid columns
- `.mission-row` — grid-based list row
- `.chip` — inline tag/badge
- `.u-truncate` — single-line overflow ellipsis
- `.mono` — monospace font

## MCP Servers (project-local)
- **serena**: code navigation & symbol search (`--context ide-assistant`)
  Call `mcp__serena__initial_instructions` at the start of each coding session.
