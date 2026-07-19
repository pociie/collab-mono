# Tool Runtime

## Boundary

- Package: `@collab/app-tool-runtime`
- Boundary key: `app-tool-runtime`
- Source path: `apps/components/supporting-domain/tool-runtime`
- Governance role: `supporting-domain`
- Shape: `supporting-app`

This module owns the supporting runtime contracts for tools, tool manifests,
surface compatibility, launch readiness, service dependency readiness, tool
settings, bridge messages, sessions, and generated tool registry access.

## Responsibilities

- Model tools, manifests, interfaces, compatible preview surfaces, launch state,
  installation state, sessions, settings, and bridge messages.
- Provide inbound and read-model contracts for tool runtime consumers.
- Compose browser design-tooling runtime behavior from preview and display
  capabilities.
- Generate and expose the tool registry through the generated public subpath.
- Keep reusable tool runtime policy separate from individual tool UI packages.

## Does Not Own

- Design preview protocol ownership.
- Display theme or style ownership.
- Individual tool UI implementation, source patch planning, or editor-specific
  workflows.
- Plugin catalog service decisions or server-side plugin activation.

## Provided Collaborations

- Inbound Port: tool runtime and design tooling contracts.
- Read Model: tool catalog, launch, service readiness, linked application,
  compatible surface, settings, and action projections.
- Composition Bundle: browser design-tooling runtime assembly.
- Registry: generated tool registry public entry.

## Consumed Collaborations

- Public Surfaces: `@collab/app-design-preview` for preview host and protocol
  contracts.
- Public Surfaces: `@collab/app-display-system` for display runtime and style
  contracts.
- Runtime Adapter: browser environment, surface manifests, service dependency
  configuration, and generated registry files.

## Public Surfaces

| Subpath                                | Purpose                                    |
| -------------------------------------- | ------------------------------------------ |
| `@collab/app-tool-runtime`             | Tool runtime contracts and bridge helpers. |
| `@collab/app-tool-runtime/inbound`     | Tool runtime inbound contracts.            |
| `@collab/app-tool-runtime/read-model`  | Serializable tool runtime projections.     |
| `@collab/app-tool-runtime/composition` | Browser design-tooling composition.        |
| `@collab/app-tool-runtime/generated`   | Generated tool registry entry.             |

Do not deep-import generated files except through the generated public subpath.

## Structure Notes

Generated registry files belong under `generated/` and should be refreshed by
the package script. Tool-specific UI code should live in the owning tool package
and consume this runtime through public exports.

## Validation

```sh
npm --prefix apps/components/supporting-domain/tool-runtime run typecheck
npm --prefix apps/components/supporting-domain/tool-runtime run test
npm --prefix apps/components/supporting-domain/tool-runtime run build
npm run fitness:module-docs
```
