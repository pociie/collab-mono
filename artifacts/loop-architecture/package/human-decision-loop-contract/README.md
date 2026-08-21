# Human Decision Loop Contract

## Purpose

`human-decision-loop/v1` is the provider-neutral, report-only contract for one
bounded human-owned decision. It binds purpose, subject, rubric, evidence,
authority envelope, expiry, waiting operation, typed result, and resume
correlation without contacting a person or activating a successor.

## Package Layout

```text
human-decision-loop-contract/
  README.md
  profiles/material-human-decision.profile.json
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
2. The person receives alternatives, counterevidence, uncertainty, effects,
   recourse, and an accessible verification path.
3. The response is normalized to a purpose-compatible result and sealed to
   the exact request, subject, rubric, evidence, authority, and validity.
4. The resume record can only request fresh gate or owner re-evaluation. It
   cannot mark a successor active.
5. Correction, appeal, revocation, expiry, or drift invalidates reuse without
   rewriting history.

Timeout, silence, transport success, acknowledgement, UI dismissal, or model
agreement is never approval, acceptance, consent, selection, or exception.

## Compatibility Fixtures

The fixture corpus proves the mapping boundary for both the existing six-mode
HITL specialization and an engineering-gate consumer. Each consumer has a
terminal-decision and no-answer case. The mapping retains the original owner,
exact source bindings, and a direct re-evaluation target; it never activates a
successor. This is structural parity evidence only, not live adapter or human-
cohort evidence.

## Validation

```sh
node artifacts/loop-architecture/package/human-decision-loop-contract/scripts/test_check_human_decision_loop.cjs

node artifacts/loop-architecture/package/human-decision-loop-contract/scripts/check_human_decision_loop.cjs \
  --input artifacts/loop-architecture/package/human-decision-loop-contract/examples/human-decision-loop.example.json \
  --observed-at 2026-08-19T11:00:00Z \
  --pretty
```

## Lifecycle

Version 1 is `report_only`. Promotion requires representative approve, deny,
narrow, no-answer, correction, appeal, revocation, accessibility, overload,
staleness, and recovery cohorts; independent validation; owner acceptance;
adapter parity; migration; observability; and rollback.

## Related Governance

- [Human-In-The-Loop Decision Governance](../../core/human-in-the-loop-governance.md)
- [Engineering Decision Rubric Contract](../engineering-decision-rubric-contract/README.md)
- [Reviewer Competence Evaluation Contract](../reviewer-competence-evaluation-contract/README.md)
- [Assurance Authority Transition Contract](../assurance-authority-transition-contract/README.md)
- [Engineering Calibration And Review Readiness Contract](../engineering-calibration-readiness-contract/README.md)
