# Worktree Lifecycle And Settlement Protocol

## Use

Use this protocol when deciding whether a writer may continue in the current
worktree, must move to a child, or needs interruption recovery or retirement
settlement.

## Capture Once

Capture one immutable evidence packet:

- full repository, worktree, branch, HEAD, tree, base, target, and parent refs;
- raw porcelain-v1 `-z` digest and exact staged, unstaged, conflicted, and
  untracked paths;
- dirty-path owners, active writers, and semantic conflict domains;
- session, task, dispatch, terminal, checkpoint, claim, and lifecycle refs;
- contribution, review, integration, retained-ref, and reachability state;
- task-owned resources and external-effect outcomes;
- generated effects, including ignored paths: producer assignment/command,
  source HEAD, output roots, ignore policy, reproducibility, settlement policy,
  state, and evidence refs;
- observed workspace card/comment metadata.

Do not repeatedly rediscover a moving checkout while deciding. If any
authority-bearing input changes, capture a new packet.

Keep every packet at an assignment-and-HEAD-specific private runtime path. Do
not overwrite another chat's generic preflight or settlement filename. Writer
eligibility additionally requires a current atomic claim receipt from the
repository-shared claim registry.

Before checkout, switch, rebase, reset, or another ref change, run settlement
with operation `change_ref`. Do not proceed while a generated effect is
planned, present, or unknown. Remove reproducible ignored output, checkpoint
non-reproducible output, or commit explicitly selected generated source, then
record the settlement receipt.

## Decide Execution Surface

Allow a writer in the current worktree only when:

- it is the only writer;
- all dirty paths are owned by its accepted slice;
- its checkpoint matches current HEAD and dirty digest;
- lifecycle, claims, and external effects are settled;
- the work is short and bounded or the worktree is its verified child.

Route to a child for unrelated dirty state, a second tracked writer,
long-running/cross-module work, or a distinct accepted base. Resolve ownership
before routing when a writer or dirty path is untracked. A child is isolation,
not a way to bypass unresolved ownership or semantic conflicts.

For an Orca child, record the full parent worktree id and independently verify
the Git HEAD selected by the base ref. If the child includes an accepted but
not integrated contribution, record it as an integration predecessor.

## Settle An Interrupted Chat Or Worker

1. Preserve terminal, task, session, and Git observations.
2. Keep unknown outcomes unknown.
3. For dirty owned work, create a safety checkpoint.
4. For dirty unowned work, quarantine mutation and request an owner decision.
5. For a bounded orphaned commit, assign read-only independent review.
6. Reconcile external-complete/canonical-incomplete state before successors.
7. Choose resume, transfer, checkpoint fork, owned restore, commit adoption, or
   preserved abandonment.
8. Create a new recovery epoch after any accepted recovery mutation.

Release an atomic writer claim only with its owner token and a digest-bound
settlement reference. A terminal becoming idle, a clean status, or an Orca card
change does not release ownership.

## Retire

Retire only after clean Git state, contribution reachability, canonical claim
settlement, closed lifecycle, settled effects, and zero task-owned resources
or terminals. Terminal closure, claim release, retained-ref verification, and
worktree removal are distinct receipts.

## Improve

Translate recurring incidents into closed fingerprints and fixtures. Candidate
signals include stale comments, read-only mutation, terminal/lifecycle drift,
unknown dirty owners, stale checkpoints, target drift, duplicate retained
contributions, generated-output provenance gaps, and task resource leaks. Keep new automated controls
report-only until real runs and recovery behavior are accepted.

Run:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_settlement.py \
  --repo-root . \
  --input <worktree-settlement-input.json> \
  --format markdown
```
