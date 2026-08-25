# Loop Governance

## Purpose

This document defines reusable governance for operating long-running loops.
It governs loop mechanics rather than module-specific architecture rules.

Module-specific constraints must live in the module's own governance document.

## Document Roles

Use these roles to prevent duplicate plans:

| Role       | Purpose                                                    |
| ---------- | ---------------------------------------------------------- |
| Boundary   | Defines ownership, scope, and non-responsibilities         |
| Operating  | Records how the loop is currently operated                 |
| Current    | Records accepted current direction                         |
| Next       | Records the immediate next slice                           |
| Checklist  | Records repeatable verification items                      |
| Work order | Records target queues or classification surfaces           |
| Roadmap    | Records phase or milestone order                           |
| Proposal   | Records stop-condition and model-change requests           |
| Skill      | Records reusable behavior that applies beyond one loop run |

## Loop Start Protocol

1. Identify the loop directory or workstream.
2. Inventory markdown documents by role.
3. Select the canonical documents for boundary, operating, current, and next roles.
4. Load supporting documents only when the task needs them.
5. Confirm whether the user asked for planning, execution, validation, or skill improvement.

## Loop Execution Protocol

1. State the selected slice.
2. Name the evidence that supports the slice.
3. Identify validation before editing.
4. Make the smallest behavior-preserving or document-preserving change.
5. Stop if the change requires a model change not covered by current documents.
6. Run validation or record why validation was not run.
7. Update the right loop document.

## Governance Fitness Layering

Use [Governance Fitness Management](governance-fitness-management.md) when a
loop needs to decide how much governance is appropriate.

Every loop should distinguish:

- framework governance: common loop rules that apply across packages;
- team governance: context-package rules selected for a workstream or team;
- individual governance: one worker's evidence, selected slice, validation, and
  report for the current run.

Common architecture owns the vocabulary and promotion rules. Context packages
own their selected control strength and local checks. Individual loop reports
own the current run state.

Use [Loop Scope Hierarchy Governance](loop-scope-hierarchy-governance.md) when
the reusable package itself must be classified as framework, team, or
personal. A personal loop is an identity-free reusable template whose live
selection remains in runtime configuration. Individual governance is the
current worker run and is not a fourth reusable scope.

Start governance checks as report-only unless the owning loop has accepted the
rule as strict or as a hard gate.

## Loop Skill Improvement Protocol

Use skill improvement when loop evidence shows:

- repeated skipped steps;
- repeated user corrections;
- repeated validation gaps;
- stale skill references;
- missing hook protocols;
- deterministic checks being rewritten by hand;
- same-purpose loops producing inconsistent quality.

Keep the skill focused on reusable behavior.
Keep loop state and one-off decisions in the loop documents.

## Governance Checks

Governance may be checked with scripts, search commands, or review checklists.
Start checks as report-only until the loop owner accepts them as hard gates.

Recommended check types:

- duplicate document role detection;
- missing canonical document detection;
- unresolved proposal detection;
- validation section detection;
- stale reference link detection;
- skill shape and metadata detection.

## Reporting Protocol

Every loop report should include:

- request classification;
- active source documents;
- selected governance layer and fit strength when governance rules are used;
- selected slice or stop condition;
- files or documents changed;
- validation performed;
- validation not performed and why;
- next slice or blocker.
