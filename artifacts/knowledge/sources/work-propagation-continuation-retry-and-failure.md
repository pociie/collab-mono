# Work Propagation Continuation, Retry, And Failure

## Knowledge Identity

- Knowledge ID: `knowledge:source:work-propagation-continuation-retry-failure`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `receiver-aligned work continuation, algorithm qualification, retry safety, effect reconciliation, fallback, and fast failure`
- Owners: `loop-architecture, agent-operation knowledge, and engineering assurance owners`
- Tags: `work-propagation, semantic-alignment, continuation, retry-budget, idempotency, backoff, effect-reconciliation, fail-fast`
- Last reviewed: `2026-08-29`
- Review cadence: `90 days or on semantic-handoff, propagation, retry, effect, or receipt-contract change`
- Content revision: `work-propagation-continuation-retry-failure/v1`
- Reuse role: `algorithm-design and recovery-policy evidence`

## Summary

A delivered work-change message is not a continuation decision. Continuation
requires three independent proofs: the receiver understood the exact intended
meaning and next action; one qualified algorithm supports that operation with
complete inputs; and any recovery action is safe for the observed failure and
effect state.

Retry is therefore conditional. Permanent or malformed failures fail fast.
Transient failures may retry only with replay-safe semantics, finite budgets,
backoff, and one retry layer. An uncertain or partially applied effect must be
read back or reconciled before replay. Successful invocation returns to the
native receipt chain instead of implying verification, acceptance, or
settlement.

## Scope And Applicability

Use this analysis when a work-change propagation has reached a receiver and
the system must decide whether the receiver may continue, must clarify its
understanding, may retry an operation, must reconcile a possibly applied
effect, may use a fallback, or must fail fast. It applies to portable
architecture algorithms and their evaluation contracts. Provider timing,
transport delivery, concrete effect execution, and acceptance remain with
their native runtime and authority owners.

## Source Findings

### Continuation retains task and context identity

The [A2A specification](https://a2a-protocol.org/latest/specification/) models
`input-required` as a distinct task state. Follow-up input retains the same
`taskId` and `contextId`, and a mismatching pair is rejected. This is useful as
an interoperability constraint: clarification and continuation belong to the
same identified work context rather than a disconnected delivery.

Local inference: a continuation request binds the exact propagation identity,
successor revision, semantic-alignment digest, and next operation. A new
message or provider event cannot silently replace any of them.

### Non-idempotent replay needs application evidence

[RFC 9110 section 9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)
states that automatic retry of a non-idempotent operation depends on knowledge
that the operation is actually idempotent or on evidence that the original was
not applied. It also warns against automatically retrying a failed automatic
retry.

Local inference: timeout or transport loss is not proof that a work-change
effect did not occur. Pure, idempotent, or deduplicated operations may be
replay candidates; non-repeatable, unknown, and partial effects require
reconciliation first.

### Retry budgets and one retry layer contain amplification

Google SRE's
[cascading-failure guidance](https://sre.google/sre-book/addressing-cascading-failures/)
recommends finite retry budgets, separates retryable from non-retryable
failures, discourages retrying permanent or malformed requests, and warns that
retries at multiple layers multiply attempts. It also recommends randomized
exponential backoff to reduce synchronized retries.

Local inference: one named owner controls retry for a propagated operation.
The decision records remaining attempt, retry, and unchanged-fingerprint
budgets plus a backoff-policy ref. Another Component, Workflow, mailbox, or
provider adapter must not add a second implicit retry loop.

### Idempotency and fast failure are different gates

AWS Prescriptive Guidance on
[retry with backoff](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/retry-backoff.html)
notes that retried operations should be idempotent because partial updates can
corrupt state, and recommends fast failure for known non-transient errors.

Local inference: a retryable failure class alone does not establish replay
safety. Conversely, an idempotent operation does not make semantic conflict,
contract invalidity, or authorization denial transient. Failure classification
and replay safety are mandatory separate rubric axes.

## Required Engineering Invariants

- Receiver understanding is demonstrated by an exact receiver-produced
  projection, not delivery or scalar acknowledgement.
- Continuation binds one propagation ID, successor revision, impact digest,
  semantic-alignment digest, next operation, and required receipt.
- A candidate algorithm is eligible only when operation support, compatibility,
  input-contract identity, complete required inputs, and validation evidence
  all hold.
- Candidate order cannot affect deterministic selection.
- Retry requires a declared retryable failure, replay-safe semantics, remaining
  attempt and retry budgets, a bounded unchanged-failure fingerprint, a backoff
  policy, and one retry-layer owner.
- Semantic conflict, malformed contract, authorization denial, application
  rejection, and verification failure fail fast unless their native owner
  produces a materially different successor fact.
- Unknown, non-repeatable, or partially applied effects are reconciled before
  replay.
- A qualified fallback is re-evaluated for the exact operation and input
  closure; availability alone is insufficient.
- Operation success re-enters propagation receipt resolution. It is not
  verification, accepted outcome, authority, or settlement.

## Evaluation Guidance

Use stage-local non-compensatory criteria:

1. semantic alignment;
2. algorithm and input qualification;
3. recovery safety; and
4. receipt re-entry.

Add representative and negative cases for missing receiver alignment,
introduced meaning, action mismatch, incomplete inputs, stale revision,
transient idempotent failure, non-repeatable partial effect, permanent failure,
retry-budget exhaustion, repeated failure fingerprint, qualified fallback,
and successful receipt re-entry. Measure retry rate together with recovery and
accepted-outcome joins; retry volume alone is not resilience.

## Knowledge Claims

| Claim ID                                       | Epistemic kind | Reusable roles        | Statement                                                                                                                                                          | Confidence | Source refs                                                                          |
| ---------------------------------------------- | -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `claim:continuation:identity-and-alignment`    | fact/inference | interface, constraint | Clarification and continuation retain exact task/context identity, while local continuation additionally requires receiver-produced semantic and action alignment. | high       | `source:a2a:continuation`, `source:local:requirement-context-handoff`                |
| `claim:continuation:bounded-replay-safe-retry` | fact/inference | rule, algorithm       | Retry requires a retryable failure, replay-safe semantics, finite attempt and retry budgets, backoff, and one named retry-layer owner.                             | high       | `source:rfc9110:retry`, `source:google-sre:retry-budget`, `source:aws:retry-backoff` |
| `claim:continuation:reconcile-before-replay`   | fact/inference | rule, risk            | Unknown, partially applied, or non-repeatable effects require effect reconciliation before another invocation.                                                     | high       | `source:rfc9110:retry`, `source:aws:retry-backoff`                                   |
| `claim:continuation:success-reenters-receipts` | inference      | interface, procedure  | Successful invocation returns to revision-bound propagation receipts and cannot imply verification, accepted outcome, or settlement.                               | high       | `source:local:work-change-propagation`, `source:local:requirement-context-handoff`   |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                 | Observation | Supports                                         | Limitations                                              |
| ------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------ | -------------------------------------------------------- |
| `source:a2a:continuation`                  | primary-external | [A2A specification](https://a2a-protocol.org/latest/specification/)                                                     | 2026-08-29  | context/task identity, input-required            | protocol identity is not semantic alignment or authority |
| `source:rfc9110:retry`                     | primary-external | [RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)                                            | 2026-08-29  | non-idempotent retry conditions                  | HTTP does not own repository effect or receipt semantics |
| `source:google-sre:retry-budget`           | primary-external | [Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)                             | 2026-08-29  | budgets, backoff, failure classes, amplification | service guidance does not select a local runtime owner   |
| `source:aws:retry-backoff`                 | primary-external | [Retry with backoff](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/retry-backoff.html) | 2026-08-29  | idempotency, partial updates, fail fast          | provider guidance grants no local policy or authority    |
| `source:local:requirement-context-handoff` | owner-document   | [Requirement Context Handoff](../../agent-loop/meta/requirement-context-handoff/contract.md)                            | current     | receiver projection and semantic alignment       | alignment does not execute work                          |
| `source:local:work-change-propagation`     | owner-document   | [Adaptive Execution Control](../../loop-architecture/components/adaptive-execution-control/README.md)                   | current     | work impact, portable next operation, receipts   | Component decision has no runtime effect                 |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `loop-architecture implementation owner against cited protocol, reliability, and local owner contracts`
- Method: `source-to-invariant trace, negative-case evaluation, retry-safety separation, and receipt-boundary review`
- Residual uncertainty: `provider retry-after behavior, concrete effect read-back, compensation, and production thresholds remain runtime-specific and unverified here`

## Relationships

- `knowledge:source:work-change-impact-architecture-view-provenance`
- `knowledge:operation:tool-neutral-work-coordination`
- [Requirement Context Handoff](../../agent-loop/meta/requirement-context-handoff/contract.md)
- [Adaptive Execution Control](../../loop-architecture/components/adaptive-execution-control/README.md)

## Retrieval Cues

`receiver understanding alignment`, `work propagation continuation`,
`retry budget`, `idempotent retry`, `effect reconciliation`, `fail fast`,
`qualified fallback`, `receipt re-entry`, `same task context continuation`.

## Unknowns And Conflicts

- Provider-specific retry-after semantics, jitter computation, clocks, and
  circuit state remain runtime-adapter facts.
- Compensation can make some operations recoverable but does not make them
  idempotent; the exact compensation contract and evidence remain external.
- A qualified fallback can change quality, cost, or behavior. Those tradeoffs
  require their native policy and acceptance evidence.
- This source analysis does not establish production retry thresholds or prove
  that any provider exposes adequate effect read-back.

## Invalidation And Refresh

Refresh on A2A or HTTP retry-semantics change, local semantic-alignment or
propagation schema change, failure-class or replay-safety vocabulary change,
runtime effect-reconciliation evidence, or promotion of a concrete retry
adapter. Retain previous source observations and mark dependent qualification
stale when a cited source or local contract conflicts.

## Non-Authority Boundary

This analysis cannot send a message, claim receiver understanding, select a
runtime owner, execute or retry an operation, compensate an effect, accept an
outcome, grant authority, or settle work.

## Change History

- 2026-08-29: Added source-backed receiver-aligned continuation, algorithm/input
  qualification, bounded retry, effect reconciliation, fallback, fast failure,
  and receipt re-entry constraints.
