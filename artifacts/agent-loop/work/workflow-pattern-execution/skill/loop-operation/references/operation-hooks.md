# Loop Operation Hooks

These are checkpoint hooks for repeatable loop work. They are not runtime plugin hooks.

## Pre-Context Hook

- Inventory the loop plan directory with `scripts/loop_inventory.py`.
- Select canonical boundary, interface/modeling, operating/current, next, checklist, work-order, and proposal documents when they exist.
- Confirm the newest user request does not contradict the loop boundary.
- Ignore `.svg` and other diagram files unless the user explicitly asks for them.

## Pre-Edit Hook

- Name one slice and the public contract it must preserve.
- For role-based work, resolve the loop `agentComposition`, coordinator mode,
  binding authority, delegation, validator, integration owner and human gates.
- Identify the module boundary, non-responsibilities, and stop conditions.
- Classify each reusable type or shape touched by the slice:
  - domain-owned value, snapshot, decision, or settlement;
  - inbound command or result;
  - outbound adapter collaboration contract;
  - external public-surface read model or capability.
- Check whether any port, facade, or utility folder is acting as a neutral shared-contract warehouse.
- Confirm the validation commands or explain why the slice is documentation-only.
- Stop before implementation if the current model cannot support the slice without changing public contracts.

## Pre-Validation Hook

- Run focused checks first.
- Broaden to typecheck/build/full tests only after focused failures are understood.
- Add search checks for the slice's structural promise, such as forbidden shared-contract folders, forbidden internal imports, public-facade leaks, stale aliases, or raw discriminant/status branching in the wrong layer.
- Record skipped checks explicitly.
- Do not treat a generated plan or moved file as validation evidence.

## Running Supervision Hook

- Read canonical task and dispatch state before terminal output or workspace
  card state.
- Classify each assignment with the
  [Session Execution Supervision Hook](../../../../../observation/execution-supervision/execution-supervision-governance-structure.md).
- Track meaningful progress and liveness separately.
- Prefer a bounded event wait to repeated sleep/poll commands.
- Record every declared dependency wait, human gate, wake condition, and next
  check.
- After worker completion, record immediate reuse, explicit retention, or
  release before waiting for another result.
- Stop equivalent retries when the same no-progress fingerprint reaches the
  configured consecutive-checkpoint limit.

## Post-Slice Hook

- Update the appropriate operating/current/next/checklist/work-order/proposal document.
- Record validation evidence and unresolved risk.
- Reconcile task, dispatch, worker, claim, and workspace projection state; route
  any external/canonical completion mismatch to lifecycle reconciliation.
- Name the next slice or the blocker.
- Record which binding owned implementation, local acceptance, integration and
  any unresolved human gate; do not attribute delegated work to the coordinator.
- Avoid creating a new plan when an existing loop document has the matching role.

## Pre-Close Hook

- Keep phase acceptance separate from publication, integration, session close,
  and worktree completion.
- Assemble `runtime-operation-convergence/v1` only through public read APIs or
  CLI JSON; never inspect or edit raw canonical storage or projections.
- Confirm all tasks and workers are settled or explicitly blocked, every worker
  has a release/retention/transfer disposition, assignments and claims are
  released or transferred, and canonical/projection offsets and decision
  digests agree.
- Require final report and close checkpoint refs before canonical session close.
- Run the report-only convergence checker and route findings to bounded
  recovery. The checker does not authorize mutations.

## Blocked Hook

Stop implementation and report:

- the failed assumption;
- the model or boundary change required;
- the affected public contracts;
- the first safe slice after approval.
