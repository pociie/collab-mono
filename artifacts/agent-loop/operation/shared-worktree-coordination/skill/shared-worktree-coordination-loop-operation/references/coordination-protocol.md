# Coordination Protocol

## Preflight Record

Record:

- `baseline`: repository, parent worktree, branch, HEAD, porcelain-status digest,
  integration target ref and observed HEAD;
- `runtime`: run, canonical consumer, coordinator, active dispatches, unresolved
  messages;
- `assignment`: task, child worktree, branch, exact read/write/excluded paths,
  semantic conflict domains, and integration predecessors;
- `generated_outputs`: producer commands, source HEADs, output roots,
  ignore/tracking rules, reproducibility, settlement policies, and evidence
  refs for any install, validation, build, test, or generator side effect;
- `delivery`: output contract, validation, reviewer, commit policy, integration
  owner;
- `control`: governing contract ids and digests, dependency gate, timeout, retry
  limit, failure fingerprint, contribution state, and stop conditions.

Name private runtime records with the assignment id and full-HEAD-derived or
digest-derived suffix. A shared directory may contain many immutable inputs and
receipts; generic mutable names such as `preflight-input.json` and
`settlement-input.json` are not coordination surfaces.

## Routing Decision

Run Worktree Settlement before choosing a collaboration mode. It decides
whether the observed checkout may keep one writer, must route a known writer to
a child, must stop for ownership resolution, or must settle interruption,
lifecycle, effects, or retirement first.

Choose the task root first: readers may coexist, but exactly one writer holds
mutable claims, followed by a read-only validator and accepted integration.
Create a delegated child only for concurrent writer isolation, different base,
broad/destructive tooling, immutable-checkpoint recovery, long-running
availability, or a serialized semantic conflict. Record exact selector and
start receipt, full child lineage and claims; role, model, review, research,
ordinary commits, and ordinary cross-module scope are not child reasons.

Apply path and semantic-domain claims across every active worktree with the
same repository and integration target. A different worktree id is isolation
evidence, not permission for unordered overlapping work.

After report-only preflight allows a writer, acquire its claim through
`worktree_claim_registry.py`. The registry is one canonical JSON blob addressed
by `refs/collab/worktree-claims/v1`; acquisition and release update that ref with
an expected-old OID. Claim registry v1 compares every overlapping path/domain in
the Git common directory. It does not trust a caller-declared repository/family
to suppress a comparison. Acquisition reruns the digest-bound preflight and
release reruns the digest-bound settlement input.

Fan-in-only indexes belong to the integration owner. A worker creates the
content file and returns the desired catalog entry as handoff intent; it does
not edit the shared catalog. The integration owner adds accepted entries once,
after ordering all child contributions.

Different chat sessions may inspect one checkout, but a second chat does not
use the disjoint-writer exception. It remains read-only until the prior writer
checkpoints and claims are released or transferred.

## Dependency Gate

Model the continuation as four distinct transitions:

1. correction contribution published;
2. independent revalidation accepted;
3. accepted commit integrated with exact paths;
4. next phase released.

The fourth task depends on both the accepted validation record and the scoped
integration record. A worker's terminal event cannot satisfy either gate.

## Failure Fingerprint

Normalize a rejection from:

- invariant or acceptance-criterion id;
- affected contract field;
- sorted affected path set;
- validation command or evidence query;
- observed versus expected result category.

Retry count belongs to the fingerprint, not to a worker or dispatch. After two
failed corrections for the same fingerprint, settle as blocked or escalated.
Resume only when new evidence, an implementation change, or a governing
decision changes the fingerprint inputs.

## Integration Record

Record accepted child commit, exact changed paths, reviewer and decision,
target HEAD before integration, overlap check, integration commit, widened
validation, remaining target dirty paths, and lifecycle settlement.

Only accepted contributions integrate vertically into their direct parent.
Every descendant settles leaf-to-parent before a parent promotes, retires,
abandons, or integrates horizontally. The task root alone performs horizontal
fan-in and external push/PR activity under an explicit Git delivery contract;
children may not do either.

The handoff unit is a commit, not a mutable checkout. `cp` may materialize an
untracked temporary file but never substitutes for source integration because
it discards base identity, commit provenance, and three-way conflict evidence.
Use explicit cherry-pick/merge machinery in a clean integration checkout and
resolve only accepted paths.

Physical writer ownership follows the checkout. After independent acceptance,
settle and release the child worker claim; then acquire an integration-owner
claim in the target worktree before applying the commit or fan-in intent. A
competing winner in that interval fences integration and becomes an explicit
predecessor. Never write in the parent under a claim that names the child.
The target claim requires an exact full symbolic ref, target HEAD, physical-path
selector receipt, and task-root worktree identity. Release re-resolves the ref
and proves that it advanced to the settled integration HEAD.

## Contract Drift Fence

If an accepted baseline's target HEAD or governing contract digest changes,
record the existing commit as `fenced_contract_drift`. Stop reviewer,
integration, and next-phase successors; preserve the commit and retry budget;
then resolve ordering and revalidate in a fresh child based on the accepted
target. Only a new accepted review may move it to `integration_ready`.

## Recovery Matrix

| Condition                               | Action                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------- |
| valid accepted completion               | acknowledge, record, release                                               |
| capability-invalid completion           | fence successor, reconcile, issue fresh dispatch if needed                 |
| worker gone, commit preserved           | treat as orphaned contribution and validate; do not invent completion      |
| target dirty-path overlap               | stop integration and resolve ownership                                     |
| active cross-worktree path overlap      | stop the later lane and record an integration predecessor                  |
| active semantic conflict-domain overlap | serialize the lanes even when their file paths differ                      |
| governing contract changed after commit | preserve and fence the contribution; do not consume correction retry       |
| stale child baseline without overlap    | revalidate or rebase in the child, then review a new commit                |
| child retirement requested              | require clean status, settled lifecycle, and reachable contribution ref    |
| retry exhausted                         | settle blocked/escalated; do not recreate the same correction task         |
| interrupted dirty work, owner known     | create a safety checkpoint, then plan resume, transfer, fork, or preserve  |
| interrupted dirty work, owner unknown   | quarantine mutation and resolve ownership                                  |
| ref change with generated effect        | remove, checkpoint, or commit it by policy; record the receipt first       |
| clean orphaned commit                   | preserve and assign read-only independent review                           |
| retirement requested                    | require clean state, settled lifecycle/effects/resources, reachable result |
