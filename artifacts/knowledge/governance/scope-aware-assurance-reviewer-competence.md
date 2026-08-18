# Scope-Aware Assurance Reviewer Competence

## Knowledge Identity

- Knowledge ID: `knowledge:governance:scope-aware-assurance-reviewer-competence`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `exact-subject safety and architecture reviewer competence assessment for agent runtimes`
- Owners: `assurance governance owner and knowledge publication owner`
- Tags: `reviewer, competence, safety, architecture, assessment, ATAM, NIST, OWASP, SLSA, evidence, freshness`
- Last reviewed: `2026-08-16`
- Review cadence: `90 days or on source, objective catalog, project boundary, agent profile or authority-policy change`
- Content revision: `initial scope-aware competence model 2026-08-16`
- Reuse role: `source-backed objective model and assessment procedure`

## Summary

An assurance profile says what a role is responsible for; it does not prove
that a particular runtime can perform that role for the current change. This
procedure turns competence into exact-subject evidence: select safety or
architecture goals from current project impacts, require observable application
of knowledge and methods, disclose independence and correlation, and bind the
result to the candidate, policy, catalog, knowledge projection and runtime.

## Scope And Applicability

Use this procedure before a reviewer eligibility issuer admits a safety or
architecture reviewer. It covers report-only competence assessment for source,
documentation, algorithm, agent, tool and workflow changes. It does not create
an issuer, appoint a reviewer, accept a review or risk, integrate a candidate,
or activate a control. Six-mode transitions, canary/release rollout and runtime
activation remain outside this work.

The NIST, OWASP, SEI, ISO, SLSA and AWS sources supply reusable control,
assessment, threat, architecture, evidence and question-elicitation concepts.
They do not certify this repository, appoint its actors, or replace a local
authority policy. ISO 42010 is used as a concern/viewpoint vocabulary, not as a
claim of standards conformance. AWS material is used for the question-driven
review pattern, not as a cloud requirement for every change.

## Knowledge Claims

| Claim ID                                              | Epistemic kind | Reusable roles       | Statement                                                                                                                                                                                                                 | Confidence | Source refs                                                |
| ----------------------------------------------------- | -------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------- |
| `claim:competence:role-not-qualification`             | inference      | constraint, risk     | Role/profile selection and model identity do not demonstrate the technical expertise, assessment-method skill, project context or independence required for an exact review assignment.                                   | high       | `source:nist:sp800-53a`, `source:nist:rmf-assess-faq`      |
| `claim:competence:risk-calibrated-assessment`         | fact/inference | rule, procedure      | Assessment methods, depth, coverage and independence should be selected from organizational risk and the affected component rather than one universal checklist or agent title.                                           | high       | `source:nist:sp800-53a`, `source:nist:ai-rmf-core`         |
| `claim:competence:safety-scope`                       | inference      | procedure, interface | Agent safety competence must cover least privilege and the full reasoning-to-tool-effect loop, including identity, untrusted context, memory, failure, evidence and human oversight when those impacts apply.             | high       | `source:nist:sp800-53-ac6`, `source:owasp:agentic-threats` |
| `claim:competence:architecture-scope`                 | fact/inference | procedure, interface | Architecture competence requires concern/viewpoint framing and scenario-based analysis of quality-attribute risks, sensitivities and tradeoffs, in addition to local responsibility and dependency rules.                 | high       | `source:iso:42010`, `source:sei:atam`                      |
| `claim:competence:evidence-binding`                   | fact/inference | rule, evidence       | A reusable competence conclusion must identify the exact subject, policy, input evidence and verifier context; syntactic validity alone cannot establish truth, authority or fitness for a changed subject.               | high       | `source:slsa:vsa`, `source:local:assurance-authority`      |
| `claim:competence:event-and-time-validity`            | inference      | rule, risk           | Competence validity should end on material subject, policy, knowledge, runtime, correlation or project-boundary change and also respect a risk-selected maximum time; no source justifies one universal duration.         | high       | `source:nist:sp800-53a`, `source:slsa:vsa`                 |
| `claim:competence:reasoning-deterministic-separation` | inference      | interface, procedure | Model reasoning is appropriate for impact classification, scenario generation and tradeoff explanation; deterministic checks must own required coverage, bindings, freshness fields, conflicts and non-authority effects. | high       | `source:nist:ai-rmf-core`, `source:local:prompt-contract`  |
| `claim:competence:noncompensatory-gates`              | inference      | rule, decision       | Question catalogs improve consistency, but a strong score in one area must not compensate for a missing activated hard gate, unknown material correlation or candidate conflict.                                          | high       | `source:aws:review-process`, `source:nist:sp800-53a`       |
| `claim:competence:secure-lifecycle-context`           | fact/inference | rationale            | Secure practices should be integrated throughout the development lifecycle, while this competence packet remains one input to eligibility rather than a general secure-development certification.                         | high       | `source:nist:ssdf`, `source:local:agent-workflow`          |

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                                                                 | Revision or observation                  | Supports                                                                                                                                                                       | Limitations                                                                        |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `source:nist:sp800-53-ac6`         | primary-external | [NIST SP 800-53 Rev. 5.1, AC-6](https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf) | Rev. 5.1, observed 2026-08-16            | `claim:competence:safety-scope`                                                                                                                                                | Control catalog; it does not define this repository's agent roles.                 |
| `source:nist:sp800-53a`            | primary-external | [NIST SP 800-53A Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/a/r5/final)                                                                               | Release 5.2.0 noted, observed 2026-08-16 | `claim:competence:role-not-qualification`, `claim:competence:risk-calibrated-assessment`, `claim:competence:event-and-time-validity`, `claim:competence:noncompensatory-gates` | Customizable procedures; local owners select depth, coverage and independence.     |
| `source:nist:rmf-assess-faq`       | primary-external | [NIST RMF Assess Step FAQs](https://csrc.nist.gov/csrc/media/projects/risk-management/documents/05-assess%20step/nist%20rmf%20assess%20step-faqs.pdf)   | observed 2026-08-16                      | `claim:competence:role-not-qualification`                                                                                                                                      | Federal guidance; local competence evidence and authority remain project-specific. |
| `source:nist:ai-rmf-core`          | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                             | observed 2026-08-16                      | `claim:competence:risk-calibrated-assessment`, `claim:competence:reasoning-deterministic-separation`                                                                           | Risk framework, not an ordered certification checklist.                            |
| `source:nist:ssdf`                 | primary-external | [NIST SP 800-218 SSDF 1.1](https://csrc.nist.gov/pubs/sp/800/218/final)                                                                                 | v1.1, observed 2026-08-16                | `claim:competence:secure-lifecycle-context`                                                                                                                                    | High-level practices; it does not qualify a reviewer.                              |
| `source:owasp:agentic-threats`     | primary-external | [OWASP Agentic AI Threats and Mitigations](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/)                                        | observed 2026-08-16                      | `claim:competence:safety-scope`                                                                                                                                                | Threat-model reference; local risk and controls require project evidence.          |
| `source:owasp:agentic-guide`       | primary-external | [OWASP Securing Agentic Applications Guide 1.0](https://genai.owasp.org/resource/securing-agentic-applications-guide-1-0/)                              | 1.0, observed 2026-08-16                 | `claim:competence:safety-scope`                                                                                                                                                | Implementation guidance, not authority or certification.                           |
| `source:sei:atam`                  | primary-external | [SEI Architecture Tradeoff Analysis Method](https://www.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method/)                                 | observed 2026-08-16                      | `claim:competence:architecture-scope`                                                                                                                                          | This POC borrows concepts without claiming a full ATAM.                            |
| `source:iso:42010`                 | primary-external | [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html)                                                                                      | 2022 edition, observed 2026-08-16        | `claim:competence:architecture-scope`                                                                                                                                          | Public abstract only; this page does not assert full conformance.                  |
| `source:slsa:vsa`                  | primary-external | [SLSA v1.2 Verification Summary](https://slsa.dev/spec/v1.2/verification_summary)                                                                       | v1.2, observed 2026-08-16                | `claim:competence:evidence-binding`, `claim:competence:event-and-time-validity`                                                                                                | Structure cannot protect a compromised verifier or choose local trust roots.       |
| `source:aws:review-process`        | primary-external | [AWS Well-Architected Review Process](https://docs.aws.amazon.com/wellarchitected/latest/framework/the-review-process.html)                             | observed 2026-08-16                      | `claim:competence:noncompensatory-gates`                                                                                                                                       | Used for question-driven elicitation; cloud pillars are not universal local gates. |
| `source:local:assurance-authority` | owner-document   | [Assurance Agent Authority Contract](../../loop-architecture/package/assurance-agent-authority-contract/README.md)                                      | current branch revision                  | `claim:competence:evidence-binding`                                                                                                                                            | Report-only structure; external policy still establishes authority.                |
| `source:local:prompt-contract`     | owner-document   | [Prompt Engineering Contract](../../loop-architecture/package/prompt-engineering-contract/README.md)                                                    | current branch revision                  | `claim:competence:reasoning-deterministic-separation`                                                                                                                          | Does not store or validate private reasoning.                                      |
| `source:local:agent-workflow`      | owner-document   | [Agent Workflow](../../../docs/operations/agent-workflow.md)                                                                                            | current branch revision                  | `claim:competence:secure-lifecycle-context`                                                                                                                                    | Repository workflow, not qualification authority.                                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `authoring runtime structural and source review; independent knowledge verifier still required`
- Method: `primary-source comparison, local-contract reconciliation, question-catalog derivation and deterministic POC tests`
- Residual uncertainty: `no external policy owner has adopted maximum validity periods or appointed an issuer; source interpretation and current-candidate competence require independent verification`

## Transformation And Evaluation

Source concepts were normalized into project goals, not copied as certification
requirements. Each objective records a lens, impact triggers, hard-gate status,
goal, required knowledge and methods. The transformation is lossy and does not
reproduce full standards. A runtime Knowledge Projection must carry the exact
applicable source and local-contract references.

The five non-substitutable dimensions are:

| Dimension                   | Evidence sought                                                                                       | Insufficient examples                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| lens knowledge              | correct application of safety threats/controls or architecture concerns/quality attributes            | profile/model name or self-declared familiarity |
| method application          | observed examine/test/scenario work at stated depth and coverage                                      | checklist completion without artifacts          |
| project context             | impact map to current boundaries, responsibilities, contracts, stakeholders and operating constraints | generic framework summary                       |
| evidence handling           | reproduced subject/policy/evidence digests, provenance, limitations and contradictions                | worker completion or syntax alone               |
| deterministic tool boundary | separation of contextual judgment from machine-checkable coverage, binding and stop conditions        | letting a model grant authority or waive a gate |

Safety and architecture share evidence discipline but do not share one score.
The issuer selects assessment depth (`basic`, `focused`, `comprehensive`) and
coverage (`representative`, `complete`) according to risk. A hard-gate result
of `failed` or `unknown` stops qualification. A `limited` result needs an
explicit scope or expiry limitation and cannot be averaged away.

## Relationships

- [Agent Assurance Authority and Delegation](agent-assurance-authority-and-delegation.md)
- [Architecture Characteristics and Tradeoffs](../architecture/architecture-characteristics-and-tradeoffs.md)
- [Prompt Design and Quality Engineering](../ai/prompt-design-and-quality-engineering.md)
- [Reviewer Competence Evaluation Contract](../../loop-architecture/package/reviewer-competence-evaluation-contract/README.md)
- [Reviewer Eligibility Authority Policy](../../agents/assurance/references/reviewer-eligibility-authority-policy.md)

## Retrieval Cues

Use for “reviewer competence”, “runtime qualification”, “safety reviewer
criteria”, “architecture reviewer criteria”, “review validity period”, “ATAM
review”, “agent tool safety”, “qualification evidence”, “Phase 5 reviewer
eligibility”, and “role is not qualification”.

## Unknowns And Conflicts

- The external authority-policy owner and eligibility issuer remain unappointed.
- The acceptable maximum age per risk class remains an owner decision; event
  invalidation is mandatory, but this page does not invent calendar thresholds.
- Model/prompt/source/harness/dataset distinction must be observed from actual
  assignments. Planned separation is not evidence of separation.
- A full ATAM or ISO 42010 conformance assessment is outside this POC.

## Invalidation And Refresh

Refresh on cited source, objective catalog, prompt contract, project boundary,
agent profile or authority-policy change. A competence assessment is invalid on
candidate, policy, catalog, Knowledge Projection, source set, model, prompt,
harness, dataset, runtime identity, assignment, project boundary or relationship
change, or at its policy-selected `validUntil`, whichever occurs first.

## Non-Authority Boundary

This page and checker cannot appoint a reviewer, issue eligibility, establish
independence, verify declared evidence truth, accept review or residual risk,
authorize integration, or activate a runtime control.

## Change History

- 2026-08-16: Added source-backed lens goals, five competence dimensions,
  impact selection, event/time validity and reasoning/checker boundaries.
