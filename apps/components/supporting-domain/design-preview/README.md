# Design Preview

## Boundary

- Package: `@collab/app-design-preview`
- Boundary key: `app-design-preview`
- Source path: `apps/components/supporting-domain/design-preview`
- Governance role: `supporting-domain`
- Shape: `supporting-app`

This module owns the supporting preview protocol and host SDK that lets design
tools inspect, measure, and temporarily apply preview operations to a running
application.

## Responsibilities

- Define the design preview protocol, request/response contracts, host events,
  measurement shapes, and preview operation shapes.
- Provide request creation and response helpers for tool-side and host-side
  communication.
- Describe preview capabilities and default supported request kinds.
- Define registered drop-zone, viewport hit-test, and placement-intent read
  models without exposing arbitrary DOM selectors from tool requests.
- Define report-only component-recipe candidates and host renderer reports;
  recipe rendering and runtime data bindings remain app-owned.
- Provide an opt-in state-driven recipe apply/reset port with atomic receipts;
  it does not encode recipes as DOM mutations or preview operations.
- Capture, restore, and release an exact content-addressed runtime baseline that
  composes active DOM preview operations with an app-owned renderer snapshot.
  Restore is atomic and reports whether a failed partial restore was
  compensated; the receipt never authorizes source mutation.
- Provide browser and React composition helpers for installing a preview host.
- Keep runtime-only preview operations isolated from source-code editing.
- Preserve `visual-offset-preview` as explicit transform-only evidence; it is
  not a flex/grid/position placement claim and cannot authorize source mapping.

## Does Not Own

- Tool catalog, tool installation, launch readiness, or registry generation.
- Display preferences, theme tokens, or frame host styling.
- Design editor UI, source patch planning, or source apply decisions.
- Product application behavior beyond the installed preview bridge.

## Provided Collaborations

- Inbound Port: preview request factories, protocol guards, and host capability
  descriptors.
- Read Model: preview protocol DTOs, measurements, operations, selection
  targets, and host event contracts.
- Runtime Adapter: browser preview host and React preview host composition.
- Runtime Baseline Port: source-owned operation/renderer capture with immutable
  SHA-256 receipts and exact restore/release semantics.

## Consumed Collaborations

- Runtime Adapter: browser `postMessage`, DOM measurement, selector resolution,
  app-provided editable target descriptors, and explicit drop-zone projection.
- Client Adapter: a design tool or runtime shell that sends preview requests and
  listens for host events.

## Public Surfaces

| Subpath                                  | Purpose                                        |
| ---------------------------------------- | ---------------------------------------------- |
| `@collab/app-design-preview`             | Preview protocol helpers and public contracts. |
| `@collab/app-design-preview/inbound`     | Preview request, response, and host contracts. |
| `@collab/app-design-preview/read-model`  | Serializable preview protocol projections.     |
| `@collab/app-design-preview/composition` | Browser preview host composition.              |
| `@collab/app-design-preview/react`       | React preview host wrapper.                    |

Do not deep-import private protocol or composition files from consuming tools.

## Structure Notes

This is a supporting-domain package. It provides reusable preview capabilities
for tools, but it should not absorb editor workflow, tool catalog, or source
mutation responsibilities.

## Validation

```sh
npm --prefix apps/components/supporting-domain/design-preview run typecheck
npm --prefix apps/components/supporting-domain/design-preview run test
npm --prefix apps/components/supporting-domain/design-preview run build
npm run fitness:module-docs
```
