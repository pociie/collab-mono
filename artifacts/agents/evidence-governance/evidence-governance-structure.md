# Evidence Governance Agent Structure

## Purpose

This package defines reusable, report-only agent profiles for preparing a
representative collection-authorization candidate, independently validating
managed-record custody metadata, and observing the structural operability of a
bounded engineering Workset. It fills evidence-governance gaps without
granting collection, storage, subject-task, reviewer, publication, acceptance,
or runtime authority.

## Responsibility Boundary

| Role                                            | Owns                                                                        | Does not own                                                                   |
| ----------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| representative collection readiness curator     | exact-plan inventory, closed allowlist candidate, gap and risk report       | collection authorization, consent, custody, outreach, observation, publication |
| managed-record custody verifier                 | read-only metadata validation against the accepted custody rubric           | storage provisioning, payload access, data stewardship, collection approval    |
| structural operability observer                 | observable subject-topology capability and operation facts                  | subject direction, private reasoning access, correction authorship             |
| Component responsibility diagnostician          | typed responsibility and representation gaps plus probable owners           | fact invention, candidate application, acceptance                              |
| run-private representation curator              | one bounded changed-fingerprint structural candidate                        | tracked Artifact mutation, task ownership, adoption                            |
| intervention outcome validator                  | independent baseline-versus-resumed protected comparison                    | candidate authorship, benchmark interpretation, source integration             |
| persistent engineering Workset lane coordinator | five existing lane-role bindings, capacity projection, terminal aggregation | queue mutation, lane-local evaluation, improvement selection                   |
| engineering Workset lane operator               | one narrowed logical lane, terminal reward round, and settlement            | another lane, provider semantics, reusable-source mutation                     |
| engineering Workset lane settlement validator   | independent five-lane identity, reward, and resource closure review         | lane execution, reward threshold selection, acceptance                         |
| collection owner                                | exact authorization decision under a current authority basis                | independent custody verification or independent review                         |
| data steward                                    | lifecycle treatment of authorized data                                      | authority creation or self-independent verification                            |
| assurance chain                                 | qualification and exact-candidate independent review                        | collection preparation, custody provisioning, or source mutation               |

The curator and verifier consume the canonical
[Engineering Calibration And Review Readiness Contract](../../agent-loop/assessment/engineering-calibration/contract.md).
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
    structural-operability-observer.yaml
    component-responsibility-diagnostician.yaml
    run-private-representation-curator.yaml
    intervention-outcome-validator.yaml
    persistent-engineering-workset-lane-coordinator.yaml
    engineering-workset-lane-operator.yaml
    engineering-workset-lane-settlement-validator.yaml
  architectures/
    engineering-workset-simulation.pipeline.json
    engineering-workset-structure-intervention.supervisor.json
    persistent-engineering-workset-lanes.hierarchical-delegation.json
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
6. Keep an engineering Workset's controller Architecture separate from every
   injected subject Architecture and Swarm; the controller may observe,
   diagnose, represent, resume, and evaluate but cannot prescribe private
   reasoning or replace subject roles.
7. Admit only independently validated run-private interventions with a changed
   fingerprint, then preserve the baseline, candidate, resumed outcome, and
   remaining gaps as separate records.
8. Route later reviewer qualification and independent review through the
   existing `artifacts/agents/assurance/` profiles.
9. Preserve five persistent Workset lane role instances even when they reuse
   one lane-operator Profile. A configured hierarchy ceiling and the runtime's
   observed effective capacity are separate facts; capacity shortfall rotates
   roles and never merges their identity.

## Engineering Workset Responsibility Composition

The hierarchical lane Architecture composes existing evaluation structures; it
does not replace or copy them.

| Reusable owner                                                 | Exact responsibility                                                                                                            | Relationship to the lane hierarchy                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `combination-workset-planning`                                 | form the complete six-mode × six-pattern × injected-Swarm population and assign each unit to one of the five canonical lane ids | supplies lane identity and unit plan; the hierarchy does not classify units again           |
| `persistent-engineering-workset-lanes.hierarchical-delegation` | instantiate one coordinator, the five canonical lane roles, and an independent settlement validator                             | owns the parent-child role graph only                                                       |
| `agent-swarm:persistent-engineering-workset-lanes`             | bound selection, twelve-Agent hierarchy capacity, runtime-capacity shortfall, dispatch, aggregation, and settlement policy      | operates the hierarchical Architecture without defining its roles                           |
| `engineering-workset-simulation.pipeline`                      | qualify one revision-bound provider, population, and evidence-review role set                                                   | may be selected inside a lane; it does not schedule lanes                                   |
| `engineering-workset-structure-intervention.supervisor`        | observe, diagnose, represent, resume, and validate one run-private structural gap                                               | may be invoked by a lane-local Simulation Loop; the lane operator does not repeat this work |
| `subject-topology-operation-observation.generator-validator`   | independently observe and validate one Subject operation receipt                                                                | validates evidence only; it neither runs nor schedules the Subject                          |
| `workset-terminal-reward-round` Workflow                       | order Working Memory, Simulation, final Evaluation, and one terminal reward                                                     | remains wholly lane-local                                                                   |
| `work-queue-coordination` Component                            | compute frontier, arbitrate claims, and normalize opaque settlement bindings                                                    | receives runtime-effective lane claim capacity, never the twelve-Agent hierarchy ceiling    |

The hierarchy's `primaryPattern` is `hierarchical_delegation`; its
`nestedPatterns` is empty. Pipeline, generator-validator, and supervisor
patterns remain owned by the separately selected Architectures above.

## Single-User Instance Binding

The reusable profiles remain person-neutral. A selected single-user plan may
bind its participant as collection owner and data steward. That live work
binding belongs to the plan instance and does not make the participant an
independent custody verifier, reviewer, or reviewer-eligibility issuer.

## Lifecycle

All profiles start as `report_only_candidate`. Profile selection and passing
local checks prove only reusable shape. Promotion requires accepted repeated
evidence, independent validation, privacy and false-decision review, lifecycle
settlement, and an explicit owner transition. Runtime implementation is outside
this package.

## Relationships

- [Representative Collection Operation](./references/representative-collection-operation.md)
- [Managed-Record And Inclusive Self-Pilot Operation](../../agent-loop/assessment/engineering-calibration/references/managed-record-and-inclusive-self-pilot-operation.md)
- [Engineering Calibration Governance](../../agent-loop/assessment/engineering-calibration/engineering-calibration-and-review-governance.md)
- [AI Data Literacy And Representative Cohort Data Governance](../../knowledge/governance/ai-data-literacy-and-representative-cohort-data-governance.md)
- [Assurance Agent Structure](../assurance/assurance-agent-governance-structure.md)
- [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)
