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
