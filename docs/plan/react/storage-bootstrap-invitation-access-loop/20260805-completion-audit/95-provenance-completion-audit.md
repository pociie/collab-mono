# Criterion 20 Provenance Completion Audit

Date: 2026-08-06

Decision: **CONTRADICTED**

Criterion 20 is not presently satisfied. The shared packet now contains the
four specifically requested planning dimensions, and the run has a substantial
valid worker-report chain. However, the selected run still has incomplete role
packets, an incomplete execution matrix, three coordinator-settled Dispatches
without valid worker completion reports, one report that incorrectly claims a
successful `worker_done`, one completed read-only role with no materialized
packet, and two active Dispatches at the audit snapshot. These are current
provenance contradictions, not merely historical residuals.

This audit does not relabel any historical Task or Dispatch. A failed Task
remains failed, a coordinator-settled Task remains distinguishable from a
valid worker report, and an active Dispatch remains active.

## Execution Provenance

```text
execution_mode: orca_orchestration_coordinator_recovery
executor: Codex independent provenance completion auditor; lifecycle settled by root coordinator
task_or_agent_ref: task_0cd5210f31ef / ctx_5519a02f92b0
started_at: 2026-08-05T16:02:46Z
completed_at: 2026-08-05T16:24:28.616Z
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/95-provenance-completion-audit.md
provenance_check: Orca runtime 45db2b8c-028b-438e-ab6c-1a00a238b4e5 was ready; task-list and every selected Dispatch were read; the worker attempted worker_done once, Orca rejected it with dispatch_capability_invalid, and the coordinator settled the technical report without claiming a valid worker report
evidence_inspected: active plan in full; 00-shared-evidence.md; every materialized Markdown report in the completion-audit directory through report 99; current file inventory; all 19 Task rows, their results, and all 19 Dispatch rows in run_f01776ca46f6
accepted_findings: the shared packet contains dependency readiness, execution mode, module/consumer/file ownership, stop conditions, validation references, and context budget; reports 10, 20, 30, and 89 contain all exact required provenance fields; ten completed Tasks have valid successful worker reports; one superseded Task has a valid failed worker report
rejected_or_non_applicable_findings: criterion 20 is contradicted; no selected provenance requirement is non-applicable
unresolved_or_stop_findings: complete report 94 and this report through valid worker lifecycle; repair every packet-field gap; materialize a truthful packet for task_002e603cf3f5 or run a fresh replacement; correct report 86's false worker_done sentence; expand the execution matrix to every selected Task and manual settlement; then finalize reports 80, 90, and 99
validation_refs: orca status --json; orca orchestration task-list --run run_f01776ca46f6 --json; orca orchestration dispatch-show --task <each selected task> --json; exact-field scan over completion-audit Markdown; targeted Prettier check for report 95; git diff --check for report 95
residual_risk: coordinator appendices can truthfully repair missing fields but cannot manufacture worker authorship or a rejected worker_done; the active browser result may add findings after this snapshot, and criterion 20 must remain open until the final ledger and artifacts agree
```

The audit evidence freeze was `2026-08-05T16:17:15Z`. The worker then attempted
one `worker_done`, which Orca rejected because the Dispatch capability was
missing. The `completed_at` above records the later coordinator settlement;
neither file existence nor that settlement is described as a valid worker
report.

## Contract Applied

The active plan requires two separate kinds of evidence.

First, `00-shared-evidence.md` must record the Run and selected slice,
dependency readiness and execution mode, source and contract snapshots, scope
and non-scope, owning modules and direct consumers, the file/worktree map,
forbidden assumptions and stop conditions, expected outputs and validation
references, and a bounded context budget.

Second, every selected role packet must contain these exact fields:

```text
execution_mode
executor
task_or_agent_ref
started_at
completed_at
files_written
provenance_check
evidence_inspected
accepted_findings
rejected_or_non_applicable_findings
unresolved_or_stop_findings
validation_refs
residual_risk
```

Equivalent prose and nearby headings are useful evidence, but they do not
satisfy the plan's exact packet schema. Task state, terminal output, chat
summary, and `worker_done` support provenance but do not replace a packet.
The final fan-in must also include every selected role and distinguish
`completed`, `coordinator_executed`, `declared_not_executed`, `blocked`, and
`deferred` without turning a manual settlement into a worker report.

## Shared Evidence Audit

| Required shared-packet content                          | Result                            | Evidence and exact gap                                                                                                                                                                                                  |
| ------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Run, phase/slice, and dependency readiness              | **PRESENT**                       | `00` names `run_f01776ca46f6`, the plan-wide audit/correction/revalidation slice, ordering gates, and the final-fan-in dependency.                                                                                      |
| Execution mode                                          | **PRESENT**                       | `00` records supervised Orca orchestration, the shared worktree, the worker cap, and coordinator-owned shared artifacts.                                                                                                |
| Source/contract snapshots, scope, and non-scope         | **PRESENT**                       | `00` records current authority, provider, UI, isolated-runtime, live-system, and mutation boundaries.                                                                                                                   |
| Owning modules, direct consumers, and file/worktree map | **PRESENT FOR THE INITIAL WAVES** | `00` maps Team, Workspace, Admin, Board, Web, browser fixture, and coordinator fan-in. It does not enumerate later reports 86, 88, 89, 92, 93, 94, and 95 or the read-only pre-audit Task added after the initial lock. |
| Forbidden assumptions and stop conditions               | **PRESENT**                       | Failed historical Tasks, occupied ports, missing proof, external systems, secret values, overlap, and scope expansion all fail closed.                                                                                  |
| Expected worker outputs and validation refs             | **STALE**                         | `00` stops at reports 78, 79, 82, and 84 plus the original final files. It omits the later replacement/correction/revalidation chain and the two current final-audit roles.                                             |
| Context budget                                          | **PRESENT**                       | The shared packet names the smallest plan/source/test/report set and bounds role-specific discovery to the assigned module while prohibiting ownership expansion.                                                       |

The four dimensions called out by this audit Task—dependency readiness,
module/consumer/file mapping, execution mode, and context budget—are therefore
materialized. The smallest shared-packet correction is an append-only late-wave
addendum naming the later Task/Dispatch/report scopes and their dependency
order. The original lock should remain visible rather than being rewritten as
if all later waves were known before dispatch.

## Authoritative Orca Lifecycle

The following is the actual Run state at `2026-08-05T16:17:15Z`.

| Role or output                            | Task / Dispatch                          | Authoritative lifecycle                                                                                     | Required treatment                                                                                                                                 |
| ----------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend audit / report 10                 | `task_74115aa6da63` / `ctx_dfefe69c176f` | Task `failed`; Dispatch still `dispatched`; worker completion capability rejected                           | Retain report as technical evidence only; its coordinator appendix already says this.                                                              |
| Web audit / report 20                     | `task_4776271340aa` / `ctx_8d8505d7c2cc` | Task `failed`; Dispatch still `dispatched`; worker completion capability rejected                           | Same failed-retained treatment.                                                                                                                    |
| Governance audit / report 30              | `task_7bef6e8bdffd` / `ctx_f131914db644` | Task `failed`; Dispatch still `dispatched`; worker completion capability rejected                           | Same failed-retained treatment.                                                                                                                    |
| Restart correction / report 40            | `task_90de092a7f91` / `ctx_5b1815b2ceb6` | Task and Dispatch completed by valid successful worker report `msg_f24b2fb0c6af`                            | Add missing exact packet fields from the ledger and report evidence.                                                                               |
| Web source correction / report 50         | `task_347f3d2507dc` / `ctx_9b9d5d8f2429` | Completed by valid worker report `msg_974c27c67ac5`                                                         | Add missing exact packet fields.                                                                                                                   |
| Documentation correction / report 60      | `task_415ae45c9625` / `ctx_b0cf1cd9fede` | Completed by valid worker report `msg_a3ec2d142674`                                                         | Supersede the report-time `dispatched` snapshot with a truthful later lifecycle appendix and add missing fields.                                   |
| Setup correction / report 70              | `task_066ef18afa70` / `ctx_912af66f1e45` | Completed by valid worker report `msg_8e7d29ff21f4`                                                         | Add the entire exact provenance block.                                                                                                             |
| Fixture, manifest, and report 77          | `task_b49b9c666d41` / `ctx_8fccd70f9808` | Completed by valid worker report `msg_88a4632b36ea`                                                         | Add the entire exact provenance block.                                                                                                             |
| Backend revalidation / report 78          | `task_5ad85857fe9e` / `ctx_97d273fdf89e` | Completed by valid worker report `msg_ba835378301b`                                                         | Add missing exact packet fields.                                                                                                                   |
| Original browser revalidation attempt     | `task_c82c9e1427fd` / `ctx_78aee386345c` | Task and Dispatch `failed` through valid failed worker report `msg_19b1f97c56f2`; no report written         | Add an execution-matrix row explaining the occupied/superseded runtime contract and replacement; do not invent a packet.                           |
| Web/governance revalidation / report 82   | `task_9a9182e2ecb5` / `ctx_7131f8d878ef` | Completed by valid worker report `msg_da9706d5d9fd`                                                         | Replace stale `completed_at: pending` in an appendix and add missing fields.                                                                       |
| Invitation focus revalidation / report 84 | `task_d2840ac0e66c` / `ctx_26421bc2471b` | Completed by valid worker report `msg_d2b01211f74d`                                                         | Add missing exact fields.                                                                                                                          |
| Isolated matrix / report 79               | `task_3501b67c34c6` / `ctx_7c77a60ef8fb` | Task and Dispatch coordinator-settled `completed`; result explicitly says worker completion was unavailable | Add exact fields and state `coordinator_recovery`, not valid worker completion.                                                                    |
| Read-only final pre-audit                 | `task_002e603cf3f5` / `ctx_21049384e7e7` | Completed by valid worker report `msg_9b93d8a532e4`; `filesModified` empty and no report path               | The detailed worker report is useful but cannot replace a packet. Materialize a truthful bounded packet or run a fresh packet-writing replacement. |
| Browser contract correction / report 86   | `task_4edebe8dc8dc` / `ctx_8493a7316ede` | Task and Dispatch coordinator-settled `completed`; result says worker completion capability was unavailable | Correct report 86's contrary “later successful worker_done” sentence and add a `coordinator_recovery` provenance block.                            |
| Corrected matrix / report 88              | `task_d4a9cf3ea41c` / `ctx_1759af697e41` | Task and Dispatch coordinator-settled `completed`; result says worker completion capability was unavailable | Add exact fields and preserve the manual settlement.                                                                                               |
| Final matrix / report 92                  | `task_511d391e247f` / `ctx_df57d718d240` | Completed by valid worker report `msg_79f748c22a9d`                                                         | Add missing exact packet fields; retain its `REJECT`.                                                                                              |
| Fresh post-target matrix / report 94      | `task_f36265e8633f` / `ctx_404272b2fa4f` | `dispatched`; report 94 absent at the snapshot                                                              | Wait for the exact packet and one lifecycle settlement; do not infer it from terminal activity.                                                    |
| Criterion-20 audit / report 95            | `task_0cd5210f31ef` / `ctx_5519a02f92b0` | `dispatched` while this report was written                                                                  | This file supplies the packet; only its later valid `worker_done` settles the role.                                                                |

Totals at the snapshot are: three initial failed Tasks with rejected lifecycle
capability, ten completed Tasks with valid successful worker reports, one
failed Task with a valid failed worker report, three coordinator-settled
completed Tasks without worker reports, and two live dispatched Tasks.

## Exact Field Audit By Materialized Role Packet

Reports 10, 20, and 30 contain all thirteen exact fields through their
coordinator lifecycle amendments. Their fields correctly preserve the three
failed Task outcomes. Report 89 also contains all thirteen fields and correctly
identifies `local_coordinator_only`; it does not pretend to be a worker.

Every other materialized role or correction packet has the following exact
schema gaps. A heading such as “Validation” or prose saying evidence was read
is not counted as the corresponding underscored field.

| Packet                                      | Exact missing fields                                                                                                                                                                                                       | Additional truth issue                                                                                                                                       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `40-backend-restart-correction.md`          | `started_at`, `completed_at`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`                      | Valid worker report exists, so an append-only coordinator amendment can fill these without inference.                                                        |
| `50-web-source-correction.md`               | `executor`, `started_at`, `files_written`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`         | Valid worker report exists.                                                                                                                                  |
| `60-documentation-provenance-correction.md` | all thirteen exact fields for this packet                                                                                                                                                                                  | Its discussion of another Task's `completed_at` is not its own field; its own later valid worker settlement must be appended.                                |
| `70-setup-visual-contract-correction.md`    | all thirteen exact fields                                                                                                                                                                                                  | Valid worker report exists.                                                                                                                                  |
| `77-browser-fixture-notes.md`               | all thirteen exact fields                                                                                                                                                                                                  | This is the fixture worker's selected report path, not merely operating notes; the valid worker report does not replace its packet schema.                   |
| `78-backend-revalidation.md`                | `started_at`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`                                      | Valid worker report exists.                                                                                                                                  |
| `79-browser-matrix-revalidation.md`         | `task_or_agent_ref`, `started_at`, `completed_at`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk` | Uses `task_ref` instead of the exact field and was coordinator-settled without valid `worker_done`.                                                          |
| `82-web-governance-revalidation.md`         | `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`                                                                        | Its exact `completed_at` value is stale (`pending`); a valid worker report later completed it.                                                               |
| `84-invitation-focus-revalidation.md`       | `task_or_agent_ref`, `started_at`, `completed_at`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk` | Valid worker report exists.                                                                                                                                  |
| `86-browser-contract-correction.md`         | `task_or_agent_ref`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`                               | The sentence claiming a later successful `worker_done` is false; the Task result records coordinator settlement after completion capability was unavailable. |
| `88-browser-matrix-final-revalidation.md`   | `task_or_agent_ref`, `started_at`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`                 | Uses `dispatch_created_at`, not `started_at`, and was coordinator-settled without a worker report.                                                           |
| `92-browser-matrix-acceptance.md`           | `task_or_agent_ref`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`                               | Valid worker report exists and preserves the report's `REJECT`.                                                                                              |
| `93-mobile-target-correction.md`            | `started_at`, `completed_at`, `files_written`, `provenance_check`, `evidence_inspected`, `accepted_findings`, `rejected_or_non_applicable_findings`, `unresolved_or_stop_findings`, `validation_refs`, `residual_risk`     | Truthfully coordinator-authored; it still needs a complete coordinator provenance block.                                                                     |

Report 94 was not materialized at the snapshot. Its Task spec already requires
all thirteen fields, so its later file must be checked rather than presumed
compliant. This report 95 contains all thirteen fields above.

## Required Artifacts And Fan-In Accuracy

The named top-level artifacts exist: `00-shared-evidence.md`,
`80-fan-in-report.md`, `90-implementation-log.md`, and
`99-validation-report.md`. Existence is not completion:

- `80` is explicitly `PENDING_POST_CORRECTION_REVALIDATION`. Its execution
  matrix omits `task_c82c9e1427fd`, `task_3501b67c34c6`,
  `task_002e603cf3f5`, `task_4edebe8dc8dc`, `task_d4a9cf3ea41c`, and the two
  current final-audit Tasks. It therefore does not match the actual selected
  role set.
- `80` says every later completed correction/revalidation has a valid
  Task/Dispatch settlement, but it does not distinguish valid worker reports
  from coordinator recovery for reports 79, 86, and 88. That distinction is
  required for verifiable execution provenance.
- `90` remains `OPERATING` and is an implementation summary, not a replacement
  for the missing role fields or omitted lifecycle rows.
- `99` is explicitly `INCOMPLETE`. Its criterion-20 row says valid Task
  provenance exists, but the packet gaps, missing pre-audit packet, manual
  settlements, omitted rows, and current active Dispatches make that statement
  overbroad.
- The three initial failed audit packets are handled truthfully by their
  appendices. The old failed outcomes must remain in the final matrix and may
  be used only as retained technical evidence.

## Smallest Truthful Closure Set

The coordinator can close most gaps without rerunning product validation and
without changing any worker decision:

1. Append a late-wave addendum to `00` naming the later report/task/file scopes,
   dependencies, and validation refs. Preserve the original pre-dispatch lock.
2. Append exact-field lifecycle blocks to reports 40, 50, 60, 70, 77, 78, 82,
   84, 92, and 93 using the already-authoritative Task, Dispatch, worker-report,
   and report evidence. Do not rewrite their technical decisions.
3. Append exact-field `coordinator_recovery` blocks to reports 79, 86, and 88.
   In report 86 explicitly supersede the false successful-`worker_done`
   sentence. Do not manufacture a message ID or worker completion.
4. Add `task_c82c9e1427fd` to the execution matrix as a valid failed attempt
   with no report, followed by its isolated-port replacement. This is the
   plan-approved fan-in explanation for a role that stopped before producing a
   packet.
5. Materialize a role packet for the completed pre-audit
   `task_002e603cf3f5`. A coordinator transcription of its valid worker report
   must identify the coordinator as packet materializer and must not claim the
   worker wrote a file. If that distinction is not accepted as a materialized
   role packet, the smallest unambiguous repair is one fresh read-only
   packet-writing replacement Dispatch.
6. Wait for reports 94 and 95 to settle, then rewrite the `80` execution matrix
   from the authoritative 19-Task ledger. Record valid worker reports,
   valid-failed worker reports, failed capability attempts, coordinator
   recovery, and active/final outcomes in separate lifecycle language.
7. Finalize `90` and `99` only after those packet repairs. Criterion 20 may move
   to `PROVEN` only if every selected role is represented, every exact field is
   present, report 94 and report 95 have valid lifecycle settlement, and no
   manual recovery is described as worker completion.

Step 5 is the only item that may require a fresh worker. Coordinator prose
alone cannot safely convert an output-less worker role into a worker-authored
packet. All other provenance defects are truthfully repairable through
coordinator-owned appendices and final fan-in.

## Final Classification

Criterion 20 is **CONTRADICTED** at the evidence-freeze time. The required
artifact filenames mostly exist, but their content and the actual Orca ledger
do not yet agree. In particular, report 86 makes a false lifecycle assertion,
the fan-in omits selected roles and manual settlements, multiple selected
packets lack the exact schema, one successful role has no packet, and two final
roles remain dispatched.

Fresh valid completion of reports 94 and 95 is necessary but not sufficient.
The coordinator must apply the bounded supplements above and preserve every
failed or manually recovered lifecycle exactly before criterion 20 can be
reclassified as proven.
