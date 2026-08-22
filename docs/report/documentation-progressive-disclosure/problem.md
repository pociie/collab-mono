# Documentation Progressive-Disclosure History Problem

## Metadata

- Status: `resolved-for-tracked-location-scope`
- Observation date: `2026-08-22`
- Scope: `portable preservation of the two accepted documentation-history files`
- Owner: `documentation-surface-contract-owner`
- Selected plan: `docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/50-artifact-package-migration-and-compatibility.md`
- Authority effect: `none`

## Summary

Two human-authored documentation artifacts were stored beneath the retired
`artifacts/loop-architecture/evidence/**` compatibility root. They were useful
review history, but their location overlapped generated Loop artifact ownership
and could be mistaken for a current execution or acceptance surface.

### P-DPD-001 — Review History Had A Deprecated Owner Path

- Evidence: the source snapshot contains exactly `architecture-review.md` and
  `improvement-plan.md` at content digests recorded by the Phase 50 migration
  contract.
- Impact: live documentation routing required a deprecated-root exception and
  an extra lookup hop.
- Expected state: preserve exact bytes under a portable report topic, route all
  live consumers there, and reject recreation of the old root.
- Disposition: `resolved-for-tracked-location-scope`.

### P-DPD-002 — Historical Evidence Could Be Mistaken For Current Authority

- Evidence: one file is an assessment and the other a candidate improvement
  plan; neither is a runtime, phase-transition, or acceptance ledger.
- Expected state: keep both as bounded evidence and preserve their partial
  historical reconstruction limitation.
- Disposition: `mitigated-by-report-boundary`.

## Unknowns And Acceptance Boundary

The files do not prove that every historical recommendation was implemented.
Independent acceptance of the Phase 50 candidate and any later runtime adoption
remain separate. Byte parity, live-reader migration, root absence, and
one-way compatibility are the acceptance criteria for this bounded relocation.
