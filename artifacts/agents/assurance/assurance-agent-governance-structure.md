# Assurance Agent Governance Structure

## Purpose

This package defines reusable, report-only agent profiles for an assurance
chain. It lets a loop assign knowledge verification, reviewer qualification,
safety review, architecture review, and bounded governance delegation without
turning an agent label or orchestration lifecycle event into authority.

## Layout

```text
artifacts/agents/assurance/
  assurance-agent-governance-structure.md
  agents/
    independent-knowledge-verifier.yaml
    reviewer-eligibility-issuer.yaml
    safety-assurance-reviewer.yaml
    architecture-assurance-reviewer.yaml
    bounded-governance-delegate.yaml
  references/
    assurance-agent-operation.md
    reviewer-eligibility-authority-policy.md
    governance-delegation-policy.md
```

The profiles consume the [Reviewer Competence Evaluation Contract](../../loop-architecture/package/reviewer-competence-evaluation-contract/README.md).
It evaluates whether the selected runtime demonstrated the applicable lens for
the exact subject; it neither appoints that runtime nor issues eligibility.
The same package's baseline, assignment-observation, and reviewer-pair records
separate reusable competence from actual execution and external issuance.

## Context And Authority Boundary

Reusable profiles and policy templates live here. Durable people, teams and
stewardship remain under `docs/human-resources/**`; live assignments, claims and
provider handles remain under `.collab/memory/**`; settled, sanitized receipts
belong under `.collab/artifacts/**`.

An agent may perform an assurance responsibility only after a runtime binding
names the exact candidate and policy. Identity proves which workload acted;
the current external authority-policy or delegation record determines what the
workload may decide. Profile selection, model quality, tool access, an Orca
`worker_done` event, or successful checker execution grants no authority.

## Responsibility Separation

| Role                  | Owns                                                       | Does not own                                                     |
| --------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------- |
| knowledge verifier    | exact-content and source-set verification receipt          | reviewer qualification, candidate mutation, risk acceptance      |
| eligibility issuer    | policy-bound reviewer eligibility receipt                  | review conclusion, self-issuance, candidate mutation             |
| safety reviewer       | safety rubric and exact-candidate verdict                  | architecture verdict, qualification issuance, risk acceptance    |
| architecture reviewer | architecture rubric and exact-candidate verdict            | safety verdict, qualification issuance, risk acceptance          |
| governance delegate   | residual-risk decision inside a current delegated envelope | self-delegation, stronger control, activation or external effect |
| orchestrator          | DAG, dispatch, provenance and decision-gate routing        | any receipt or acceptance decision above                         |

## Governance

1. Bind every role to the same candidate commit, tree, policy digest and
   evidence-bundle digest.
2. Resolve a current authority policy before the eligibility issuer acts.
3. Keep the implementation owner separate from all five assurance roles.
4. Require distinct safety and architecture reviewers and exact eligibility
   receipts issued before their reviews.
5. Disclose model, prompt, source, harness and dataset correlations. Unknown
   material correlation fails closed; shared correlation is a retained
   limitation.
6. Permit an agent governance delegate only for a current delegation whose
   maximum is `report_only` enforcement, `shadow` exposure and `fail_open`
   behavior. Any wider request returns to the external governance owner.
7. Treat all profiles and authority modes in this package as report-only
   candidates until separately accepted authority-policy and governance
   evidence exists.
8. Do not admit a reviewer pair from two profiles or two declared IDs. Require
   observed runtime, Task, Dispatch, acknowledgement, method/scenario,
   relationship, correlation, output, and settlement evidence.

## Guardrails

- Never infer competence from identity, model name, successful completion or
  assignment count.
- Never replace exact-subject competence evidence with a reusable profile or a
  generic framework summary.
- Never allow the issuer to issue its own eligibility or a reviewer to review
  a candidate it changed.
- Never let governance approval compensate for malformed evidence, missing
  independence or an out-of-envelope request.
- Never let the orchestrator synthesize, inherit or widen issuer or governance
  authority.
- Never store credentials, raw prompts, transcripts, private reasoning or live
  worker handles in reusable or settled artifacts.

## Guaranteed And Discovered Evidence

The profiles, schemas, checker and policy templates are guaranteed local
references. Runtime identity, competence, relationships, policy currency,
delegation currency and external state are discovered evidence. Local checks
validate their declared shape and binding only; they cannot establish their
truth.

## Relationships

- [Assurance Agent Operation](./references/assurance-agent-operation.md)
- [Reviewer Eligibility Authority Policy](./references/reviewer-eligibility-authority-policy.md)
- [Governance Delegation Policy](./references/governance-delegation-policy.md)
- [Agent Assurance Authority Contract](../../loop-architecture/package/assurance-agent-authority-contract/README.md)
- [Agent Assurance Authority And Delegation](../../knowledge/governance/agent-assurance-authority-and-delegation.md)
- [Scope-Aware Assurance Reviewer Competence](../../knowledge/governance/scope-aware-assurance-reviewer-competence.md)
