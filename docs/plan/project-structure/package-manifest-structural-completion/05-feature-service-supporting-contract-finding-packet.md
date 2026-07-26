# Feature Service Supporting Contract Finding Packet

## role

Feature Service Supporting Contract Agent.

## scope

Read-only review of shared, feature, service, and supporting package manifest
role contracts.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Feature Service Supporting Contract Agent
- task_or_agent_ref: `019f79f8-a490-7cf1-a29c-bb4a972565b4`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- `shared/package.json`
- `apps/components/core-domain/*/package.json`
- `apps/components/generic-sub-domain/reporting/package.json`
- `apps/components/generic-sub-domain/provenance/package.json`
- `apps/components/generic-sub-domain/plugin-catalog/package.json`
- `apps/components/supporting-domain/*/package.json`
- scoped `tsconfig.json` files
- root `tsconfig.json`
- public import/export governance scripts
- `governance/module-boundaries/package-manifest-fitness.mjs`
- `governance/module-boundaries/import-path-fitness.mjs`
- `governance/ddd/context-map-fitness.mjs`
- `config/project-structure/module-boundary-map.mjs`
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)
- prior package manifest contract evidence

## current_findings

- Existing governance passes for package manifests, exports, public imports,
  import paths, and context map.
- `@collab/engine`, all core `@collab/feature-*` packages, and scoped
  `@collab/service-*` packages have consistent `main`, `types`, and `exports`
  pointing at `dist`.
- `@collab/app-plugin-catalog` is correctly shaped as private runtime wiring:
  `private: true`, `main: ./dist/main.js`, no `types`, no `exports`.
- Supporting libraries remain naming-ambiguous:
  `@collab/app-design-preview`, `@collab/app-display-system`, and
  `@collab/app-tool-runtime` are public/non-private libraries despite `app-*`
  names.
- `@collab/app-design-tooling` is the main manifest inconsistency: public,
  no `main`, no `types`, and exports source `.ts` files instead of built
  `dist` JS/types.
- Current governance does not catch the `@collab/app-design-tooling` issue
  because it checks export subpath presence, not per-subpath `import`/`types`
  shape or source-vs-dist target policy.

## accepted_candidates

- Keep shared, feature, and service packages public/internal-consumable with
  explicit exports.
- Keep `@collab/service-provenance` owning `@grpc/grpc-js` directly.
- Keep `@collab/service-plugin-catalog` gRPC packages as optional peers in the
  reusable service package while `@collab/app-plugin-catalog` owns concrete
  runtime dependencies.
- Keep supporting public packages public for now because active consumers use
  `app-design-preview`, `app-display-system`, and `app-tool-runtime`.
- Add report-only governance for public package export target shape.

## rejected_candidates

- Do not force every `@collab/app-*` package to `private: true`.
- Do not remove existing feature surfaces such as `./inbound`, `./read-model`,
  `./composition`, or `./runtime-orchestration`.
- Do not collapse service exports during this loop.

## deferred_candidates

- Supporting package naming policy: keep `@collab/app-*` as internal
  supporting-library vocabulary or migrate to clearer names later.
- `@collab/app-design-tooling` fate: normalize as built public facade, make
  private, or remove after consumers migrate.
- Typed export/composition decision for `@collab/app-plugin-catalog` remains
  deferred until consumer evidence appears.

## unresolved_decisions

- Should public packages with `tsconfig` `outDir: ./dist` be forbidden from
  exporting `.ts` source files?
- Should public workspace packages explicitly declare `private: false`?
- Should service root barrels remain broad surfaces or be constrained by
  explicit allowed export policy?
- Should `app-*` naming be allowed for non-runtime supporting libraries?

## proposed_changes

- Normalize `apps/components/supporting-domain/design-tooling/package.json` if
  the facade remains public.
- Extend export fitness to validate public export entry shape and flag source
  `.ts` targets unless explicitly allowed.

## validation_refs

Observed by subagent as passing:

```sh
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
node governance/module-boundaries/import-path-fitness.mjs
npm run fitness:context-map
```

## residual_risk

Governance currently passes despite the `@collab/app-design-tooling` export
shape gap, so fan-in should not rely on current fitness alone for that decision.
