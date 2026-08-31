# Loop Plan Generation Hooks

These are generation checkpoints, not globally ordered lifecycle Hooks.

These hooks keep loop plans repeatable and prevent one-off planning drift.

## Pre-Write Evidence Hook

- Inspect the requested plan directory and current source structure.
- Identify existing boundary, operating, next, checklist, roadmap, and implementation plans.
- Decide whether to update an existing document before creating a new one.

## Role Check Hook

- Assign the document one primary role: boundary, domain modeling, application structure, behavior preservation, execution roadmap, current state, next plan, checklist, work order, or model-change proposal.
- State where reusable domain values, inbound commands, outbound adapter contracts, and external public-surface types belong.
- Name forbidden neutral contract folders, alias-only type warehouses, or facade leaks the plan must prevent.
- Avoid mixing daily status, long-term architecture, and implementation checklist content in one document.

## Pre-Route Workflow Hook

- Use this hook when the plan needs agent architecture, parallel work,
  root-cause discovery, or token/speed/quality improvement.
- Classify work purpose and high-level AI execution-mode candidates first;
  derive capability requests and evidence requirements without treating the
  mode, workstream, coordinator mode, pattern, or execution surface as
  authority.
- Extract phase candidates from evidence before assigning agents.
- Select the primary architecture pattern from evidence signals: ordered
  handoff, independent review, capability branch, produce/validate/revise,
  dynamic worker assignment, or multi-level ownership.
- Define distinct role output contracts, communication policies, fan-in
  aggregation, disagreement handling, and final synthesis.
- State the improvement target for the architecture, such as root-cause
  discovery, token use, speed, quality, governance safety, or reusability.
- Keep findings report-only unless lifecycle hardening promotes enforcement.

## Post-Generation Plan Readiness Hook

- Write or update the plan draft and run document-level validation first.
- Hand off the materialized plan ref, document role, source evidence refs,
  validation refs, and prior readiness review ref when applicable.
- Run the report-only readiness analyzer for every generated plan.
- Use a fast coordinator review for small, low-cost, single-owner work; use the
  full readiness loop for multi-phase, cross-boundary, parallel, tool-heavy,
  validation-heavy, baseline-uncertain, or repeatedly revised plans.
- Separate durable roadmap content from one bounded active slice before
  execution is activated.
- Define baseline attribution, resource ownership, tool capability smoke and
  fallback, role-specific context capsules, and advisory budgets.
- Define a validation ladder and the smallest correction retry scope.
- Use one canonical evidence ledger when several reports repeat lifecycle or
  validation facts.
- Record `ready`, `ready_with_warnings`, `rescope`, or `blocked` as a
  coordinator decision; automated signals do not authorize execution.
- Link the accepted readiness artifact from the plan or active work order.
- For `rescope`, apply accepted findings, increment the review cycle, rerun
  document validation and the analyzer, then review again.
- For `blocked`, stop implementation until the recorded condition changes.

## Stop Condition Hook

- Include conditions that stop implementation and require user review.
- Stop conditions should mention public contract changes, behavior uncertainty, ownership boundary conflicts, and validation failures.

## Validation Section Hook

- Include focused test commands, typecheck/build commands, and architecture/fitness checks when applicable.
- Include search checks for forbidden contract folders, forbidden imports, stale aliases, and misplaced reusable types when ownership is part of the loop.
- For documentation-only plans, state that code tests are not expected for plan creation.

## Duplicate Plan Hook

- Search for nearby `*-plan.md`, `*-roadmap.md`, `*-checklist.md`, and `*-work-order.md` files with overlapping names.
- If a same-purpose document exists, update it instead of adding another loop plan.
