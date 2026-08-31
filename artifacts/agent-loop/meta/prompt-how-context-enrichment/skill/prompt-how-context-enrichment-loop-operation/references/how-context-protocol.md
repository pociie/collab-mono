# How-Context Protocol

## State Model

```text
intake
  -> evidence_indexed
  -> facets_classified
  -> gaps_classified
  -> context_requested -> facets_classified
  -> projection_bound
  -> rubric_evaluated
  -> settled

any state -> superseded
```

Repeat `context_requested -> facets_classified` only for a changed answer or
source fingerprint and within the round budget. There is no execution state.

## Material Gap Test

For a partial, missing, or conflicting facet:

1. Create two or three opaque decision signatures from plausible values.
2. Compare only `target_or_artifact`, `mechanism`, `migration_or_recovery`,
   `effect_or_risk`, `verification_or_success`, and `tradeoff`.
3. Open a material gap when one or more signatures differ on an applicable
   decision kind and the difference is not already fenced by a reversible,
   disclosed default.
4. Preserve a low, decision-invariant omission as non-blocking with its
   limitation; do not fabricate coverage.

Signatures record bounded decisions and refs, not hidden deliberation.

## Context-Need Routing

| Need                        | Use when                                                                                               | Caller capability                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `user_context_required`     | intent, beneficiary, task value, preference, execution expectation, or avoidance is user-owned         | `communication`                              |
| `project_context_required`  | source/runtime state, compatibility, policy, ownership, or validation contract is locally discoverable | project context discovery or `investigation` |
| `external_context_required` | a current external fact or primary source is necessary and locally absent                              | admitted external `investigation`            |
| `assumption_permitted`      | choice is reversible, low-risk, within authority, non-user-specific, disclosed, and expiring           | caller-owned explicit assumption             |

Do not ask the user for a fact whose authoritative project source is already
available. Do not search externally for a user value judgment.

## Question Ordering

Compare candidates lexicographically, never by a weighted total:

```text
mandatory boundary (yes before no)
  -> expected approach change (high to none)
  -> expected success change (high to none)
  -> authoritative route (direct source before assumption)
  -> burden (low to high)
```

Reject a high-leading-risk candidate. Retain non-selected refs and the
dimension where they lost. The caller materializes only the selected question
body in runtime-private state.

## Rubric Anchors

- `supported` and `independently_verified` need evidence refs;
- `partially_supported` preserves the missing portion and next action;
- `unavailable`, `conflicting`, and `fails_mandatory` need an owner/action and
  remain visible;
- `not_applicable` needs a scope reason and cannot conceal a missing material
  fact.

Mandatory/qualifying failures are non-compensatory. Comparative criteria may
order eligible questions or context variants only after those floors hold.

## Metric Recording

Record raw observations separately from computed metrics. For an observed
metric, bind population, window, unit, denominator where meaningful, and
limitations. For unavailable data, keep value/numerator/denominator null.

False proceed and false ask require independent should-ask/sufficient-context
labels. Downstream rework requires an exact outcome join and independent
attribution. Do not infer either from user silence, question count, test pass,
or task completion.

## Projection And Invalidation

The tracked record stores a projection ref, digest, included/omitted facet
refs, protected claims, token ceiling, and Prompt Engineering Contract ref.
The body remains runtime-private.

Invalidate on objective, non-scope, consumer, mode revision, source revision,
material evidence, user correction/withdrawal, privacy policy, or rubric
expiry. Recompute from current evidence rather than patching stale conclusions.

## RSI Review

Evaluate changes on a fixed, independently labeled holdout. Keep typical,
sufficient, ambiguous, multi-ambiguity, conflicting, negative, adversarial,
correction, stale, and high-risk strata visible. Promote only if mandatory
quality does not regress and observed false proceed/ask, burden, unsupported
inference, and downstream rework justify the change. Preserve migration,
rollback, owner, and expiry evidence.
