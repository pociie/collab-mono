# Impact Review Protocol

## Discovery

Use Orca as the source of truth for managed worktrees and agent lifecycle:

```sh
orca worktree ps --json
orca orchestration task-list --run <run-id> --brief --json
orca orchestration dispatch-show --task <task-id> --json
orca orchestration worker-show --dispatch <dispatch-id> --json
```

Pair this with one Git HEAD and porcelain snapshot. Do not infer a writer from
terminal count alone. Canonicalize active assignments by id and sort each
assignment's paths and conflict domains before deriving the assignment-set
digest; reject a baseline that does not match that current digest.

For a request entering through another session in the same worktree, also
capture the selected loop objective and plan revision, mutable-resource claims,
request digest and classification evidence. Run the package's
`worktree_request_coordination.py` before contacting source-writing lanes.
Read-only requests may proceed against the frozen baseline. A second writer is
never admitted merely because it uses another session or appears to target a
different output path. Capture read/write footprints, semantic domains,
mutable resources, generated-output groups, Tool effect class, intent
origin/sequence, and propagation path. An enforced `shared_disjoint_writers`
decision plus atomic native claim may admit direct worktree writing; otherwise
use a private candidate, enforced write broker, isolated child for a closed
reason, or serialization. Keep one integration owner.

Treat `allow_shared_candidate_preparation` as a simulated report-only outcome
until a promoted candidate capability exists. Reject stale sequences and
propagation loops. On read/write conflict, preserve candidates, withdraw the
stale assignment and auto-rebase only if intended delta and acceptance remain
equivalent.

Treat `graphAnalysis` as a derived report-only projection. Confirm its revision,
typed edge causes, connected components and capacity-bounded waves, but never
use a wave number as assignment or execution authority. Rebuild it whenever
the packet/session-set digest, target, candidate capacity or footprint changes.

For code-level graph evaluation, use the separate
`work-coordination-graph-poc/v1` snapshot and the package shadow runner. The
snapshot contains stable ids, typed edges, revisions, digests and bounded
settlement sets only. Fail closed on target/contract drift, dangling endpoints,
forbidden self-loops, cycle or projection overflow. A passing fixture suite proves
only those represented inputs; it neither proves production edge collection nor
authorizes a worker wave.

When external tools supply graph facts, first construct
`work-coordination-tool-observation/v1`. Require current repository, work-session,
plan, propagation and convergence facts selected for the snapshot, with every
observation bound to the same locally recomputed semantic digest. Tool/provider
identity belongs only to the evidence digest. Missing, stale, degraded,
unavailable, contradictory or digest-mismatched evidence stops before graph
analysis. Do not parse raw provider output in the domain kernel, silently switch
to an undeclared tool, or let a successful command override graph rejection.

For promotion evidence, transform admitted observations into
`work-coordination-canonical-source-bundle/v1`. Every required collection must
name its revision-bound sources, coverage and missing ids. Run the canonical
adapter before the graph kernel and stop if it emits no snapshot. Then use the
recovery runbook and promotion-review protocol to bind labeled shadow outcomes,
real drills, distinct independent safety/architecture reviewers and explicit
governance strength to the exact commit/tree. Do not submit the synthetic
accepted fixture as real evidence.

If the worktree is dedicated to one agent loop, classify the request as
supporting, successor-only, material goal change or unknown. Unknown and
material changes remain closed until the request-coordination contract's goal
decision conditions are met. After approval, use the objective-change contract
to propagate the accepted revision; do not broadcast an unbound replacement
prompt.

## Consultation

For a supervised worker, address its stable Dispatch rather than sending raw
terminal input. Ask only for its own path, semantic-domain, dependency,
contract, validation and safe-checkpoint impact.

An untracked active agent remains unresolved until a human or current owner
publishes its intended access and write scope. Do not fabricate Task or Dispatch
provenance for work that did not use Orca orchestration.

## HITL Packet

Show the human:

- before/after scope and owner matrix;
- affected assignments and contributions;
- invalidated validation/readiness evidence;
- dependency and successor changes;
- options and consequences;
- exact post-approval effects;
- packet freshness and expiry conditions.

Use an Orca Task decision gate for supervised DAG approval. Worker `ask/reply`
is for blocking worker questions and does not replace the replan gate.
`approve_as_successor` is limited to a non-material independent successor; a
material active-slice delta needs a scope-appropriate replan decision.

## Settlement

After approval, the coordinator separately applies existing session,
ownership, plan-readiness and shared-worktree protocols. The report-only
checker performs none of those effects.

## Human Operational View

Wrap one unchanged canonical packet in the human-view envelope only after the
machine packet validates. Record source kind, authority class, observation time
and revision, optional current revision, invalidation keys, collector, and
supersession. A decision receipt must match the packet, request, target,
assignment-set, governing-contract, decision and decision-ref bindings and must
list both eligible follow-up effects and retained non-authority.

Freshness requires complete target, assignment, request, contract, and source
coverage. Every covering source needs a current revision, and the observed
target, assignment, request, and contract revisions must also equal the
canonical packet bindings. Observed/current equality alone is insufficient.

Apply the shared semantic safe-reference policy before canonical validation can
echo a rejected candidate. It removes allowed separators and case distinctions
before checking sensitive markers, and the JSON Schema must reject the same
values. Decision receipts may list only effects eligible for their exact
canonical decision; defer/reject list none, owner-transfer remains intent, and
all report-only non-authority effects stay in `effectsNotAuthorized`.

Render the fixed sections in this order: Current state, Why it matters,
Decisions needed, Next actions, Ownership, Evidence, Sources, History. Source
drift changes only freshness, banner, and derived status; it never mutates the
canonical packet. Any stale or unknown state displays
`재검증 전 실행 금지 / Do not act before revalidation` and suppresses positive
action language.

The schema deliberately has no raw-content field. Reject unsafe refs or paths
instead of escaping and echoing them. Do not render request prose, terminal
transcripts, secrets, hidden reasoning, or arbitrary strings. Never
reverse-parse Markdown into authority, and never treat `docs/plan/**` as current
operations.
