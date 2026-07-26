# Module Operating Model

This document defines how to work inside Collab modules during the
project-structure reorganization. It complements `AGENTS.md` and
`docs/architecture/project-structure.md`.

## Canonical Module Shape

Domain and service packages use this shape unless a package is intentionally
thin:

```text
<module>/
  domain/
  application/
    ports/
      inbound/
      outbound/
    use-cases/
  adapters/
    inbound/
    outbound/
  composition/
  index.ts
  package.json
  tsconfig.json
```

Some modules have additional test, generated, client, RSC, or provider
directories. Those additions must not weaken the dependency rules below.

## Layer Responsibilities

| Layer                | Owns                                                                                       | Must Not Own                                                          |
| -------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `domain/`            | business language, aggregates, value objects, domain events, invariants, pure calculations | React, SDKs, storage, transport, filesystem, timers, process env      |
| `application/`       | inbound ports, outbound ports, use-case orchestration, policy application                  | concrete adapter construction, UI rendering, network protocol details |
| `adapters/inbound/`  | controllers, gateways, CLIs, RSC handlers, message handlers                                | business decisions that belong in domain or use cases                 |
| `adapters/outbound/` | repositories, event publishers, SDK clients, DOM/browser/system integrations               | domain state transitions or orchestration policy                      |
| `composition/`       | module wiring, factories, anti-corruption layers, runtime assembly                         | new domain vocabulary hidden behind technical names                   |

## Dependency Direction

Allowed direction:

```text
composition -> adapters -> application -> domain
composition -> application -> domain
```

Forbidden direction:

```text
domain -> application
domain -> adapters
application -> adapters
domain/application -> React or SDK runtime
feature default entry -> concrete adapter implementation
```

When a layer boundary is unclear, inspect an established package under
`apps/components/core-domain/conversation` or
`apps/components/core-domain/team-collaboration` before inventing a new shape.

## Public API Rules

Feature packages expose stable collaboration categories through explicit
package exports. By default, feature consumers should use:

```text
@collab/feature-<name>/inbound       inbound use-case contracts
@collab/feature-<name>/read-model    immutable read contracts and projections
@collab/feature-<name>/composition   composition-root wiring contracts
```

The feature package root exists as a small facade but is not a default import
surface unless `module-boundary-map.mjs` explicitly allows it through
`governance.publicSurfacePolicy`.

Service packages may expose additional technical subpaths when those surfaces
are part of the package contract:

```text
@collab/service-<name>
  .             domain + application only
  ./engine      service composition root
  ./grpc        gRPC adapter
  ./client      remote client
  ./ui          framework-agnostic UI adapter
```

Do not add a convenient root export if it pulls SDK, React, DOM, transport, or
storage dependencies into consumers that only need the core language. If a
package needs a new public subpath, add it to `package.json` exports and model
any exact allowlist, root-facade restriction, or legacy exception in
`config/project-structure/module-boundary-map.mjs` under the package's
`governance.*Policy` metadata.

## Module Responsibility Documents

Every active package under `apps/components/**` should have a README that uses
the current package name, boundary key, source path, governance role, public
exports, collaboration contracts, and validation commands.

Use this standard heading set:

```text
Boundary
Responsibilities
Does Not Own
Provided Collaborations
Consumed Collaborations
Public Surfaces
Structure Notes
Validation
```

The README should be a refactor entry point, not a generated directory tour.
Keep module responsibility near the owning module, keep temporary slice status
in `docs/plan/**`, and add nested `AGENTS.md` files only for non-obvious
subtree-specific operating traps.

Do not force identical domain vocabulary across unrelated roles. Core-domain
packages can describe aggregates and invariants; runtime apps should describe
process wiring and adapter collaboration; supporting-domain packages should
describe reusable support capabilities.

## Naming Rules

- Use business event language for domain functions.
- Prefer `conduct` for application use-case execution where existing ports use
  that convention.
- Prefer `Repository` for persistence ports.
- Prefer `Publisher`, `Registry`, `Processor`, `Measurement`, or other explicit
  role names for outbound ports.
- Avoid leaking technical lifecycle words into domain language when a business
  event name exists.
- Keep package names stable unless a selected plan approves a rename.

## Tests And Fitness

Use focused checks before wider checks.

```sh
npm --prefix <package-path> run typecheck
npm --prefix <package-path> run test
npm --prefix <package-path> run build
node governance/ddd/context-map-fitness.mjs
node governance/documentation/module-documentation-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
npm run typecheck
npm run fitness
```

Choose wider checks when:

- imports cross module boundaries;
- public package entries change;
- `domain/application/adapters/composition` placement changes;
- bounded context relationships or composition surfaces change;
- root workspace, TypeScript reference, Turbo, CI, or governance files change.

## Refactor Rules

- Preserve behavior first. Do not mix structural cleanup with behavior changes
  unless the selected plan explicitly requires both.
- Move one responsibility at a time: one handler, one use case, one adapter, one
  public surface, or one package path.
- Before duplicating domain logic in an app or adapter, look for an owning core
  domain or generic subdomain package.
- Treat large files as signals, not proof. Location matters: large outbound
  adapters can be normal, while large controllers, gateways, use cases, and
  React components are more suspicious.
- If a new rule keeps appearing in prose, prefer a governance fitness check or a
  package README update.

## Documentation Rule

When a change affects why the module exists or how it collaborates with other
modules, update durable docs. When it only records a chosen slice, update
`docs/plan/**`. When it records generated evidence, write to an artifact
location instead of `docs/`.
