# Hexagonal Structure Validation Checks

Use these checks after structural refactors or when auditing a module. Adapt paths to the target module.

## Basic Structure Inventory

```sh
find <module> -maxdepth 2 -type d | sort
find <module> -maxdepth 1 -type f | sort
find <module>/application -maxdepth 2 -type f | sort
find <module>/domain -maxdepth 2 -type f | sort
find <module>/composition -maxdepth 2 -type f | sort
```

Ignore generated folders:

```sh
find <module> \( -path '*/dist/*' -o -path '*/node_modules/*' -o -path '*/.turbo/*' -o -path '*/coverage/*' \) -prune -o -type f -print
```

## Public Facade Review

Check root public files:

```sh
sed -n '1,220p' <module>/index.ts
sed -n '1,220p' <module>/inbound.ts
sed -n '1,220p' <module>/read-model.ts
sed -n '1,220p' <module>/composition/index.ts
```

Look for:

- root exports of internal use-cases;
- root exports of concrete adapters;
- read-model exports that expose mutable domain internals;
- inbound exports that include concrete implementations.

## Forbidden Domain Imports

Domain should not import framework, provider, infrastructure, or foreign-module internals.

```sh
rg "from ['\\\"](@nestjs|fs|node:fs|path|node:path|http|https|@openai|@strands|socket|dapr|typeorm|prisma)" <module>/domain
rg "from ['\\\"].*(application|adapters|composition)" <module>/domain
```

Adapt provider names to the project.

## Forbidden Application Imports

Application should depend on domain and ports, not concrete adapters or composition.

```sh
rg "from ['\\\"].*(adapters|composition)" <module>/application
rg "new .*Adapter|new .*Client|new .*Repository" <module>/application
```

Some application factories may be transitional. Treat existing violations as migration targets and new ones as regressions.

## External Deep Import Check

External modules should import public facades, not internals.

```sh
rg "from ['\\\"].*<feature-package-or-path>/(domain|application|adapters)" .
rg "from ['\\\"].*features/<feature-name>/(domain|application|adapters)" .
```

Allow internal imports inside the same feature module.

## Flat Application Helper Check

Long-term source files directly under `application/` often indicate missing capability grouping.

```sh
find <module>/application -maxdepth 1 -type f -name '*.ts' | sort
find <module>/application/use-cases -maxdepth 1 -type f -name '*.ts' | sort
```

Classify each result before moving:

- domain judgment;
- application assembler/projector;
- use-case workflow;
- adapter/provider detail;
- shared technical utility.

## Domain Index Check

Each domain concept directory should have an `index.ts` that intentionally exports the concept's module-internal surface.

```sh
find <module>/domain -mindepth 1 -maxdepth 1 -type d | while read dir; do
  test -f "$dir/index.ts" || echo "missing index: $dir"
done
```

Review that `index.ts` does not become a grab-bag for unrelated concepts.

## Typecheck And Tests

After moving files or changing exports:

```sh
npm --prefix <module> run typecheck
npm --prefix <module> test -- <focused-test-file>
npm --prefix <module> test
```

Use the package's actual scripts if they differ.

## Fitness Function Candidates

Automate a rule when it is stable and repeated:

- no external deep imports into feature internals;
- no forbidden domain imports;
- no root-level generated files in source inventory;
- no implementation files directly under `application/` after migration completes;
- every `domain/<concept>/` has an `index.ts`;
- composition files are capability named;
- public facade exports only approved entries.

Start with report-only checks before making them hard failures.
