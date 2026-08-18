# Composition Improvement Review Hook

## Purpose

Use this post-completion hook after output validation and resource settlement to
turn observed engineering-component behavior into bounded reuse feedback
without automatically changing reusable source. The hook classifies evidence;
it does not grant follow-up execution, acceptance, promotion, or authority.

## Inputs

- exact objective, plan/phase revision, and bundle digest;
- selected reusable workflow, loop, agent, architecture, skill, hook, contract,
  checker, knowledge, and blueprint refs/digests;
- dynamic loop and agent blueprint refs/digests;
- materialized outputs, validation, stop/retry/recovery, and settlement refs;
- current reusable-component and authority catalogs;
- exact component-reuse rubric definition, profile, assessment refs, digests,
  criterion kinds, anchors, and validity window;
- component inventory, coverage matrix, alternatives, counterevidence, and
  unresolved-conflict refs;
- prior accepted evidence sets when a report-only promotion candidate is
  considered.

## Review

1. Confirm the bundle is validated and its resources are settled. Otherwise
   return `not_due` or `blocked`.
2. Verify the exact rubric/profile digest and keep mandatory, qualifying,
   comparative, and observational criteria separate. Return `require_context`
   for missing or conflicting material facts.
3. Compare observed outputs, failures, recovery, and coordination cost with the
   complete current component inventory. Evaluate reuse and composition before
   proposing a new component.
4. Classify each stable unit as a workflow, loop, agent profile, agent
   architecture, bounded skill, hook, contract/checker, knowledge/reference, or
   dynamic blueprint. Do not promote an entire transcript or task history.
5. Select one disposition per candidate: `reuse_as_is`, `compose_existing`,
   `improve_existing`, `report_only_candidate`, `retain_task_specific`,
   `retire_or_supersede_candidate`, `no_candidate`, or `require_context`.
6. For reuse, composition, or improvement, name the exact existing targets,
   responsibility fit, interface/lifecycle compatibility, authority boundary,
   failure/recovery behavior, and migration/rollback implications.
7. For `report_only_candidate`, apply representative-context evidence,
   counterevidence, deterministic and independent validation parity, owner,
   versioning, migration, rollback, privacy, retention, and retirement rules
   from Agent And Loop Extraction Governance. A single success or correlated
   repetition is insufficient.
8. Store only the sanitized assessment in the bundle. Route any accepted source
   change or promotion through a separately selected owning review flow.

## Output Contract

`composition-improvement-review/v2` records:

- bundle/objective/plan refs and digests;
- exact rubric/profile/assessment refs, digests, validity, and inference
  limitations;
- observed facts, inference, counterevidence, unresolved conflicts, reuse,
  drift, failure, recovery, and coordination-cost evidence;
- component responsibility class, inventory coverage, and alternatives;
- separate dispositions for workflow, loop, agent profile, agent architecture,
  skill, hook, contract/checker, knowledge/reference, and dynamic blueprint;
- existing target refs for reuse, composition, improvement, retirement, or
  supersession;
- generalizability, representative-context, failure/recovery, validation,
  version, owner, migration/rollback, and retirement refs for report-only
  candidates;
- mandatory criterion failures and unavailable/conflicting facts without
  aggregate-score masking;
- automatic promotion fixed to `false`;
- independent validator and acceptance owner refs;
- unresolved conflicts, expiry, and next review trigger;
- `authorityEffect: none`.

## Guardrails

- One successful run is not a reusable promotion.
- Repeated agent agreement is not independent evidence.
- A favorable total or comparative criterion cannot compensate for a failed or
  unavailable mandatory criterion.
- A new name is not a new responsibility.
- A dynamic agent does not promote itself and a reusable profile never spawns
  itself.
- Do not copy raw prompts, transcripts, private reasoning, credentials, live
  handles, absolute paths, or one task's mutable state into source.
- Do not keep equivalent promotion Tasks open after an unchanged rejected
  fingerprint or blocker.
- The review cannot accept, commit, integrate, publish, dispatch, or retire a
  worktree.
- AI may classify cited evidence and propose a disposition, but deterministic
  checks own shape, digest, vocabulary, freshness, and hard-gate validation;
  named humans or policy owners retain material decisions.

## Related Governance

- [Engineering Decision Rubric Contract](../package/engineering-decision-rubric-contract/README.md)
- [Agent And Loop Extraction Governance](../core/agent-loop-extraction-governance.md)
- [Engineering Decision Rubrics And Reuse Evaluation](../../knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md)
- [Engineering Decision Rubric Governance Plan](../../../docs/plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md)
- [Runtime Artifact Governance](../core/runtime-artifact-governance.md)
- [Runtime Artifact Bundle Contract](../package/runtime-artifact-bundle-contract/README.md)
- [Skill Improvement Hook](./skill-improvement.md)
- [Operational Observability Review](./operational-observability-review.md)
