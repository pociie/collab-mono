# Rubric Management Loop Governance

## Responsibility

This report-only assessment Loop owns the reusable contract for managing a
rubric across domains. It separates four revision-bound records:

1. a `rubric-definition/v1` owns constructs, criteria, observable boundaries,
   scales, evidence semantics, and allowed aggregation mechanisms;
2. a `rubric-profile/v1` selects and narrows that definition for one context,
   including protected floors, source and sampling rules, weights, thresholds,
   budgets, and output requirements;
3. a `rubric-operation/v1` binds an exact definition and profile to a frozen
   subject, evidence population, evaluator protocol, result, observation
   window, and lifecycle state; and
4. a `rubric-lineage/v1` preserves why a definition or profile changed,
   supersession, migration, validation, and unresolved consequences.

The common Loop owns these shapes, their deterministic cross-record checks,
and their lifecycle ordering. It does not own a domain's criteria, source
truth, weights, risk tolerance, acceptance decision, or runtime evaluator.
Those remain with the consuming Loop and its named owners.

## Placement

- A reusable definition and profile live with the Loop that owns their domain
  meaning under `artifacts/**`.
- A reusable lineage example may be tracked when it is sanitized and has no
  authority effect.
- An exact application, evidence snapshot, assessment, calibration result, or
  accepted-outcome join belongs under `.collab/artifacts/**`.
- Mutable assignments, credentials, sessions, prompt bodies, raw transcripts,
  private reasoning, and runtime handles remain outside tracked artifacts.

The Rubric is therefore not a new top-level artifact family. The native Loop
owns its semantic policy; this Loop supplies a cross-domain assessment and
management contract. A Workflow may compose this Loop with a domain Work Loop,
but it may not copy criteria or runtime state into the Workflow.

## Decision Order

Apply `mandatory`, then `qualifying`, then `comparative`, then
`observational` criteria. Mandatory and qualifying failures or required
unknowns cannot be repaired by a weighted score. Weighted aggregation is
allowed only for explicitly selected comparative criteria after eligibility,
with the measurement level, transformation, formula, thresholds, tie-break,
missing-data rule, conflict rule, and sensitivity policy recorded.

`unavailable`, `conflicting`, and `not_applicable` are distinct states. They
must not be silently converted to zero, an average, a favorable consensus, or
an omitted row. An ordinal scale may be ranked; arithmetic over ordinal labels
requires an explicit profile transformation and remains context-bound.

## Evidence And Provenance

Every new operation freezes the subject, evidence snapshot, definition,
profile, tools, evaluator protocol, and observation window before assessment.
A retrospective reconstruction declares that ordering gap and cannot claim the
managed profile produced the earlier result. Evidence records retain entity,
activity, and responsible-agent references; collection
method, source class, inclusion/exclusion reason, sampling frame, freshness,
rights, privacy, duplicates, counterevidence, and limitations remain visible.

Source volume is not evidence quality. Coverage, rejection, missingness,
agreement, accepted-outcome joins, correction, drift, duration, and evaluation
cost are observations about the rubric operation and cannot contribute to the
subject's preference score unless a separate domain criterion explicitly owns
that construct.

## Role And Authority Separation

Definition stewardship, evidence curation, semantic assessment, deterministic
integration, independent validation, observation, acceptance, and effect are
separate responsibilities. A profile declares the role pairs that must be
independent. The operation binds reusable role profiles, not private worker
identity. An evaluator cannot change a frozen profile while scoring it, and a
validator does not repair or accept the candidate it validates.

A conformant record has `authorityEffect: none`. Rubric output is decision
support; it does not grant permission, accept a result, promote a reusable
artifact, activate a Gate, or settle an effect.

## Lifecycle And RSI

The managed lifecycle is:

```text
draft -> profile_resolved -> evidence_ready -> evaluated -> observed
      -> calibration_due -> draft | deprecated -> retired
```

Any state may become `invalidated` when an exact binding or material context
changes. Definition, profile, evidence, evaluator, tool, formula, threshold,
population, accepted outcome, or correction changes require a new operation or
lineage event rather than rewriting prior evidence.

Rubric improvement uses independently labeled or otherwise owner-accepted
outcomes when available. Track false allow, false block, abstention,
chance-corrected agreement where applicable, correction, criterion
missingness/discrimination, generalization limits, duration, cost, and drift.
Unknown denominators remain unavailable. No rubric may self-promote from its
own meta-score.

## Sources And Relationships

- [Cross-domain rubric management knowledge](../../../knowledge/architecture/cross-domain-rubric-management.md)
- [Engineering Rubric Operation](../engineering-evaluation/rubric-operation/contract.md), an engineering specialization and compatibility source
- [Workflow, Loop, And Agent Responsibility Governance](../../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
- [Runtime Artifact Governance](../../../loop-architecture/spec/runtime-artifact-governance.md)
