# Legacy Structure Refactoring

Use this reference when cleaning old structure without breaking consumers.

## Migration Principles

- Do not remove a surface until its replacement and consumers are known.
- Treat old paths, old exports, and root barrels as public until search proves
  otherwise.
- Build the replacement before migrating consumers.
- Preserve compatibility wrappers or re-exports when external consumers may
  exist.
- Separate replacement construction, consumer migration, and deletion into
  different slices.
- Record validation evidence before deleting old files.

## Consumer Evidence

Search for:

```sh
rg "<old-package-or-path>" package.json apps config e2e governance docs artifacts --line-number
rg "from ['\"]<old-import>" apps config e2e governance --line-number
```

Classify matches:

- active source import;
- package script or runtime entrypoint;
- test fixture;
- current operating plan;
- historical run record;
- generated archive.

Only active consumers block deletion.

## Compatibility Patterns

- Compatibility re-export: keep old public imports stable while source files
  move.
- Adapter: preserve an old interface while delegating to a new implementation.
- Feature flag: switch consumers gradually when runtime behavior is risky.
- Strangler migration: route calls incrementally to the replacement.
- Deferred retention: document owner and reason when removal is not yet safe.

## Structural Refactor Slices

1. Add new public surface or target folder.
2. Add compatibility if public usage is possible.
3. Move one capability or consumer group.
4. Validate behavior and imports.
5. Search for remaining consumers.
6. Delete old surface only after zero-consumer evidence.

## Reporting

Report:

- old surface and replacement surface;
- active consumer evidence;
- compatibility strategy;
- validation evidence;
- old-surface removal readiness;
- deferred retention reason, if any.
