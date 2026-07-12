# Loop Architecture Scripts

## Purpose

Scripts provide deterministic report-only checks for loop architecture and context-specific loop packages.

They support the hook protocols in [../hooks](../hooks/README.md).

## Report-Only First

All checks start as report-only.
Use `--strict` only after a rule has been accepted through lifecycle hardening.

## Standard Commands

Check common loop architecture:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
```

Check one context package:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py <package-path>
```

Check markdown links:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
```

Check registry consistency:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
```

Check local skills:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py <package-path>
```

Run combined fitness:

```sh
python3 resources/artifacts/loop-architecture/scripts/loop_fitness.py <package-path>
```

## Script Boundaries

- Scripts may report missing files, stale links, shape issues, and suspicious context leakage.
- Scripts must not choose architecture direction.
- Scripts must not hard-code one context package as the default rule.
- Context-specific hard gates belong in the context package, not in common scripts.
