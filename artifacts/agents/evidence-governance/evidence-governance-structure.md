# Evidence Governance Agent Structure

## Purpose

This package defines reusable, report-only agent profiles for preparing a
representative collection-authorization candidate and independently validating
managed-record custody metadata. It fills the evidence-governance gap before
the existing assurance chain without granting collection, storage, reviewer,
publication, acceptance, or runtime authority.

## Responsibility Boundary

| Role                                        | Owns                                                                  | Does not own                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| representative collection readiness curator | exact-plan inventory, closed allowlist candidate, gap and risk report | collection authorization, consent, custody, outreach, observation, publication |
| managed-record custody verifier             | read-only metadata validation against the accepted custody rubric     | storage provisioning, payload access, data stewardship, collection approval    |
| collection owner                            | exact authorization decision under a current authority basis          | independent custody verification or independent review                         |
| data steward                                | lifecycle treatment of authorized data                                | authority creation or self-independent verification                            |
| assurance chain                             | qualification and exact-candidate independent review                  | collection preparation, custody provisioning, or source mutation               |

The curator and verifier consume the canonical
[Engineering Calibration And Review Readiness Contract](../../loop-architecture/package/engineering-calibration-readiness-contract/README.md).
They do not introduce a second collection authorization, data-item catalog, or
reviewer-eligibility schema.

The single-user operation companion may supply the portable environment
specification consumed by the verifier. `specified_not_provisioned`,
`provisioned_unverified`, and `verified` remain distinct; only the last may feed
a collection-owner authorization decision.
The `engineering-managed-record-custody-readiness/v1` finding is the typed
handoff between these states. It may carry exact repository and declared-policy
evidence before provisioning, but only a content-free control receipt and a
distinct verifier's evidence can close external custody checks. The finding
itself never provisions storage or authorizes collection.

## Package Layout

```text
artifacts/agents/evidence-governance/
  evidence-governance-structure.md
  agents/
    representative-collection-readiness-curator.yaml
    managed-record-custody-verifier.yaml
  references/
    representative-collection-operation.md
```

## Operating Rules

1. Bind one exact candidate scope, representative plan digest, and pending run.
2. Preserve every unknown or conflict; never infer an owner, authority basis,
   consent, locator, expiry, or allowed item.
3. Apply authorization, prohibited-item, privacy, custody, rights, and
   exact-binding gates before scoring evidence quality or operating convenience.
4. Keep raw participant, prompt, transcript, private-reasoning, credential,
   replayable-authority, and protected provider payloads outside tracked
   artifacts.
5. Require a collection-owner decision after curation and a distinct custody
   verification before any run can become `authorized_not_started`.
6. Route later reviewer qualification and independent review through the
   existing `artifacts/agents/assurance/` profiles.

## Current Single-User Binding

The reusable profiles remain person-neutral. The current Phase 50 plan may bind
`engineering-user:judangs` as collection owner and data steward because the
Organization has one member. That live work binding does not make `judangs` an
independent custody verifier, reviewer, or reviewer-eligibility issuer.

## Lifecycle

Both profiles start as `report_only_candidate`. Profile selection and passing
local checks prove only reusable shape. Promotion requires accepted repeated
evidence, independent validation, privacy and false-decision review, lifecycle
settlement, and an explicit owner transition. Runtime implementation is outside
this package.

## Relationships

- [Representative Collection Operation](./references/representative-collection-operation.md)
- [Managed-Record And Inclusive Self-Pilot Operation](../../loop-architecture/package/engineering-calibration-readiness-contract/references/managed-record-and-inclusive-self-pilot-operation.md)
- [Engineering Calibration Governance](../../loop-architecture/core/engineering-calibration-and-review-governance.md)
- [AI Data Literacy And Representative Cohort Data Governance](../../knowledge/governance/ai-data-literacy-and-representative-cohort-data-governance.md)
- [Assurance Agent Structure](../assurance/assurance-agent-governance-structure.md)
- [Prompt Engineering Contract](../../loop-architecture/package/prompt-engineering-contract/README.md)
