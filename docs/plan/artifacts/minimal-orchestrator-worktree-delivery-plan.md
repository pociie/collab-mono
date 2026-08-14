# Minimal Orchestrator And Worktree Delivery Plan

## Plan Identity

- Plan role: single-phase execution contract
- Owner: loop-architecture and agent-operation owners
- Selected parent: `docs/plan/artifacts/runtime-loop-agent-artifacts-plan.md`
- Baseline: `agent/runtime-loop-agent-artifacts@b4c93b52fbe8669c85ff21dab80916c776d45e2f`
- Writer topology: isolated child, vertical integration to the Task Root
- External delivery owner: Task Root only; ordinary PR target is `integration`

This plan selects the minimum-Orchestrator extension requested for the active
artifact branch. Mutable progress is recorded under `.collab/memory/**`; this
document is not a Run board or effect authority.

## Outcome

1. Trace one sanitized chat instruction and requesting agent/session through a
   work-execution binding to loop, agent, assignment, worktree, branch, and PR.
2. End normal Orchestrator responsibility after binding acknowledgement.
3. Give one top-level worktree loop owner implementation-through-Draft-PR
   responsibility while preserving independent validation and human gates.
4. Route only HITL, review-ready, completed, and stopped outcomes to the
   originating chat through a deterministic, idempotent event policy.
5. Track sanitized `.collab/artifacts/**` in Git while leaving memory, session,
   runtime, cache, and unreviewed archive roots ignored.

## Owned Scope

- `.gitignore` and `.collab/README.md`;
- `artifacts/loop-architecture/package/work-execution-binding-contract/**`;
- runtime artifact bundle tracking and provenance rules;
- issue-worktree loop, coordinator, and worktree delivery-owner profiles;
- architecture and operating documentation;
- one sanitized `.collab/artifacts/**` execution bundle.

No application runtime adapter is activated by this report-only contract. The
deterministic event-router adapter remains a separately promotable runtime
implementation surface after shadow evidence and owner acceptance.

## Acceptance

- valid top-level bindings pass schema, privacy, notification, topology, and
  digest checks;
- delegated-child external PR delivery, progress notification, raw prompt
  content, broken Run/Task/Dispatch chains, and stale digests fail;
- agent composition proves a coordination-only Orchestrator with no commit
  boundary and a separate worktree delivery owner;
- tracked `.collab/artifacts/**` contains no runtime-private roots or prohibited
  content;
- loop architecture, links, formatting, artifact boundary, and central fitness
  checks pass or an exact pre-existing limitation is recorded;
- the settled child contribution is integrated into the Task Root, pushed, and
  reflected in the existing Draft PR without a child PR.

## Stop And Rollback

- Stop on owner/HEAD drift, tracked sensitive content, unresolved worktree
  settlement, delegated-child external delivery, or a repeated unchanged
  validation fingerprint.
- Roll back the contract, profile, loop binding, tracked artifact, and routing
  docs together; do not leave `.collab/artifacts` tracked without its privacy
  and validation contract.
