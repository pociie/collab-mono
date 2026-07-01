# Hexagonal Structure Hooks

These hooks keep project shape changes aligned with hexagonal boundaries.

## Pre-Move Boundary Hook

- Identify the module root, public facade files, and current external consumers.
- Classify each file by responsibility before moving it.
- Preserve public imports through facades or compatibility wrappers when behavior preservation requires it.

## Dependency Direction Hook

- Check that domain has no imports from application, adapters, composition, frameworks, SDKs, filesystem, or provider clients.
- Check that application depends on domain and ports, not concrete adapters or composition.
- Check that adapters translate protocols or implement outbound ports.
- Check that composition owns concrete implementation selection.

## Public Facade Hook

- Expose stable contracts through `index.ts`, `inbound.ts`, `read-model.ts`, and `composition/index.ts`.
- Do not expose internal `domain/**`, `application/use-cases/**`, or concrete `adapters/**` unless they are deliberately public.
- Prefer adding a public read model over leaking a mutable domain object.

## Post-Move Hook

- Run `scripts/check_hexagonal_structure.py <module>` and compare new issues with known migration targets.
- Run focused tests and typecheck when imports changed.
- Record remaining violations as migration targets instead of silently accepting them.
