# Active Work Change Impact Governance Structure

## Purpose

This package operationalizes report-only impact review when a new requirement
arrives during active repository work. It produces one digest-bound review and
HITL replan recommendation without controlling workers, Git or runtime state.

## Artifact Layout

```text
artifacts/agent-loop/operation/active-work-change-impact/
  loop.yaml
  active-work-change-impact-governance-structure.md
  schemas/active-work-change-impact.schema.json
  schemas/active-work-change-impact-human-view.schema.json
  scripts/active_work_change_impact.py
  scripts/test_active_work_change_impact.py
  scripts/render_active_work_change_impact_human_view.py
  scripts/test_render_active_work_change_impact_human_view.py
  fixtures/human-view/
    phase2-blocked.input.json
    phase2-blocked.expected.md
  human-view/
    README.md
    source-ledger.md
  skill/active-work-change-impact-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/impact-review-protocol.md
```

## Guaranteed Local References

- `artifacts/loop-architecture/package/active-work-change-impact-contract.md`
- `artifacts/loop-architecture/hooks/active-work-change-impact-review.md`
- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
- `artifacts/loop-architecture/hooks/shared-worktree-preflight.md`
- `artifacts/loop-architecture/hooks/plan-readiness-review.md`
- `artifacts/loop-architecture/core/runtime-work-session-governance.md`

## Discovered Evidence

Each run discovers current Git and Orca state. Repository ids, worktree paths,
Run, Task, Dispatch and terminal ids, current commits, dirty paths, active agent
names and human decisions are run evidence. They do not belong in this reusable
package.

## Role Separation

| Role                | Owns                                   | Must not own                   |
| ------------------- | -------------------------------------- | ------------------------------ |
| change coordinator  | baseline, consultation routing, fan-in | implementation, self-approval  |
| current lane owner  | own impact acknowledgement             | global replan, peer ownership  |
| impact validator    | packet and decision validation         | source repair, gate resolution |
| plan revision owner | accepted plan delta                    | unapproved expansion           |
| human owner         | intent and replan choice               | safety-policy bypass           |

## Governance And Guardrails

Governance defines the evidence packet, impact classification, required owner
acknowledgements and fresh HITL decision. Guardrails keep the initial slice
report-only: it cannot pause a worker, mutate a task or gate, transfer
ownership, edit a plan, change Git state or integrate a contribution. Those
effects remain with their existing capability owners after this package emits
an allowed decision.

## Workflow

### Phase 0 — Freeze Baseline

Capture request, target, dirty state, assignment set and governing-contract
digests once. Derive the assignment-set digest from the canonical sorted active
assignments rather than accepting a caller-supplied claim. Classify tracked and
untracked sessions.

### Phase 1 — Collect Impact

Identify affected assignments and collect one digest-bound acknowledgement from
each current owner. Read-only collection may run in parallel.

### Phase 2 — Fan In And Decide

Build one canonical review packet, compute its digest and run the report-only
checker. Material changes without fresh, scope-appropriate approval remain
closed; successor-only approval cannot authorize an active-slice delta.

### Phase 3 — Replan Outside The Checker

The owning coordinator may create a human gate, checkpoint lanes, preserve
contributions, revise the plan and rebind work only after the decision and all
existing authority contracts permit those effects.

## Control Strength

- Initial strength: report-only.
- Checker exit status: nonzero for decisions that require action or block.
- Promotion: fixture-complete validation, two real report-only runs, no known
  ownership false negative, rollback path and governance approval.
- No waiver converts `block_safety` into ordinary approval.

## Human Operational Projection

The optional bilingual view embeds one canonical packet, imports the existing
evaluator, and derives a fixed-order Markdown projection. Source observations,
decision receipts, history refs, freshness, and status are view metadata; they
do not redefine the canonical packet. Non-fresh, unknown, blocking, held, and
superseded states suppress positive action language.

Only normalized refs, paths, domains, timestamps, enums, digests, commits, and
fixed renderer text may be displayed. Change-request prose, terminal
transcripts, secrets, hidden reasoning, and unchecked strings are excluded. The
Markdown is one-way generated evidence and must never be reverse-parsed as
authority.

## Validation

```sh
python3 -m unittest \
  artifacts/agent-loop/operation/active-work-change-impact/scripts/test_active_work_change_impact.py \
  artifacts/agent-loop/operation/active-work-change-impact/scripts/test_render_active_work_change_impact_human_view.py

python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/active_work_change_impact.py \
  --input <packet.json> --format markdown

python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/render_active_work_change_impact_human_view.py \
  --input <human-view-envelope.json>
```

## Reporting

Report packet digest, primary decision, reason codes, affected assignments,
missing acknowledgements, unresolved owners, human-decision freshness and next
action. Do not report private reasoning or secret values.
