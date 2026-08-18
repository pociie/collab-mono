# Reviewer Runtime Qualification And Pair Admission

## Knowledge Identity

- Knowledge ID: `knowledge:governance:reviewer-runtime-qualification-pair-admission`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `report-only safety and architecture reviewer runtime evidence, assignment observation, pair independence, and external issuer admission`
- Owners: `assurance governance owner and knowledge publication owner`
- Tags: `reviewer, runtime, assignment, dispatch, provenance, method, scenario, independence, correlation, issuer`
- Last reviewed: `2026-08-16`
- Review cadence: `90 days or on assurance contract, runtime adapter, objective catalog, policy, delegation, or cited-source change`
- Content revision: `runtime-observed qualification-operation model 2026-08-16`
- Reuse role: `evidence acquisition, representation, admission, and stop procedure`

## Summary

Reviewer qualification is not one fact. It is a chain of reusable competence,
actual assignment execution, pair-level independence, and externally delegated
issuance. Current profiles and competence assessments express responsibility
and declared results, but cannot by themselves prove that two distinct
runtimes received exact Tasks/Dispatches, performed methods and scenarios,
avoided candidate participation, differed in material failure sources, or were
accepted by an authorized issuer.

## Scope And Applicability

Use this procedure when a safety/architecture reviewer pair must be qualified
from actual agent runtimes. It applies to report-only source, documentation,
algorithm, agent, tool, and workflow review. It does not cover six-mode
transition, deployment/canary operation, control activation, or
`apps/components/core-domain/agent-runtime` implementation. External standards
provide concepts and evidence questions; they do not certify this repository
or appoint its actors.

## Knowledge Claims

| Claim ID                                             | Kind           | Statement                                                                                                                                                                                   | Confidence | Sources                                                                         |
| ---------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| `claim:qualification:identity-not-role`              | fact/inference | A profile or model name does not identify an actual workload; runtime identity needs execution-surface evidence and a trust/observer context.                                               | high       | `source:spiffe:identity`, `source:local:assurance-operation`                    |
| `claim:qualification:provenance-chain`               | fact/inference | Task, Dispatch, runtime acknowledgement, used subject, performed activity, and generated output must form one provenance chain; lifecycle completion alone is not correctness or authority. | high       | `source:w3c:prov-o`, `source:slsa:vsa`, `source:local:agent-workflow`           |
| `claim:qualification:method-observation`             | fact/inference | Method labels need observed assessment objects, depth, coverage, scenarios, inputs, results, and limitations; knowledge claims cannot replace method application.                           | high       | `source:nist:sp800-53a`, `source:nist:ai-rmf`                                   |
| `claim:qualification:independence-evidence`          | inference      | Authorship, mutation, prior responsibility, incentives, conflicts, safeguards, and recusal require evidence beyond a self-declared `separate` value.                                        | high       | `source:iia:2024`, `source:gao:yellow-book`, `source:nist:assess-faq`           |
| `claim:qualification:pair-correlation`               | inference      | Model, prompt, source, harness, and dataset correlation is a comparison between reviewers; shared axes retain limitations and unknown material axes fail closed.                            | high       | `source:nist:ai-rmf`, `source:local:prompt-contract`                            |
| `claim:qualification:issuer-authority`               | fact/inference | Policy integrity, verifier identity, and owner-to-issuer authority are separate facts; only a current externally owned policy and delegation can establish issuance scope.                  | high       | `source:slsa:vsa`, `source:opa:bundles`, `source:nist:sp800-37`                 |
| `claim:qualification:baseline-assignment-separation` | inference      | Reusable calibration and lens competence should be separated from candidate-specific runtime execution so reuse cannot erase exact-assignment evidence.                                     | high       | `source:iso:19011`, `source:nist:sp800-53a`, `source:local:competence-contract` |

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                                                          | Observed revision                                   | Used for                                                              | Limitation                                                          |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `source:spiffe:identity`           | primary-external | [SPIFFE identity](https://spiffe.io/docs/latest/spiffe-specs/spiffe-id/)                                                                         | v1.15.2 observed 2026-08-16                         | workload identity and trust-domain concepts                           | No SPIFFE adoption requirement or local identity proof.             |
| `source:w3c:prov-o`                | primary-external | [W3C PROV-O](https://www.w3.org/TR/prov-o/)                                                                                                      | Recommendation, observed 2026-08-16                 | Agent/Activity/Entity, use, generation, attribution, delegation       | Does not define Orca wire formats or truth of claims.               |
| `source:nist:sp800-53a`            | primary-external | [NIST SP 800-53A Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/a/r5/final)                                                                        | Release 5.2.0 noted, observed 2026-08-16            | examine/interview/test, assessment object, depth, coverage            | Local risk owner selects rigor; no conformance claim.               |
| `source:nist:ai-rmf`               | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                      | AI RMF 1.0 revision work noted, observed 2026-08-16 | independent TEVV, test/tool/data documentation, uncertainty           | Voluntary risk framework, not qualification authority.              |
| `source:nist:assess-faq`           | primary-external | [NIST Assess Step FAQ](https://csrc.nist.gov/csrc/media/projects/risk-management/documents/05-assess%20step/nist%20rmf%20assess%20step-faqs.pdf) | observed 2026-08-16                                 | risk-selected assessor independence                                   | Federal context; local owner must select policy.                    |
| `source:nist:sp800-37`             | primary-external | [NIST SP 800-37 Rev. 2](https://csrc.nist.gov/pubs/sp/800/37/r2/final)                                                                           | Rev. 2, observed 2026-08-16                         | assessment/authorization responsibility separation                    | Does not appoint project owners.                                    |
| `source:owasp:agentic`             | primary-external | [OWASP Agentic threats](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/)                                                    | observed 2026-08-16                                 | identity, tool, memory, context, traceability safety scenarios        | Threat reference, not certification.                                |
| `source:iso:19011`                 | primary-external | [ISO 19011:2026](https://www.iso.org/standard/19011)                                                                                             | 2026 edition, public summary observed 2026-08-16    | auditor competence/evaluation lifecycle                               | Public summary only; no certification or conformance claim.         |
| `source:iso:42010`                 | primary-external | [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html)                                                                               | 2022 edition, public summary observed 2026-08-16    | stakeholder/concern/viewpoint separation                              | Public summary; not a full conformant assessment.                   |
| `source:sei:atam`                  | primary-external | [SEI ATAM collection](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)                                         | observed 2026-08-16                                 | scenario, risk, sensitivity, tradeoff                                 | This operation is not a full ATAM.                                  |
| `source:iia:2024`                  | primary-external | [IIA Global Internal Audit Standards](https://www.theiia.org/en/standards/2024-standards/global-internal-audit-standards/)                       | 2024 edition, observed 2026-08-16                   | objectivity, competency, independent positioning, engagement evidence | Audit analogy only; no IIA conformance claim.                       |
| `source:gao:yellow-book`           | primary-external | [GAO Yellow Book](https://www.gao.gov/yellowbook)                                                                                                | 2024 revision, observed 2026-08-16                  | independence, interests, incentives, quality management               | Government-audit context; local safeguards remain project-specific. |
| `source:slsa:vsa`                  | primary-external | [SLSA VSA v1.2](https://slsa.dev/spec/v1.2/verification_summary)                                                                                 | v1.2, observed 2026-08-16                           | subject/verifier/policy/input-attestation binding and trust roots     | Attestation cannot protect a compromised verifier.                  |
| `source:opa:bundles`               | primary-external | [OPA bundles](https://www.openpolicyagent.org/docs/management-bundles)                                                                           | observed 2026-08-16                                 | policy digest/signature and out-of-band verification key              | Signature proves integrity, not local authority legitimacy.         |
| `source:local:competence-contract` | owner-document   | [Reviewer competence contract](../../loop-architecture/package/reviewer-competence-evaluation-contract/README.md)                                | current branch                                      | exact-subject objective and dimension evaluation                      | Does not prove observed execution.                                  |
| `source:local:assurance-operation` | owner-document   | [Assurance operation](../../agents/assurance/references/assurance-agent-operation.md)                                                            | current branch                                      | role DAG and runtime binding                                          | Requires live receipts.                                             |
| `source:local:prompt-contract`     | owner-document   | [Prompt contract](../../loop-architecture/package/prompt-engineering-contract/README.md)                                                         | current branch                                      | prompt/body separation and evaluation bindings                        | Does not prove runtime materialization.                             |
| `source:local:agent-workflow`      | owner-document   | [Agent workflow](../../../docs/operations/agent-workflow.md)                                                                                     | current branch                                      | Task/Dispatch/worktree evidence and settlement                        | Provider-neutral governance, not external authority.                |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `authoring runtime source/contract comparison; independent knowledge verification remains required`
- Method: `primary-source review, local responsibility mapping, representation-gap analysis, deterministic POC tests, two-lens runtime exercise, and independent implementation re-review`
- Residual uncertainty: `two distinct report-only reviewer runtimes were observed, but baseline qualification, assignment acknowledgement, independently observed relationships, several correlation attestations, and external policy owner/trust root/delegation remain absent`

## Representation Gap

| Required fact                 | Existing partial surface                                       | Gap                                                                        | Required record                                                 |
| ----------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| reusable competence           | exact-subject competence claims                                | baseline and assignment are coupled                                        | `reviewer-baseline-competence/v1`                               |
| actual runtime assignment     | competence identity/assignment refs; authority provenance refs | no acknowledgement, observed HEAD, method execution, or output causal link | `reviewer-assignment-observation/v1`                            |
| method and scenario execution | objective method labels and evidence refs                      | no structured stimulus/environment/expected/observed result                | assignment observation method executions                        |
| candidate relationship        | relation/mutation enums                                        | no observer, Git/worktree/Task evidence, authorship, incentive, recusal    | assignment relationship evidence                                |
| two-reviewer independence     | distinct agent refs and per-assignment correlations            | no pair comparator or partial sharing                                      | `reviewer-pair-admission/v1`                                    |
| issuer authority              | policy template and authority-policy fields                    | no owner trust root, delegation scope, currency, or external receipt       | pair admission authority binding plus later eligibility receipt |

## Evidence Acquisition Model

### Baseline competence

Record lens, catalog and source digests, calibration exercises, all five
competence dimensions, method capabilities, evaluator, validity, and event
invalidation. It is input evidence only and cannot name itself eligible.

### Assignment observation

Record actual runtime identity, Task, Dispatch, instruction digest,
acknowledgement, expected and observed subject, profile/prompt/source/harness/
dataset bindings, activated objectives, method executions, relationship
evidence, output digest, and settlement. An assignment cannot self-observe its
identity or external authority; use execution-surface and repository evidence.

### Pair admission

Require exactly one safety and one architecture assignment. Compare runtime,
Task, Dispatch, relationship, and five correlation axes. `partially_shared`
preserves mixed evidence rather than forcing a false binary. Shared axes need
limitations; unknown material axes stop admission.

### External issuer authority

Bind policy owner, trusted root, policy ref/version/digest, issuer, delegation,
permitted lenses, candidate scope, validity, revocation, and evidence. A valid
signature proves integrity only after a consumer accepts its trust root; it
does not invent the owner's decision authority.

## Research And Collection Matrix

The six missing facts are different evidence problems and must not be collapsed
into one reviewer profile or one signed JSON document.

| Question                                                          | What to inspect                                                                                                                                    | Required representation                                                                                        | Independent observer or owner                                                                   | Fail-closed result                     |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------- |
| Were two different reviewer runtimes used?                        | workload identity receipt, runtime start/stop facts, trust domain or execution-surface identity observer, runtime profile digest                   | `runtime.identityRef`, `identityObserverRef`, profile binding, identity evidence refs                          | execution adapter or workload-identity authority, not the reviewer                              | `require_distinct_reviewer_runtimes`   |
| Was each runtime actually assigned and dispatched the exact task? | Task creation, Dispatch capability, instruction digest, worker acknowledgement, observed candidate, output digest, accepted completion, settlement | one causal `provenance` chain per assignment                                                                   | orchestrator plus worker-side acknowledgement                                                   | `require_assignment_observation`       |
| Did the reviewer perform the required method and scenarios?       | activated objective catalog, examine/test/scenario methods, assessment objects, depth, coverage, stimulus/environment, observed result, limitation | `objectiveExecutions[]` with method, depth, coverage, scenario summary and evidence                            | reviewer supplies result; evaluator checks completeness; later review authority judges adequacy | `require_method_and_scenario_evidence` |
| Was the reviewer independent of the candidate?                    | Git authorship/mutation, prior implementation or review responsibility, task history, incentives, conflicts, safeguards, recusal and appeal        | `relationship` plus observer and evidence refs                                                                 | repository/orchestration observer and policy authority, not reviewer self-assertion             | `require_relationship_evidence`        |
| Do the two reviewers share material failure sources?              | actual model build, prompt-contract digest, source/knowledge set digest, harness/toolchain digest, dataset/calibration digest                      | pair correlation axis as `distinct`, `partially_shared`, `shared`, or `unknown`, with evidence and limitations | pair comparator resolving both assignment packets                                               | `require_pair_correlation_evidence`    |
| May an issuer qualify this reviewer pair?                         | external owner identity, policy version/digest, accepted trust root, owner-to-issuer delegation, lens/scope/time/revocation envelope               | `authorityPolicy` and `issuerDelegation`                                                                       | external policy owner and consumer-selected trust root                                          | `require_external_issuer_authority`    |

SPIFFE contributes the distinction between a workload identifier and the trust
domain/bundle that lets another party verify it; a runtime label alone is not a
verified identity. W3C PROV contributes separate Agent, Activity, Entity, use,
generation, and delegation relationships; therefore Task presence is not proof
that a particular runtime used an exact candidate and generated an accepted
output. NIST SP 800-53A contributes assessment methods plus depth and coverage;
method names without their rigor and breadth are incomplete. NIST assessor
independence guidance makes independence risk-selected and decision-owner
controlled, rather than a property the assessor grants itself. SLSA VSA binds
a subject, verifier, input bundle, and policy but only consumers who trust the
verifier may rely on the result. OPA bundle signing similarly establishes
integrity against an out-of-band key; it does not establish who legitimately
owns the policy. These are design inputs, not claims of standards conformance.

## Observation Responsibility Model

The operation uses three non-interchangeable responsibility classes:

1. The execution adapter observes runtime placement, Task/Dispatch delivery,
   acknowledgement, output, completion, and terminal settlement.
2. The reviewer performs bounded methods and reports scenarios, findings, and
   limitations without eligibility or acceptance authority.
3. The pure evaluator resolves immutable packets, compares digests and lenses,
   and returns the first missing boundary. A later external issuer or governance
   owner may consume that result under its own policy.

No class may self-prove all three. In particular, a reviewer cannot establish
its own runtime identity, independence, or issuer authority, and a local
orchestrator cannot create external policy ownership merely because it can
dispatch a Task.

## Independent Re-review Lessons

The first independent remediation re-review rejected four substitution and
robustness gaps that a top-level schema check did not expose:

- an unexpected nested property could survive if the third-party schema check
  was skipped;
- a malformed nested list could raise instead of returning a none-effect
  decision;
- resolved safety and architecture assignments could be exchanged between pair
  slots when the resolved lens was not compared;
- method labels and evidence refs did not explicitly settle depth, coverage,
  and scenario summary.

The operation therefore requires closed nested shapes in the dependency-free
evaluator, total public evaluation functions, lens-bound assignment resolution,
and explicit method depth/coverage fields. Independent JSON Schema validation
remains defense in depth rather than a semantic dependency.

A second independent re-review then found that object shapes alone were not
enough: truthy strings in place of evidence, scenario, or limitation arrays
could satisfy presence checks. Consequently the dependency-free evaluator must
also enforce collection and item types, uniqueness, minimum cardinality, and
bounded method/lens values. Presence and truthiness are never substitutes for
schema-equivalent semantic checks at a hard gate.

The third Phase 3 re-review exposed a different ambiguity: duplicate baseline
objects could be hidden when methods were converted to a set or claims to a
dimension-keyed map. Exact object uniqueness in JSON Schema is useful but does
not reject two different objects that assert the same logical identity. The
operation therefore selects `method` and `dimension` as semantic identity keys
and rejects duplicates before aggregation. This finding triggered Phase 4
replanning rather than a fourth equivalent Phase 3 correction.

## Deterministic Decision Order

1. `invalid_packet`
2. `require_baseline_competence`
3. `require_assignment_observation`
4. `require_distinct_reviewer_runtimes`
5. `require_method_and_scenario_evidence`
6. `require_relationship_evidence`
7. `require_pair_correlation_evidence`
8. `require_external_issuer_authority`
9. `ready_for_eligibility_issuance`

Every result has authority, eligibility, review-acceptance, risk, integration,
and activation effects of `none`.

## Observed Operation Result

The report-only operation observed distinct safety and architecture reviewer
runtimes with actual Task/Dispatch chains, method/scenario reports, candidate
non-mutation checks, and a five-axis correlation matrix. Independent
implementation reviews rejected three successive Phase 3 candidates, which
exposed schema omission, nested substitution, lens swapping, collection-type,
and semantic-duplicate failures. The retry ceiling triggered a Phase 4 replan;
one fresh independent runtime then accepted exact commit
`538ae82cae7db8bccff8bf54cc342acdcf2c82e3`, tree
`b62436652f32584bc24528ae6d0001b3eca4cd8e` with no material implementation
finding.

That is local implementation acceptance only. Actual assignment packets still
fail at `require_assignment_observation`, and no external policy owner, trust
root, owner-to-issuer delegation, eligibility issuance, independent safety or
architecture review acceptance, or governance risk acceptance was observed.

## Relationships

- [Scope-aware reviewer competence](scope-aware-assurance-reviewer-competence.md)
- [Agent assurance authority and delegation](agent-assurance-authority-and-delegation.md)
- [Reviewer competence contract](../../loop-architecture/package/reviewer-competence-evaluation-contract/README.md)
- [Assurance operation](../../agents/assurance/references/assurance-agent-operation.md)
- [Prompt design and quality engineering](../ai/prompt-design-and-quality-engineering.md)

## Retrieval Cues

Use for “reviewer runtime”, “assignment provenance”, “Task/Dispatch reviewer”,
“method execution”, “review scenario evidence”, “reviewer pair”, “model prompt
source harness dataset correlation”, “issuer authority”, “Phase 5 reviewer
qualification”, and “baseline competence versus assignment readiness”.

## Privacy And Evidence Boundary

Retain refs, canonical digests, timings, method/scenario summaries, observed
results, findings, limitations, and settlement receipts. Exclude prompt bodies,
transcripts, private reasoning, credentials, personal data, and replayable live
provider handles. Runtime-local selectors remain in the private execution
envelope; settled artifacts use sanitized opaque references.

## Unknowns And Conflicts

- No external policy owner, trusted root, or owner-to-issuer delegation is
  currently selected for this repository.
- Orca/Codex can provide lifecycle provenance only to the degree its observed
  public surface emits Task, Dispatch, acknowledgement, and runtime receipts;
  unsupported facts remain unknown.
- Same-provider or same-model reviewers may still run report-only exercises,
  but shared correlations remain limitations and cannot be described as fully
  independent without policy acceptance.
- A local checker validates shape and declared consistency, not identity truth,
  competence truth, relationship truth, or authority legitimacy.

## Observed Dispatch Recovery Lesson

A Task and Dispatch row is not enough to prove completion authority. In the
2026-08-16 qualification exercise, two fresh workers completed their analyses,
but the initial agent-launch input reached the shell before the TUI accepted
the lifecycle preamble. Later free-form terminal guidance could recover the
review content, but not the Dispatch capability; both `worker_done` attempts
were rejected and the attempts were explicitly stopped as failed.

The bounded retry used a different ordering: create the terminal, observe the
agent TUI ready state, then inject the tracked Dispatch and its capability. The
two retry runtimes sent accepted heartbeats and accepted `worker_done` records.
Therefore settled provenance must retain both the content-producing failed
attempts and the accepted retry attempts. It must never rewrite a rejected
completion as accepted or infer lifecycle settlement from a report file.

This incident also separates three responsibilities:

- the execution adapter proves readiness, input delivery, capability binding,
  and accepted completion;
- the reviewer performs methods and returns findings without authority effects;
- the qualification domain evaluates sanitized, resolved facts and remains
  independent of Orca commands, terminal timing, or provider-specific handles.

If the same input-delivery fingerprint repeats after the bounded retry, stop
redispatch and replan the adapter. Do not create equivalent Tasks indefinitely.

## Invalidation And Refresh

Refresh on candidate, policy, catalog, source, Knowledge Projection, prompt,
model, harness, dataset, runtime, assignment, relationship, correlation,
project boundary, delegation, or cited-source change. Event invalidation occurs
before any calendar expiry.

## Non-Authority Boundary

This page, its schemas, examples, checks, and runtime exercises cannot appoint
a reviewer, issue eligibility, accept a review or risk, integrate a candidate,
advance Phase 5, or activate a control.

## Change History

- 2026-08-16: Added baseline, assignment-observation, reviewer-pair, and
  external-issuer evidence model.
- 2026-08-16: Added observed Dispatch-capability recovery, explicit
  observation-time injection, trusted profile/catalog binding, and resolved
  assignment-pair comparison.
- 2026-08-16: Added the research/collection matrix, observation responsibility
  model, closed nested shapes, total malformed-input behavior, lens-bound pair
  resolution, and explicit method depth/coverage after independent re-review.
- 2026-08-16: Added dependency-free nested collection/item, uniqueness,
  cardinality, and enum enforcement after the second independent re-review.
- 2026-08-17: Added baseline semantic identity-key uniqueness and a Phase 4
  replan after the third Phase 3 independent rejection.
- 2026-08-17: Recorded Phase 4 exact-candidate independent implementation
  acceptance while retaining all external authority and review-acceptance gaps.
