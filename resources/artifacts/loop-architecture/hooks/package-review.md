# Package Review Hook

## Purpose

Use this hook when creating, changing, or reviewing a context-specific loop package.

## Checkpoint

1. Confirm the package has one structural entry document.
2. Confirm the purpose describes a reusable work context.
3. Confirm governance and guardrails are separated.
4. Confirm guaranteed local references exist.
5. Confirm discovered evidence is not listed as a required package file.
6. Confirm local skills have `SKILL.md`.
7. Confirm transient task status is not encoded as permanent governance.

## Script Support

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py <package-path>
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py <package-path>
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py <package-path>
```

## Report-Only Findings

Package review should report:

- missing local references;
- stale or deleted links;
- context-specific rules inside common architecture;
- common rules duplicated inside the package;
- local skill shape issues.
