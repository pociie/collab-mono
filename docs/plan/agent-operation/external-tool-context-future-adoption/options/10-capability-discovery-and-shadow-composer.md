# Option O1: Capability Discovery And Shadow Composer

## Status And Selection Trigger

- Status: `not-selected`.
- Target level: L2.
- Select when manual profile/capability composition repeats across tasks or
  installed/provider drift creates measurable omissions or stale selections.
- Do not select merely to eliminate human review or to create a runtime gate.

## Outcome

Inventory locally available CLI/MCP/app/API surfaces, choose candidate reusable
profiles, and compose a candidate `external-tool-context/v1` in shadow mode.
The existing human/owner path remains authoritative while disagreements and
missing evidence are measured.

## Entry Gate And Owners

- L1 candidate independently accepted at an exact digest;
- one inventory adapter owner and one composition owner;
- stable capability/profile registry and refresh rules;
- sanitized observation policy and prohibited-data tests;
- named evaluator for mismatch categories and promotion thresholds.

## Implementation Slices

1. Define normalized inventory observations per tool surface, including
   version, capability name, observation time and source class.
2. Implement read-only discovery adapters behind application ports; keep SDK,
   CLI and MCP details in adapters and wiring in composition.
3. Implement deterministic minimum-profile selection and context composition.
4. Run manual and automatic records side by side without blocking work.
5. Emit sanitized mismatch classes: missing capability, stale profile, wrong
   surface, evidence omission, privacy rejection and readiness disagreement.
6. Feed repeated gaps into the knowledge change flow without automatically
   editing reusable knowledge.

## Acceptance And Telemetry

- deterministic fixtures for Orca, Git and GitHub surface variance;
- adversarial unknown-tool, renamed-capability, stale-observation, partial-MCP,
  absolute-path, handle and credential cases;
- semantic checker remains the final portable-record validator;
- measure coverage, false selection, missed required capability, privacy
  rejection, manual override and composition latency;
- independent reviewer approves the exact candidate and shadow report.

No promotion threshold is assumed here. The selected active plan must set it
from observed volume and risk.

## Rollback, Settlement And Replan

Disable automatic discovery/composition and retain mismatch evidence and manual
operation. Do not delete or rewrite knowledge profiles to hide mismatches.
Repeated identical inventory failures route to the owning adapter/provider
instead of spawning equivalent tasks.

## Non-Scope And Successor Decision

No private target storage, blocking gate, mutation authority or product change.
After stable shadow evidence, either keep O1 as advisory automation, select O2
for private JIT binding, or separately decide whether O3 is justified.
