# Option E Region Map

## Purpose

Cache the source-region layout for `option-e.png` so later parity loops do not reinterpret the reference image from scratch.

Source image:

- file: `../01-style-directions/option-e.png`
- size: `1536 x 1024`

Coordinate values are image-pixel based. Exact component crop coordinates come from the existing source-backed component references and browser validation report.

## First Viewport Structure

Option E uses a fixed operational app shell:

1. dark left sidebar starts at `x:0 y:0` and spans the full image height;
2. top command bar starts immediately to the right of the sidebar;
3. dashboard canvas begins directly below the topbar;
4. compact page header and runtime risk overview appear before the table;
5. module priority is the widest primary work surface;
6. correlation and architecture panels sit to the right as secondary analysis;
7. selected module, evidence timeline, and recommendations form one lower investigation row;
8. system status strip closes the dashboard.

## Source Regions

| Region | Component | Approx source box | Role | Loop priority |
|---|---|---:|---|---:|
| R0 | Workspace sidebar | `x:0 y:0 w:205 h:1024` | Persistent dark grouped navigation and product orientation | 1 |
| R1 | Top control bar | `x:205 y:0 w:1331 h:45` | Project/environment/live/search/refresh command layer | 1 |
| R2 | Page header | `x:226 y:58 w:1287 h:39` | Board identity, subtitle, last updated, refresh | 1 |
| R3 | Runtime risk overview | `x:226 y:104 w:1287 h:123` | First trust decision strip | 2 |
| R4 | Module priority panel | `x:226 y:235 w:710 h:349` | Primary refactor triage work surface | 2 |
| R5 | Runtime/static correlation | `x:948 y:235 w:327 h:349` | Secondary risk relationship explanation | 2 |
| R6 | Architecture signals | `x:1284 y:235 w:229 h:349` | Static architecture signal summary | 2 |
| R7 | Selected module detail | `x:226 y:596 w:371 h:310` | Selected module facts and issues | 3 |
| R8 | Evidence timeline | `x:606 y:596 w:411 h:310` | Runtime/static evidence sequence | 3 |
| R9 | Refactor recommendations | `x:1028 y:596 w:485 h:310` | Action queue with impact/effort | 3 |
| R10 | System status strip | `x:226 y:934 w:1287 h:63` | Telemetry pipeline status | 4 |

## Region Relationships

### Shell

- Sidebar width is about `13.3%` of the image width.
- Topbar height is about `4.4%` of image height.
- The main canvas starts at `x:205` and keeps a consistent left gutter near `21px`.
- Shell regions touch the top edge; there is no prelude, hero, or detached control area.

### Primary Work Surface

- Module priority width is roughly the combined width of two lower panels.
- Module priority is wider than the correlation panel and architecture panel combined individually.
- Correlation and architecture panels align vertically with module priority.
- The module table starts high in the first viewport and shows multiple rows without scrolling.

### Investigation Workflow

- Selected module detail, evidence timeline, and recommendations share the same top coordinate.
- Recommendations are the widest lower panel.
- The row reads left-to-right as selected module context, evidence, then action.

### Status

- System status is a compact strip, not a large panel.
- It spans the same content width as the main dashboard sections.

## Current App Comparison Notes

Current screenshot:

- file: `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- size: `1440 x 1100`

Known drift to track in the gap register:

- sidebar region exists, but visual role is light/flat rather than dark/grouped;
- topbar exists, but command structure is developer-control heavy;
- page title remains product-correct as `Agent Runtime Observer`, but board-title parity is an accepted/decision item;
- module table exists, but has fewer visible rows and less column parity than Option E;
- lower investigation row exists, but recommendation language is less action-generation oriented.
