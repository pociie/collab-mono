# In-Flight Requirement Scope Contract

## Purpose

`inflight-requirement-scope-decision/v1` separates requirements received while
one phase is active into current-phase contract changes, plan-wide bindings,
successor handoffs, separate workstreams, and unresolved context. It prevents a
phase-local note from becoming a silent global rule and prevents a plan-wide
requirement from disappearing in one phase document.

The decision is report-only. It does not edit a plan, advance a phase, admit an
instruction, or change authority. Mutable receipt and application state stays
under `.collab/memory/**`; accepted durable intent is written by the owning
plan-document editor to the active phase contract, a plan-wide binding, or the
named successor phase contract.

## Decision Rules

- A requirement with missing or conflicting scope/owner facts is
  `require_context`.
- A plan-wide invariant is recorded once in the roadmap's global binding and,
  when it affects current completion, also amends the active phase contract.
- A current-only requirement is `phase_local` and must not be copied into every
  successor.
- A successor-only requirement becomes an exact successor handoff rather than
  mutable state in the active phase document.
- A requirement that affects current and successor phases but is not a global
  invariant is `current_and_successor`; both document actions remain explicit.
- A requirement unrelated to the selected plan is `separate_workstream`.

Any active-phase amendment changes the phase contract fingerprint and returns
to readiness and six-mode reassessment before work resumes. History is never
rewritten retroactively.
