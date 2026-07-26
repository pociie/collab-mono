# Collab Plugin Bundles

`apps/plugins/*` contains source-level plugin bundles that are loaded by
runtime composition surfaces. These directories are not npm workspaces and do
not own `package.json` manifests. The package-manifest contract treats them as
plugin bundles with virtual import aliases, not standalone packages.

## Current Source Of Truth

- Plugin bundle source lives in `apps/plugins/<plugin-id>/`.
- Each plugin must expose `index.ts` and `manifest.ts`.
- `manifest.ts` is the registry contract used by runtime and CI validation.
- RSC service registries are the composition points:
  - `apps/components/generic-sub-domain/board/adapters/inbound/rsc/plugins/plugin-registry.ts`
  - `apps/components/generic-sub-domain/reporting/rsc/plugin-registry.ts`
- Runtime contract validation is owned by:
  `config/cicd/scripts/reports/validate-plugin-runtime-contract.mjs`.

## Active Bundles

| Bundle            | Required Service | Slots                      | Notes                                                                   |
| ----------------- | ---------------- | -------------------------- | ----------------------------------------------------------------------- |
| `document-viewer` | `workspace.rsc`  | `doc-viewer`               | Registered in the board/workspace RSC surface.                          |
| `document-editor` | `workspace`      | `docs-board`, `doc-viewer` | Manifest-only bundle; no RSC registry binding is required yet.          |
| `report-viewer`   | `report.rsc`     | `report-content`           | Registered in the reporting RSC surface.                                |
| `design-editor`   | `report.rsc`     | `design-mockup`            | Registered in the reporting RSC surface and depends on `report-viewer`. |

## Bundle Contract

Every plugin bundle must keep this shape:

```text
apps/plugins/<plugin-id>/
  index.ts
  manifest.ts
  plugin.ts              # when the bundle has runtime behavior
  renderers/             # optional React/RSC renderers
  transforms/            # optional data transform helpers
  client/                # optional client components
```

`manifest.ts` must declare:

- `id` matching the directory name;
- `name`;
- `version`;
- `compatibleSlots`;
- `requiredService`;
- `serviceInterface.serviceId` equal to `requiredService`;
- `dependencies`;
- `configSchema`.

`index.ts` must export the manifest so registry validation and tooling can
discover it.

## Dependency Direction

Plugin bundles may depend on feature/service contracts and on sibling plugin
types when the manifest declares that relationship. Runtime apps import plugin
bundles only at composition boundaries. Domain packages must not depend on
plugin bundle internals.

Virtual aliases such as `@collab/plugin-document-viewer` are resolved by the
owning runtime app build configuration. They are intentionally not workspace
package names until the repository adopts a dedicated plugin package policy.

## Validation

Use the runtime contract validator when plugin manifests, registry bindings, or
service ownership changes:

```sh
node config/cicd/scripts/reports/validate-plugin-runtime-contract.mjs --strict
```

The validator checks plugin manifest shape, manifest exports, RSC registry
coverage for RSC-backed services, and deploy exclusion expectations for plugin
bundles.
