# Display System

## Boundary

- Package: `@collab/app-display-system`
- Boundary key: `app-display-system`
- Source path: `apps/components/supporting-domain/display-system`
- Governance role: `supporting-domain`
- Shape: `supporting-app`

This module owns supporting display preferences, theme contracts, bridge
messages, frame host composition, React display helpers, and shared style
assets.

## Responsibilities

- Define display theme options, font options, display preference snapshots, and
  display bridge message contracts.
- Provide inbound and read-model contracts for display system consumers.
- Provide browser and React composition helpers for applying display state to a
  target frame or application surface.
- Publish shared CSS style assets through the `styles` export pattern.
- Keep UI display support separate from product workflow and tool runtime
  decisions.

## Does Not Own

- Tool catalog, tool launch readiness, or tool session state.
- Design preview measurement and operation protocol.
- Product-specific page layout or workflow state.
- Source editing, design editor UI, or generated tool registry ownership.

## Provided Collaborations

- Inbound Port: display system port and display target contracts.
- Read Model: theme, font, preference, and display bridge projections.
- Composition Bundle: browser display runtime, display frame host, and React
  display system helpers.
- Runtime Adapter: CSS assets for shared design-system, component variables, and
  themes.

## Consumed Collaborations

- Runtime Adapter: browser DOM, frame/window messaging, and app-provided display
  targets.
- Client Adapter: host apps or tools that select theme, font, and display
  preferences.

## Public Surfaces

| Subpath                                  | Purpose                                 |
| ---------------------------------------- | --------------------------------------- |
| `@collab/app-display-system`             | Display domain contracts and constants. |
| `@collab/app-display-system/inbound`     | Display system inbound contracts.       |
| `@collab/app-display-system/read-model`  | Serializable display projections.       |
| `@collab/app-display-system/composition` | Browser/frame display composition.      |
| `@collab/app-display-system/react`       | React display system helpers.           |
| `@collab/app-display-system/styles/*`    | Shared CSS assets.                      |

Do not deep-import private display implementation files from consuming apps.

## Structure Notes

This is a supporting-domain package. Keep reusable display primitives here and
keep product-specific UI composition in the consuming app.

## Validation

```sh
npm --prefix apps/components/supporting-domain/display-system run typecheck
npm --prefix apps/components/supporting-domain/display-system run test
npm --prefix apps/components/supporting-domain/display-system run build
npm run fitness:module-docs
```
