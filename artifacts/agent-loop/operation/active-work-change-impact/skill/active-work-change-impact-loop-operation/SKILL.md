---
name: active-work-change-impact-loop-operation
description: Use when a new requirement may affect active repository work; collect owner impacts and prepare a digest-bound HITL replan decision without mutating workers or Git.
---

# Active Work Change Impact Loop Operation

Use this skill when a new or revised requirement arrives while source writers,
integration work, accepted contributions or untracked agent sessions remain
active.

## Required Inputs

- normalized request and digest;
- repository target and immutable Git baseline;
- Orca worktree, Task, Dispatch, worker and terminal inventory;
- exact write paths and semantic conflict domains;
- affected owner acknowledgements;
- proposed plan delta and current human-decision evidence.

## Procedure

1. Read the common contract and hook.
2. Capture one baseline; derive its assignment-set digest from assignments
   sorted by id with sorted path and conflict-domain claims. Do not repeatedly
   rediscover a changing checkout.
3. Classify tracked/untracked and read-only/writer sessions.
4. Collect one bounded report from every affected current owner.
5. Materialize one canonical review object and compute its digest.
6. Run the report-only checker.
7. If HITL is required, present one consolidated decision packet. Do not
   resolve it without explicit human input, and do not treat successor-only
   approval as authority for a material active-slice delta.
8. Route an approved result to plan readiness and shared-worktree preflight.
9. When a human operational view is requested, construct the closed human-view
   envelope around the unchanged canonical packet and run the package renderer.
   Treat its Markdown as one-way generated evidence only.

## Guardrails

- Do not treat terminal count, filesystem access or worker completion as
  ownership.
- Do not use ad hoc terminal input for supervised worker coordination.
- Do not bind or consume another coordinator's Run.
- Do not let a current owner approve the global replan.
- Do not transfer ownership or mutate dependencies from checker output.
- Do not let `approve_as_successor` authorize material active-slice changes.
- Do not let ordinary approval override a safety blocker.
- Preserve existing user changes and immutable contributions.
- Do not place raw request prose, terminal transcripts, secrets, hidden
  reasoning, or unchecked refs in the human-view envelope.
- Any stale or unknown view must say
  `재검증 전 실행 금지 / Do not act before revalidation` and must suppress
  positive action language.
- Do not treat `docs/plan/**` or rendered Markdown as current runtime authority.

## Output

Return the packet digest, decision, reasons, affected assignments, missing
acknowledgements, unresolved owners, approval freshness and next action.

If requested, also return the deterministic bilingual projection on stdout for
the run owner to place under
`.collab.artifact/active-work-change-impact/<digest>/human-view.md`. Do not
commit that generated output.

Read [Impact Review Protocol](references/impact-review-protocol.md) for packet
construction and Orca coordination guidance.
