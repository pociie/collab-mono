# Human Decision Loop Contract

## Purpose

`human-decision-loop/v2` is the provider-neutral, report-only contract for one
bounded human-owned decision. It binds purpose, subject, rubric, evidence,
authority envelope, expiry, waiting operation, typed result, and resume
correlation without contacting a person or activating a successor. Version 2
also binds the exact `human_agent` interaction subject, consumer-minimized
individual and team user-support context, request and response semantic
alignment, correction feedback, and a post-outcome join.

## Package Layout

```text
human-decision-loop-contract/
  README.md
  profiles/material-human-decision.profile.json
  profiles/human-decision-user-understanding.profile.json
  fixtures/compatibility-fixtures.json
  schemas/human-decision-loop.schema.json
  examples/human-decision-loop.example.json
  scripts/check_human_decision_loop.cjs
  scripts/test_check_human_decision_loop.cjs
```

## Role Separation

The request owner prepares the smallest complete packet. The evidence and
rubric owners retain facts and criteria. The eligible human owns only the
declared result. The waiting-operation owner owns hold and re-evaluation. The
authority, acceptance, activation, and effect owners remain separate. A valid
receipt is therefore decision evidence, never an activation receipt.

For communication, the selected person is represented as a `human_agent`
interaction subject under the pattern-independent
[Requirement Context Handoff contract](../../meta/requirement-context-handoff/contract.md).
The request and response each cross the semantic-context-fidelity Gate using
their own exact digests. A receiver acknowledgement proves only that the
declared semantic context can be consumed; the separately typed
`humanDecisionReceipt` proves the declared human result. Neither receipt
substitutes for the other, and human-Agent participation alone creates no
authority.

The `human_agent` is a runtime interaction subject, not a reusable software
Agent profile and not an authority role. Its request record names the exact
`consumerBindingId`, Bounded Context, and
`mode-user-support-delivery-binding/v1` digest. The same binding may contain
separate individual and team context sources, but a team convention never
becomes individual intent and one member's preference never becomes team
truth. Team membership, shared engineering environment, Bounded Context, and
dissent remain explicit source facts.

## Timely User-Understanding Rubric

The non-compensatory profile at
[`profiles/human-decision-user-understanding.profile.json`](profiles/human-decision-user-understanding.profile.json)
runs at five different lifecycle points:

1. projection admission;
2. immediately before delivery to the declared consumer;
3. semantic acknowledgement by the exact `human_agent`;
4. response alignment and correction handling; and
5. post-outcome join.

A later checkpoint cannot compensate for an earlier failure or unknown. An
affirmative decision needs current support context, exact request and response
meaning acknowledgement, passing semantic Gates, usable decision evidence,
and no unresolved individual/team context conflict. Delivery, acknowledgement,
and decision receipts remain three different observations.

## Guaranteed And Discovered Evidence

The schema, checker, example, and governance document are guaranteed local
references. Candidate facts, reviewer eligibility, authority, current policy,
human response, accessibility, and downstream effect state are discovered
evidence and require exact current references. Fixture success does not prove
a live decision, independent validation, acceptance, or runtime readiness.

## Governance And Guardrails

Governance assigns the purpose, human owner, rubric, authority envelope,
expiry, correction, appeal, and no-answer disposition. Deterministic
guardrails enforce closed shape, purpose/result compatibility, exact request
binding, positive-authority evidence, expiry, non-affirmative silence, privacy,
and `authorityEffect: none`. The declared no-answer policy determines the
terminal and resume state. Every evaluation injects an explicit observation
time. An affirmative result carries a resolved receipt bound to the exact
request, subject, effect, owner, actor, distinct issuer, and validity window;
an opaque receipt string is insufficient. Limitation results carry only managed
opaque references, never free-text personal or sensitive facts. Appeal,
revocation, and expiry carry their required lineage; and consumer mappings are
unique. Neither layer can repair evidence owned by the other.

## Mechanism

1. The waiting operation proves technical readiness and the last responsible
   point, then emits one immutable request.
2. The request crosses the Requirement Context Handoff Meta Loop and
   semantic-context-fidelity Gate for the exact `human_agent` receiver while
   retaining the support delivery binding ref, digest, consumer, and expiry.
3. The person receives alternatives, counterevidence, uncertainty, effects,
   recourse, and an accessible verification path, then acknowledges, rejects,
   or requests clarification for the exact semantic-context digest.
4. The response crosses the same Meta Loop and Gate in the reverse direction,
   preserving the human Agent's terms, corrections, unknowns, and concern
   boundaries.
5. The response is normalized to a purpose-compatible result and sealed to
   the exact request, subject, rubric, evidence, authority, and validity.
6. The resume record can only request fresh gate or owner re-evaluation. It
   cannot mark a successor active.
7. Correction, appeal, revocation, expiry, or drift invalidates reuse without
   rewriting history.
8. The original owner joins the decision to the observed downstream outcome;
   a pending or missing join remains explicit and cannot be inferred as an
   accepted outcome.

Timeout, silence, transport success, acknowledgement, UI dismissal, or model
agreement is never approval, acceptance, consent, selection, or exception.

## Compatibility Fixtures

The fixture corpus proves the mapping boundary for the existing six-mode HITL
specialization, the engineering-gate consumer, and the Loop Architecture
hold-resolution consumer. Each consumer has a terminal-decision and no-answer
case. The Loop Architecture mapping additionally preserves the exact source
decision digest, gap fingerprint, selected hold-resolution route, request
revision, earliest resume Component, semantic-alignment digests, and post-
outcome join state. Every mapping retains the original owner and a direct re-
evaluation target; none activates a successor. This is structural parity
evidence only, not live adapter or human-cohort evidence.

## Validation

```sh
node artifacts/agent-loop/work/human-decision/scripts/test_check_human_decision_loop.cjs

node artifacts/agent-loop/work/human-decision/scripts/check_human_decision_loop.cjs \
  --input artifacts/agent-loop/work/human-decision/examples/human-decision-loop.example.json \
  --observed-at 2026-08-19T11:00:00Z \
  --pretty
```

## Lifecycle

Version 2 is `report_only`. Promotion requires representative approve, deny,
narrow, no-answer, correction, appeal, revocation, accessibility, overload,
staleness, individual/team context conflict, Bounded Context translation, and
recovery cohorts; prompt-to-presentation, acknowledgement, response, decision,
and outcome-join evidence; independent validation; owner acceptance; adapter
parity; migration; observability; and rollback.

## Related Governance

- [Human-In-The-Loop Decision Governance](human-in-the-loop-governance.md)
- [Engineering Decision Rubric Contract](../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Reviewer Competence Evaluation Contract](../../assessment/agent-review/reviewer-competence/contract.md)
- [Assurance Authority Transition Contract](../../assessment/engineering-gate/assurance-authority-transition/contract.md)
- [Engineering Calibration And Review Readiness Contract](../../assessment/engineering-calibration/contract.md)
