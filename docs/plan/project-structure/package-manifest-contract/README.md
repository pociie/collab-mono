# Package Manifest Contract Evidence

This directory stores run evidence for
[`package-manifest-contract-loop-plan.md`](../package-manifest-contract-loop-plan.md).

Role-based execution is complete only when the selected run produces the shared
inventory, selected role finding packets, fan-in report, and validation report
named by the plan.

Each role finding packet should include execution provenance for the selected
execution mode:

- `orca_orchestration`: Orca task id, dispatch id, worker completion, and
  dispatch verification.
- `codex_subagent`: Codex subagent id and completion summary.
- `local_coordinator_only`: coordinator execution note and reason independent
  workers were not used.

Expected artifacts:

- `01-shared-manifest-inventory.md`
- `02-root-manifest-finding-packet.md`
- `03-runtime-app-surface-finding-packet.md`
- `04-feature-service-surface-finding-packet.md`
- `05-config-infra-finding-packet.md`
- `06-web-tool-e2e-finding-packet.md`
- `07-dependency-ownership-finding-packet.md`
- `08-governance-fitness-finding-packet.md`
- `09-package-manifest-fan-in-report.md`
- `10-package-manifest-validation-report.md`

If a declared role is not executed in a run, the fan-in report should record it
as `declared_not_executed` with reason, owner, and next slice.
