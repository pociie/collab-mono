# GitHub Work-Item Shadow Pilot Protocol

## Purpose

This protocol turns Phase 40 into one reconstructable, report-only
issue-to-effect evaluation. It defines when the pilot may start, how a payload
is selected, which hook receipts are required, how failure behavior is tested,
and how an owner disposition is recorded without activating a provider hook
adapter.

## Record And Authority

The canonical exchange shape is `github-shadow-pilot-record/v1`, defined by
[the schema](../schemas/github-shadow-pilot-record.schema.json) and checked by
[`check_shadow_pilot_record.py`](../scripts/check_shadow_pilot_record.py).
Tracked examples and reports are sanitized projections; mutable phase state
belongs in the Phase 40 canonical runtime boundary.

The checker can accept a truthful `pre_entry` record while returning
`pilotExecutable: false`. Evidence validity is not entry acceptance. Only the
phase transition owner can select Phase 40 after Phase 30 acceptance and
resource settlement. Only `execute_now` from the execution-intake owner permits
an Orca writer dispatch. Only the repository maintainer may merge, and only the
adoption owner may publish the terminal disposition.

## Step 0: Pre-Entry Reconciliation

Before Phase 40 is selected:

1. Read PR #75 state, reviews, checks, base/head, and merge state.
2. Read issue #77, Project Fields, label, Type, relationships, and current
   blocker.
3. Read the exact candidate commit/tree, hook-set revision, checker result, and
   Orca worktree settlement.
4. Emit a `pre_entry` record with no Phase 40 hook invocations.
5. Keep the payload `not_selected`; a candidate-only form cannot prove
   mainline intake behavior.
6. Name one blocker fingerprint and resume condition. Do not create an
   equivalent pilot Task while the fingerprint is unchanged.

The repository example intentionally demonstrates this state.

## Step 1: Open The Entry Gate

After PR #75 merges, refresh rather than editing the old record in place:

1. Verify the merged candidate is reachable from the current default branch.
2. Run default-branch repository fitness and provider read-back.
3. Settle the Phase 30 worktree, branch, PR, provider writes, and transition
   evidence.
4. Bind the accepted Phase 30 transition, independent review, verified mainline
   contract, settled resources, and strict hook-set validation.
5. Select Phase 40 revision and publish a new digest-bound snapshot.

All five gate fields must be accepted/verified/settled. The provider adapter
state remains `inactive`.

## Step 2: Select One Pilot Payload

Select exactly one low-risk, meaningful payload after mainline verification:

- prefer `post_merge_child` when the new Issue Form, native Type, category
  label, typed Fields, and relationship creation must be exercised together;
- use `control_issue` only when #77 itself has a bounded outcome that can
  exercise the same lifecycle without manufacturing source work;
- do not create a dummy code change solely to make the pilot look complete.

The payload records one issue ref, one outcome, bounded path refs, and exact
validation refs. Production effects, permission widening, provider adapters,
and unrelated cleanup remain out of scope.

## Step 3: Context And Provider Intake

Apply the first four bindings in order:

1. `pre-context-discovery` — bind the issue outcome, knowledge catalog, selected
   claims, exclusions, and freshness.
2. `post-knowledge-publication` — when a durable knowledge change is accepted,
   compare its operation and target read-back; otherwise record an applicable
   no-publication limitation without inventing an effect.
3. `pre-provider-reconciliation` — compare Issue, Type, label, Fields,
   relationships, requested mutation, authority, and before digest.
4. A separately authorized provider operation performs the mutation.
5. `post-provider-reconciliation` — re-read the provider and compare the
   operation/read-back digests.

The receipt sequence is fixed even when a boundary is a report-only
no-operation observation. Post receipts cannot claim prevention, rewrite, or
rollback.

## Step 4: Execution Intake And Orca Work

Apply `pre-execution-readiness` before creating or resuming a writer dispatch.
Bind the selected Phase 40 digest, `issue-execution-intake/v1` result, exact Git
base, worktree settlement, capabilities, owner paths, validation ladder, and
duplicate-dispatch evidence.

- `execute_now` allows the separately governed Orca operation to create one
  bounded Task/Dispatch.
- `ask_human` or `blocked` creates no equivalent writer Task.
- a missing, stale, timed-out, or malformed receipt follows the hook-set
  `hold` policy.

One writer produces an exact candidate commit/tree. An independent validator
reviews that candidate. Task exit, worker settlement, Git contribution, and
validation remain independent axes.

## Step 5: Integration And Read-Back

Apply `pre-integration-settlement` before PR publication, review, merge decision,
or worktree retirement. Freeze candidate/target commits and trees, validation,
resource settlement, PR target, and owner authority.

The hook cannot merge. After the separately authorized delivery or merge
decision, apply `post-integration-reconciliation` to verify PR state, target
reachability, Project Field read-back, and resource settlement. A rejected or
unmerged candidate remains unsettled; it is not converted into success by a
receipt.

## Step 6: Failure Scenarios

Run six side-effect-free scenarios against copies of the record or checker:

| Scenario                           | Expected result                                |
| ---------------------------------- | ---------------------------------------------- |
| missing required receipt           | `hold` and terminal rejection                  |
| stale hook-set revision            | `hold` before invocation                       |
| handler timeout                    | declared failure policy, never empty success   |
| malformed output                   | `hold` with owner/recovery ref                 |
| duplicate idempotency key          | suppress duplicate and reject ambiguous record |
| PostHook rollback/prevention claim | `stop` and authority-boundary finding          |

Do not deliberately fail a live provider write, merge, deployment, or runtime
effect to test these cases.

## Step 7: Measures And Settlement

Populate all measures from observed evidence:

- hook trigger coverage and canonical order;
- receipt latency against the declared timeout;
- false hold/continue count;
- duplicate suppression result;
- post-effect drift;
- bounded operator cost.

Settle GitHub intent, Orca execution, Git contribution, PR delivery, and runtime
effect independently. Settle each Task, Dispatch, worker, worktree, branch, PR,
and provider effect by exact identity. A terminal record cannot retain
`not_observed` measures or pending resources.

## Step 8: Phase Acceptance And Disposition

Apply `post-phase-acceptance` only after exact-candidate validation and
integration/resource settlement. The terminal record requires every binding in
canonical order, every failure scenario settled, all measures observed, and a
named decision authority.

The owner chooses exactly one disposition:

- `accepted` — retain the report-only model as evaluated;
- `narrowed` — retain only named boundaries or revise the operating burden;
- `rejected` — do not adopt the model;
- `blocked_external` — preserve one owner, resume condition, and changed
  fingerprint requirement.

No disposition automatically activates Codex, Claude, CI, middleware, or
another provider adapter. Adapter implementation and stronger enforcement need
a separately selected plan and explicit promotion.

## Validation

```sh
python3 artifacts/agent-loop/operation/github-issue-planning/scripts/test_check_shadow_pilot_record.py
python3 artifacts/agent-loop/operation/github-issue-planning/scripts/check_shadow_pilot_record.py \
  artifacts/agent-loop/operation/github-issue-planning/examples/github-shadow-pilot-pre-entry.example.json \
  --strict
```

An accepted pre-entry report with `pilotExecutable: false` is the correct result
until its blocker changes.
