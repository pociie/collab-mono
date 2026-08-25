# Mode Reasoning Protocol

## State And Invalidation

```text
intake -> mode_bound -> profile_resolved -> context_filtered
       -> rubric_bound -> envelope_validated -> handed_off

any state -> require_context | incompatible | superseded
```

Invalidate on objective, non-scope, consumer, mode decision/revision, target or
checkpoint revision, evidence conflict, user correction/withdrawal, privacy
boundary, or rubric expiry. Rebuild from the current catalogs and evidence.

## Operator Rules

- Required operators appear once in catalog order.
- Optional operators need a named activation reason and can be removed without
  violating a required output obligation.
- Prohibited operators indicate responsibility creep and are rejected.
- Operator records describe observable result obligations, not internal
  reasoning steps or text.

## Claim Selection

For every claim, answer using references rather than prose retention:

1. Which active operator can this claim change?
2. Is its purpose necessary for this selected mode output?
3. Is its source explicit, current, and admissible?
4. Is it user-specific, sensitive, conflicting, unknown, or expiring?
5. Should it be included, omitted, or requested from its authoritative owner?

Model hypotheses can generate a missing-context marker, not a user fact.
Confirmed profiles expire within 168 hours and remain correctable and
withdrawable.

## Rubric Settlement

Evaluate catalog criteria first, then optional task/user criteria. Supported
and independently verified anchors require evidence. Partial, conflicting,
unavailable, and failed anchors retain limitations and a next action.

```text
mandatory failure -> incompatible
mandatory partial/conflict/unavailable -> require_context
all mandatory favorable + required lenses covered -> eligible_report_only
revision changed -> superseded
```

No qualifying or comparative result compensates for a mandatory failure.

## Reasoning Budget

Use an advisory class only:

- `economy`: direct obligations, low ambiguity, no material conflict;
- `balanced`: several interacting obligations or one bounded uncertainty;
- `deep`: high-impact conflict, adversarial evidence, or complex dependency.

The separate runtime owner chooses the model and provider parameters. Before
promotion, compare quality and cost on representative holdout tasks; improve
goal/context/constraint clarity before increasing reasoning effort.

## Metrics And RSI

Record observations before computed metrics. Unknown stays null. Ratio metrics
need numerator, nonzero denominator, population, window, and limitation.

For RSI, stratify by mode and failure fingerprint. Preserve sufficient,
ambiguous, conflicting, negative, adversarial, correction, stale, and
high-impact cases. Promote only the smallest profile/rubric change that lowers
the targeted error without protected regression. Keep old interpretation,
migration, rollback, separate validator, decision owner, and effect owner.
