# Composition Improvement Review Hook

## Purpose

Use this post-completion hook after output validation and resource settlement to
turn observed loop/agent/skill behavior into bounded reuse feedback without
automatically changing reusable source.

## Inputs

- exact objective, plan/phase revision, and bundle digest;
- selected reusable loop and agent refs/digests;
- dynamic loop and agent blueprint refs/digests;
- materialized outputs, validation, stop/retry/recovery, and settlement refs;
- current reusable loop, agent, skill, and authority catalogs;
- prior accepted evidence sets when a promotion candidate is considered.

## Review

1. Confirm the bundle is validated and its resources are settled. Otherwise
   return `not_due` or `blocked`.
2. Compare observed outputs and failures with the selected reusable components.
3. Classify each stable unit as a loop, agent responsibility, or bounded skill;
   do not promote an entire transcript or task history.
4. Select one disposition per candidate:
   `reuse_existing`, `improve_existing`, `promotion_candidate`,
   `retain_task_specific`, or `no_candidate`.
5. For `improve_existing`, name the exact reusable target and repeated evidence.
6. For `promotion_candidate`, apply the evidence threshold, replay, independent
   validation, owner, versioning, migration, rollback, privacy, and retention
   rules from Agent And Loop Extraction Governance.
7. Store the sanitized review in the bundle and route an accepted source change
   through the owning package's normal review flow.

## Output Contract

`composition-improvement-review/v1` records:

- bundle/objective/plan refs and digests;
- observed reuse, drift, failure, recovery, and coordination cost evidence;
- separate loop, agent, and skill candidate dispositions;
- existing target refs for reuse or improvement;
- evidence-set refs for promotion candidates;
- automatic promotion fixed to `false`;
- independent validator and acceptance owner refs;
- unresolved conflicts, expiry, and next review trigger;
- `authorityEffect: none`.

## Guardrails

- One successful run is not a reusable promotion.
- Repeated agent agreement is not independent evidence.
- A new name is not a new responsibility.
- A dynamic agent does not promote itself and a reusable profile never spawns
  itself.
- Do not copy raw prompts, transcripts, private reasoning, credentials, live
  handles, absolute paths, or one task's mutable state into source.
- Do not keep equivalent promotion Tasks open after an unchanged rejected
  fingerprint or blocker.
- The review cannot accept, commit, integrate, publish, dispatch, or retire a
  worktree.

## Related Governance

- [Agent And Loop Extraction Governance](../core/agent-loop-extraction-governance.md)
- [Runtime Artifact Governance](../core/runtime-artifact-governance.md)
- [Runtime Artifact Bundle Contract](../package/runtime-artifact-bundle-contract/README.md)
- [Skill Improvement Hook](./skill-improvement.md)
- [Operational Observability Review](./operational-observability-review.md)
