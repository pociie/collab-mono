# Design Tooling

## Boundary

- Package: `@collab/app-design-tooling`
- Boundary key: `app-design-tooling`
- Source path: `apps/components/supporting-domain/design-tooling`
- Governance role: `supporting-domain`
- Shape: `supporting-app`

This module owns the design-tooling compatibility facade for tool-runtime
contracts and generated registry access.

## Responsibilities

- Re-export tool-runtime public contracts for design-tooling consumers.
- Provide a generated registry subpath for design-tooling integrations.
- Keep compatibility with consumers that depend on design-tooling package names.
- Delegate durable tool runtime policy to `@collab/app-tool-runtime`.

## Does Not Own

- Tool runtime domain policy, launch readiness, or tool session state.
- Design preview protocol ownership.
- Display system theme, frame host, or style ownership.
- Design editor UI, source patch planning, or tool process startup.

## Provided Collaborations

- Inbound Port: compatibility re-export of design tooling and tool runtime
  inbound contracts.
- Read Model: compatibility re-export of tool runtime read models.
- Composition Bundle: compatibility re-export of tool runtime composition.
- Registry: generated design-tooling registry entrypoint.

## Consumed Collaborations

- Public Surfaces: `@collab/app-tool-runtime`, including inbound, read-model,
  composition, and generated contracts.
- Generated Registry: registry output produced by the tool-runtime generation
  workflow.

## Public Surfaces

| Subpath                                  | Purpose                                           |
| ---------------------------------------- | ------------------------------------------------- |
| `@collab/app-design-tooling`             | Compatibility facade over tool-runtime contracts. |
| `@collab/app-design-tooling/inbound`     | Compatibility inbound contract facade.            |
| `@collab/app-design-tooling/read-model`  | Compatibility read-model facade.                  |
| `@collab/app-design-tooling/composition` | Compatibility composition facade.                 |
| `@collab/app-design-tooling/generated`   | Generated design-tooling registry facade.         |

Do not add design editor implementation details to this package. Promote shared
tool concepts in `@collab/app-tool-runtime` instead.

## Structure Notes

This package is intentionally thin. Its main job is package-level compatibility
and generated-registry access, not a separate domain model.

## Validation

```sh
npm --prefix apps/components/supporting-domain/design-tooling run typecheck
npm --prefix apps/components/supporting-domain/design-tooling run test
npm --prefix apps/components/supporting-domain/design-tooling run build
npm run fitness:module-docs
```
