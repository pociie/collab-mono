# Active Work Change Impact Governance Structure

## Purpose

This package operationalizes report-only impact review when a new requirement
arrives during active repository work. It produces one digest-bound review and
HITL replan recommendation without controlling workers, Git or runtime state.

## Artifact Layout

```text
artifacts/agent-loop/work/active-work-change-impact/
  loop.yaml
  active-work-change-impact-governance-structure.md
  schemas/active-work-change-impact.schema.json
  schemas/active-work-change-impact-human-view.schema.json
  schemas/worktree-request-coordination.schema.json
  schemas/work-coordination-graph-poc.schema.json
  schemas/work-coordination-tool-observation.schema.json
  scripts/active_work_change_impact.py
  scripts/test_active_work_change_impact.py
  scripts/worktree_request_coordination.py
  scripts/test_worktree_request_coordination.py
  scripts/work_coordination_graph.py
  scripts/work_coordination_graph_cli.py
  scripts/work_coordination_tool_boundary.py
  scripts/work_coordination_tool_boundary_cli.py
  scripts/work_coordination_shadow_replay.py
  scripts/test_work_coordination_graph.py
  scripts/test_work_coordination_tool_boundary.py
  scripts/render_active_work_change_impact_human_view.py
  scripts/test_render_active_work_change_impact_human_view.py
  fixtures/human-view/
    phase2-blocked.input.json
    phase2-blocked.expected.md
  fixtures/work-coordination-graph/
    shadow-suite.json
    valid-ready.json
    conflict-chain.json
    invalid-cycle.json
    stale-nonconverged.json
    valid-tool-observation.json
  human-view/
    README.md
    source-ledger.md
  skill/active-work-change-impact-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/impact-review-protocol.md
```

## Guaranteed Local References

- `artifacts/agent-loop/work/active-work-change-impact/change-impact-contract.md`
- `artifacts/agent-loop/work/active-work-change-impact/active-work-change-impact-governance-structure.md`
- `artifacts/agent-loop/work/shared-worktree-coordination/contract.md`
- `artifacts/gates/hooks/shared-worktree-preflight/hook.json`
- `artifacts/agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md`
- `artifacts/agent-loop/work/session-handoff-resume/runtime-work-session-governance.md`
- `artifacts/agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md`
- `artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-tool-boundary-contract.md`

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

### Request Ingress — Coordinate Before Impact Fan-out

When a new user session supplies the request, first build the closed worktree
request-coordination packet. Bind the request to the current session set,
target HEAD, governing contract, selected plan and dedicated-loop objective.
Classify path, semantic-domain, mutable-resource and objective conflicts. The
result determines whether the request can remain read-only, becomes a
successor, prepares a private candidate, needs an isolated child, is withdrawn,
or must enter impact review and HITL replan. Candidate admission also verifies
intent sequence/propagation path, read/write conflicts, candidate boundary,
running-state origin and fan-in capacity.

The evaluator also derives a report-only typed conflict graph from the sealed
packet. Connected components expose the complete coordination/replan group;
deterministic coloring and candidate-capacity chunking propose conflict-free
preparation waves. These projections do not replace plan readiness, ownership,
candidate or execution admission.

### Graph POC And Shadow Evaluation

The optional graph POC consumes a separate closed, sanitized snapshot and fully
recomputes precedence, conflict, propagation and convergence projections. It
rejects stale target/contract bindings, dangling endpoints, forbidden self-loops,
cycles and bounded pairwise overflow before returning candidate waves. A shadow
runner compares committed safety expectations with exact analyzer output and emits
only a report-only receipt.

POC and replay success are represented-case evidence, not runtime adoption,
production edge completeness or independent acceptance. Direct shared-checkout
writes remain denied; no POC result may dispatch, assign, integrate or declare plan
completion.

### External-Tool Observation Boundary

The graph domain kernel contains no CLI, filesystem, process, network, clock,
environment or provider SDK dependency. File transport lives in a sibling inbound
adapter. Git, Orca, Codex, GitHub and project-record adapters may contribute only
closed observations bound to the same normalized semantic snapshot digest.

The tool boundary requires current evidence for every declared fact kind before
invoking the kernel. Missing, stale, degraded, unavailable, contradictory or
digest-mismatched evidence returns `tool_evidence_unavailable`; it may not invent
nodes/edges, use an arbitrary-shell fallback or override graph rejection. Provider
metadata has a separate evidence digest and cannot alter semantic graph results.

This pre-step is report-only. It does not send the prompt or implement the
returned disposition.

### Promotion Evidence And Review

Before proposing stronger control, collect normalized node, precedence,
conflict, propagation and convergence facts into the canonical source bundle.
First validate a collector-manifest set with exactly one responsibility owner
per required collection, complete-or-unknown semantics, exact revision binding,
closed coverage and explicit failure/deduplication/retry/ordering policies.
The pure adapter materializes a graph snapshot only when every required
collection is complete against its revision-bound contract and every overflow
dimension remains within bounds. Partial, unknown, stale, unavailable or
uncovered collections and overflow emit a closed report with no snapshot.

Run the promotion review only against one exact committed candidate/tree. Known
shadow conflict false negatives, false completion, failed recovery scenarios,
reviewer self/duplication, lens gaps, candidate mismatch and insufficient
governance strength remain non-compensable. The included accepted fixture is
synthetic checker evidence; it is not an independent review, recovery drill or
governance acceptance for this working tree. Runtime activation always requires
a separate selected plan and effect owner.

The deterministic recovery runner injects the seven catalog scenarios into the
pure package components. A passing receipt proves represented containment only
and retains `productionIncidentRecoveryProven: false`; production drill evidence
remains a separate gate.

The v1 promotion review is historical/replay evidence after shadow and recovery
checks. Its boolean reviewer relationship and scalar control strength cannot
satisfy promotion. New candidates also use the provider-neutral Assurance And
Control Transition Contract to validate reviewer eligibility,
candidate/policy/evidence bindings, current governance authority, the permitted
control envelope and desired/installed/observed state. That checker is likewise
report-only and cannot appoint, accept or activate.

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
- Promotion: complete-or-unknown canonical collection, bounded overflow,
  sanitized real-history shadow evidence with no hard false negative, passed
  recovery drills, separately accepted exact-candidate safety and architecture
  reviews, explicit governance control-strength acceptance, runtime capability
  evidence, rollback path and a separate activation plan.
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
  artifacts/agent-loop/work/active-work-change-impact/scripts/test_active_work_change_impact.py \
  artifacts/agent-loop/work/active-work-change-impact/scripts/test_worktree_request_coordination.py \
  artifacts/agent-loop/work/active-work-change-impact/scripts/test_render_active_work_change_impact_human_view.py

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/active_work_change_impact.py \
  --input <packet.json> --format markdown

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/worktree_request_coordination.py \
  --input <coordination-packet.json> --format markdown

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_graph_cli.py \
  --input <graph-snapshot.json> --format markdown

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_tool_boundary_cli.py \
  --input <tool-observation-envelope.json>

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_shadow_replay.py \
  --input artifacts/agent-loop/work/active-work-change-impact/fixtures/work-coordination-graph/shadow-suite.json \
  --format markdown

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_snapshot_adapter_cli.py \
  --input <canonical-source-bundle.json>

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_collector_manifest_cli.py \
  --input <collector-manifest-set.json>

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_recovery_drill_cli.py \
  --source-bundle <canonical-source-bundle.json> \
  --tool-envelope <tool-observation-envelope.json>

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/work_coordination_promotion_review_cli.py \
  --input <exact-candidate-promotion-review.json>

python3 artifacts/agent-loop/work/active-work-change-impact/scripts/render_active_work_change_impact_human_view.py \
  --input <human-view-envelope.json>
```

## Reporting

Report packet digest, primary decision, reason codes, affected assignments,
missing acknowledgements, unresolved owners, human-decision freshness and next
action. For same-worktree ingress also report graph revision, typed conflict
edges, connected components and advisory candidate waves. Do not report private
reasoning or secret values.
