# Supporting Artifact Directory Classification

## Purpose

This document records deletion decisions for non-primary historical skill
directories that previously lived under root `artifacts/`.

It supports Slice 6 of
[Artifact Skill Loop Migration Plan](./artifact-skill-loop-migration-plan.md).
It is an execution classification, not reusable governance.

## Source Snapshot

| Historical Source                 | Files | Deletion Decision                                       |
| --------------------------------- | ----: | ------------------------------------------------------- |
| `artifacts/skills/cache/`         |    26 | remove; cache material is not a loop package contract   |
| `artifacts/skills/marketplaces/`  |    51 | remove; marketplace mirrors are not local loop guidance |
| `artifacts/skills/design_backup/` |   254 | remove after design conversion decisions are recorded   |

Additional design backup signal:

- Historical `design_backup/open-design` contained 137 `SKILL.md` files.

## Classification Decisions

### Cache

Source:

```text
artifacts/skills/cache/
```

Decision: remove with root artifacts.

Rationale:

- The directory appears to contain cached plugin or skill package material.
- Cache material is not a stable loop package contract.
- Cache contents were useful for migration traceability, but are not promoted as
  authoritative guidance.

Follow-up:

- Root cleanup may remove cache material after canonical package references are
  checked.

### Marketplaces

Source:

```text
artifacts/skills/marketplaces/
```

Decision: remove with root artifacts.

Rationale:

- The directory mirrors external skill/plugin marketplace material such as
  addy-agent-skills and claude-plugins-official.
- Marketplace content should not become local loop guidance without explicit
  conversion.
- Existing converted agent/code/design references point to local converted loop
  packages, not marketplace paths.

Follow-up:

- If marketplace material is needed later, a future owner must reintroduce it
  through a dedicated plugin or marketplace package, not through root
  `artifacts/`.

### Design Backup

Source:

```text
artifacts/skills/design_backup/open-design/
```

Decision: remove with root artifacts.

Rationale:

- The directory contains a broad Open Design skill backup with many `SKILL.md`,
  example, asset, reference, and script files.
- It overlaps heavily with `artifacts/skills/design/`, but the file shape is
  closer to original skill bundles.
- Selected design guidance has already been converted into local design loop
  references. The broader backup is not promoted as a canonical source.

Follow-up:

- Do not promote backup files directly into loop packages.
- When a design loop needs a backup asset or reference, copy or convert only the
  minimal local reference into that context package.
- If future design work needs backup examples, it must introduce them through a
  specific design-loop conversion slice.

## Guardrails

- Do not recreate cache, marketplace, or backup directories under another root
  without a named owner and package boundary.
- Do not treat cache or marketplace mirrors as guaranteed local references.
- Do not make backup examples authoritative design contracts.
- Do not move provider-specific assets into common loop architecture.
