# Root Artifacts Cleanup Readiness

## Supersession

This readiness record is superseded by
[Root Artifacts Deletion Plan](./root-artifacts-deletion-plan.md) for future
work. The retention decision below remains useful as historical context for why
root `artifacts/` was kept during the earlier migration slice.

For current execution, do not follow the retention decision in this document.
Use the deletion plan and treat every root artifact path below as a pre-deletion
historical identifier.

## Purpose

This document records the Slice 7 cleanup decision for root `artifacts/`.

The cleanup decision is to retain root `artifacts/` intentionally as legacy
source evidence rather than delete or relocate it in this slice.

## Evidence

Current root file:

```text
artifacts/routing_map.md
```

Current legacy skill categories:

```text
artifacts/skills/agent
artifacts/skills/cache
artifacts/skills/code
artifacts/skills/design
artifacts/skills/design_backup
artifacts/skills/marketplaces
```

At the time of this historical record, `resources` references to root artifact
paths appeared in:

- `resources/artifacts/agents/agent-operation/`
- `resources/artifacts/agents/engineering/`
- `resources/artifacts/agent-loop/design/frontend-design-source/`
- `resources/artifacts/agent-loop/design/visual-parity-remediation/`
- `resources/plan/artifacts/`
- `resources/artifacts/loop-architecture/registry/loop-artifact-index.md`

These references are migration traceability evidence. They are not proof that
root `artifacts/` should become reusable loop architecture.

## Cleanup Decision

Status: retained.

Root `artifacts/` remained in place with an explicit README during this earlier
slice. That README is deleted with root `artifacts/` in the later deletion
plan.

Reasons:

- Converted loop packages still record legacy source paths for traceability.
- Design skill inventory still needs root design skill paths for follow-up
  conversion.
- Cache, marketplace, and backup directories have retention decisions but have
  not been archived or removed.
- `routing_map.md` has not yet been classified into common architecture,
  agent-operation reference, or archive.

## Completed Cleanup Actions

- Added `artifacts/README.md` to define the directory's current role.
- Added migration plans and inventories under `resources/plan/artifacts/`.
- Converted agent and code guidance into loop packages under
  `resources/artifacts/agents/`.
- Converted selected design guidance into local design loop references under
  `resources/artifacts/agent-loop/design/`.
- Classified cache, marketplace, and design backup directories as retained
  evidence.

## Not Performed

- No root `artifacts/skills/**` files were deleted.
- No cache or marketplace mirror files were promoted to loop architecture.
- No design backup assets were moved.
- No new reusable governance was added under root `artifacts/`.

## Follow-Up Conditions For Deletion Or Relocation

Before deleting or relocating root `artifacts/`, a future slice must:

1. Resolve `artifacts/routing_map.md`.
2. Decide whether retained marketplace/cache/backup evidence should be archived
   outside root `artifacts/`.
3. Remove or rewrite migration references that require legacy source paths.
4. Confirm converted loop packages no longer need legacy traceability paths.
5. Run link and registry checks.

## Validation

Use:

```sh
rg "artifacts/skills" resources/artifacts resources/plan
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
```
