# Structure Drift Patterns

Use this reference to identify existing code that has drifted away from the
target hexagonal shape.

## Discriminator Switch Drift

Signal:

- the same `kind`, `type`, `status`, or `variant` switch appears in several
  files;
- adding a new variant requires editing multiple unrelated consumers;
- domain rules are repeated in UI, adapter, or use-case code.

Preferred migration:

1. Define the discriminated union and variant vocabulary in the owning domain or
   read-model surface.
2. Move repeated judgment into a domain function, policy, or strategy registry.
3. Use exhaustive checks such as `assertNever` at the canonical boundary.
4. Replace scattered switch sites with the canonical function or registry.

## God Gateway Or Controller

Signal:

- a single gateway/controller owns many protocol handlers and business rules;
- handlers validate, decide, persist, publish, and project in one file;
- the package lacks clear `application/`, `domain/`, `adapters/`, or
  `composition/` boundaries.

Preferred migration:

1. Create inbound port contracts for each external capability.
2. Move business flow into application use-cases.
3. Move invariants and reusable decisions into domain objects or policies.
4. Keep the gateway/controller as a protocol adapter that calls inbound ports.
5. Move provider selection and concrete wiring into composition.

## Public Facade Bloat

Signal:

- root `index.ts` exports broad internal folders;
- consumers deep-import `application/use-cases/**`, `domain/**`, or
  `adapters/**`;
- package exports expose implementation details because no smaller public
  surface exists.

Preferred migration:

1. Identify what consumers actually need: commands, queries, read models,
   events, or composition APIs.
2. Add or tighten `inbound.ts`, `read-model.ts`, and `composition/index.ts`.
3. Migrate consumers to public subpaths.
4. Remove deep import allowances only after zero-consumer evidence exists.

## Procedural Application Use-Case

Signal:

- a use-case contains many nested conditionals and repeated state questions;
- policies, factories, validation, persistence, and projection are mixed;
- reusable boolean decisions are returned as raw primitives.

Preferred migration:

1. Extract domain policies for judgment.
2. Extract value objects or decision objects for reusable answers.
3. Keep factories limited to creation or rehydration.
4. Keep the use-case focused on loading state, invoking domain collaboration,
   persisting, and publishing.

## Generic Folder Accretion

Signal:

- `utils`, `helpers`, `services`, or `managers` become permanent source
  buckets;
- files are grouped by implementation habit instead of capability;
- composition files become catch-all provider registries.

Preferred migration:

1. Classify each file by domain, application, adapter, or composition role.
2. Group application files by external capability.
3. Name composition files by what they assemble.
4. Delete the generic bucket only after every file has a capability owner.
