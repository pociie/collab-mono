# GitHub Work Item Reconciliation Hook

## Trigger

Run this hook before dispatching a GitHub-backed slice and whenever a
validation, integration, gate, contribution, dependency, or runtime-effect
state changes.

Also run it before closing an issue, publishing a branch, opening a pull
request, or promoting report-only behavior.

## Inputs

- current GitHub issue and pull-request metadata;
- parent, dependency, successor, and duplicate links;
- current Orca Run, Task, Dispatch, gate, and lifecycle receipts;
- exact integration target HEAD/tree and contribution commits;
- accepted validation, rejection, integration, and effect receipts;
- active path and semantic conflict claims;
- governing-contract and plan digests.

## Procedure

1. Capture one observed-at timestamp and immutable target baseline.
2. Build the provider-neutral work-item graph packet.
3. Run the report-only graph checker.
4. Compare `ready` and `active` GitHub items with actual Orca dependencies,
   owners, blockers, and gates.
5. Compare candidate and integration claims with Git reachability and exact
   validation receipts.
6. Compare activation or external-effect claims with owning effect receipts.
7. Run Active Work Change Impact Review when scope, ownership, dependencies,
   acceptance, governing contracts, or candidate validity changed.
8. Select one owner for each required GitHub, Orca, plan, or contribution
   update. Do not mutate several sources speculatively.
9. Publish a value-safe progress receipt and re-run the checker.

## Outcomes

- `consistent`: no durable or live-state update is required;
- `update_github`: append evidence or correct durable scope/dependencies;
- `update_execution_tracking`: reconcile Orca tracking without changing
  product behavior;
- `fence_stale_candidate`: preserve the contribution and block successors;
- `require_owner_resolution`: mutation remains fenced;
- `require_hitl`: create or wait on a digest-bound decision;
- `block_safety`: stop the affected lane.

## Guardrails

- A GitHub write never resolves an Orca gate by implication.
- An Orca task update never checks or closes a GitHub issue by implication.
- A local commit never marks `integrated` unless the target contains it.
- Do not copy raw runtime records or private agent material into GitHub.
- Do not update a durable issue body for every transient worker state; use
  append-only progress receipts.
- Do not close parent issues while required children, effects, or delivery
  evidence remain unresolved.

## Validation

```sh
python3 artifacts/loop-architecture/package/github-work-item-contract/scripts/check_github_work_item_graph.py \
  --input <graph.json> --format markdown --strict
```
