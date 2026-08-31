# Agent Review Architecture

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agent-review-architecture`
- Knowledge type: `system`
- Status: `current`
- Scope: `Reusable selection, execution, observation, invalidation, and settlement of agent-backed review`
- Owners: `loop-architecture and agent-review owners`
- Tags: `agent, review, validation, evaluator, fan-in, assurance, observability`
- Last reviewed: `2026-08-17`
- Review cadence: `90 days or on workflow-pattern, reviewer-profile, competence, assurance, prompt, or observability contract change`
- Content revision: `accepted contract 22ed49c808e9dd78ef124165cab34932a916b597 plus supplemental offline conformance candidate and primary external sources observed 2026-08-17`
- Projection profile ref: `projection:agent-review-architecture/current`

## Summary

The repository can express reusable agent review without introducing a new
framework responsibility class. Existing `validator` profiles, common workflow
patterns, competence and assurance contracts, workflow-pattern observation,
and runtime settlement already provide the necessary primitives.

The missing layer is a specific-purpose selection and binding contract. It must
choose the smallest review structure that fits the risk, freeze one immutable
candidate and rubric set, make reviewer independence and correlation explicit,
bound correction and fan-in, preserve dissent, and join review cost to accepted
outcomes. The proposed `agent-review` loop and
`agent-review-architecture/v1` record provide that layer without granting
acceptance or integration authority.

## Scope And Applicability

Use this knowledge when a loop, plan phase, generated loop, or dynamic agent
needs a model-backed reviewer, multiple review lenses, evaluator feedback, or
qualified assurance. It supports architecture selection and report-only
operation. It does not appoint a live reviewer, qualify one, grant tools or
writes, accept findings, accept a candidate, integrate a commit, approve risk,
or activate a control.

Do not use an agent reviewer when deterministic checks completely decide the
criterion and no semantic judgment is needed. Run the check and retain its
receipt as the simplest baseline.

## Projection Binding

- Projection kind: `knowledge-projection/v1`
- Profile: `projection:agent-review-architecture/current`
- Consumer/use: `loop, plan, or assurance owner selecting a bounded review architecture`
- Source snapshot: `the owner contracts and dated observations listed in Sources And Provenance`
- Integrity: `bind the exact page and source revisions before material use`
- Authority effect: `none`

The Projection preserves risk, reviewer purpose, independence, correlation,
limitations, dissent, and unknowns. Runtime worker, model, provider, prompt,
tool handle, worktree, and endpoint details remain outside this page.

## Repository Inventory

The candidate inventory reads project profiles from
`artifacts/agents/**/agents/*.yaml` and loop bindings from the 14 current
`artifacts/agent-loop/**/loop.yaml` manifests.

| Observation                                         | Candidate result | Meaning                                                                                                | Limitation                                                          |
| --------------------------------------------------- | ---------------: | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| reusable profile YAML files                         |               50 | broad profile candidate population after current responsibility migration                              | profile count does not prove authority-map registration or live use |
| authority-mapped project profiles                   |               39 | profiles currently selected by the shared authority map                                                | mapping does not prove that a runtime used the profile              |
| review-related profiles by name, purpose, or output |               26 | quality, evidence, migration, structure, validation, integration, and assurance responsibilities recur | heuristic includes adjacent integration/planning roles              |
| loop manifests                                      |               14 | current reusable loop population                                                                       | snapshot at the named candidate only                                |
| manifests with review/validation bindings           |               14 | review is a cross-loop concern                                                                         | binding presence does not prove activation                          |
| review/validation-related bindings                  |               27 | loops repeatedly compose validator and review outputs                                                  | several bindings serve specialized local outcomes                   |

The recurring behavior justifies a reusable loop package. It does not justify
merging the existing profiles: `quality-reviewer`,
`source-evidence-reviewer`, `migration-compatibility-reviewer`, project-
structure reviewers, safety/architecture assurance reviewers, eligibility
issuer, and governance delegate own different outputs and authority boundaries.

## Architecture Comparison

| Review mode                 | Common pattern stack                                                                | Best fit                                                                  | Required separation                                                                                                                 | Main risk                                           | Default disposition                              |
| --------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------ |
| deterministic gate          | `pipeline` without model reviewer                                                   | closed, mechanically decidable criteria                                   | check receipt remains separate from acceptance                                                                                      | false confidence from incomplete scope              | simplest baseline; prefer when sufficient        |
| single independent reviewer | `pipeline`                                                                          | one bounded candidate and one clear semantic rubric                       | reviewer differs from candidate owner and is read-only                                                                              | single-judge blind spot or bias                     | normal low/moderate-risk review                  |
| multi-lens review           | `fan_out_fan_in`; optional `expert_pool` selection before activation                | independent security, architecture, compatibility, evidence, or UX lenses | distinct lens outputs; synthesis preserves every input and dissent                                                                  | duplicated evidence, correlated errors, fan-in cost | use only when lenses are materially distinct     |
| evaluator-optimizer         | `generator_validator`                                                               | clear criteria and measurable value from revision                         | reviewer emits feedback; candidate owner creates a new immutable revision                                                           | unbounded churn, reward hacking, evaluator lock-in  | at most two revisions per changing fingerprint   |
| panel or quorum             | `fan_out_fan_in` with quorum aggregation; optional reviewer-selection `expert_pool` | policy explicitly needs voting, veto, or uncertainty aggregation          | eligible/participating/approval counts, veto, abstention, missing input, tie, dissent, correlation, and decision owner are explicit | agreement mistaken for truth; high cost             | exceptional, never the default                   |
| qualified assurance chain   | `pipeline` with parallel safety/architecture review and explicit gates              | policy/control promotion or material authority/risk decision              | competence assessment, eligibility issuer, distinct reviewers, governance owner, activation operator/observer                       | local evidence substituted for authority            | high-risk only; use existing assurance contracts |

`supervisor` and `hierarchical_delegation` may host a review phase, but they do
not change review semantics. A coordinator may route, apply backpressure, and
aggregate immutable finding packets. It cannot author a missing review,
qualify a reviewer, or convert agreement into acceptance.

### Pattern-semantics correction

The common `expert_pool` pattern selects one specialist from candidate
capabilities and records why non-selected candidates did not perform equivalent
work. It is therefore not a voting-panel topology. A panel executes multiple
review lanes and uses `fan_out_fan_in`; `expert_pool` is nested only when a
separate pre-review specialist-selection decision exists. The same rule makes
`expert_pool` optional rather than inherent for multi-lens review.

`supervisor` and `hierarchical_delegation` are recorded as execution wrappers,
not nested verdict patterns. A primary pattern cannot repeat as its own nested
pattern.

## Selection Signals

Select the architecture from observable facts:

- whether criteria are deterministic, semantic, or authority-sensitive;
- candidate risk and impact signals;
- number of genuinely independent lenses and their evidence sets;
- whether reviewer feedback measurably improves a new revision;
- required reviewer competence, eligibility, and correlation evidence;
- review queue, context, model, tool, fan-in, and calibration cost;
- candidate/rubric volatility and invalidation frequency;
- human, governance, integration, or activation gates.

Start with deterministic validation, then one independent reviewer. Add
parallel lenses only for distinct outputs, evaluator iteration only for a
changed candidate and bounded fingerprint, and assurance only for the protected
decision that requires it.

## Existing Capability Map

| Needed capability       | Existing owner                                                                                                                                                                                                                                                  | Reuse rule                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| workflow topology       | [Phase Workflow Composition Contract](../../../artifacts/workflows/spec/phase-workflow-composition/contract.md)                                                                                                                                                 | bind registered patterns and typed fan-in through narrow owner refs                                  |
| role and authority      | [Agent Responsibility Catalog](../../../artifacts/agents/spec/policy/agent-responsibility.policy.json) and [Reusable Agent Artifact Specification](../../../artifacts/agents/spec/README.md)                                                                    | bind `validator`; do not create a review-specific responsibility class                               |
| reusable reviewers      | [Project Agent Profiles](../../../artifacts/agents/README.md)                                                                                                                                                                                                   | reuse exact-purpose profiles and outputs before dynamic synthesis                                    |
| dynamic gap             | [Dynamic Agent Composition Contract](../../../artifacts/agents/spec/dynamic-agent-composition/contract.md)                                                                                                                                                      | validate one ephemeral reviewer only for a proven coverage gap                                       |
| instruction quality     | [Prompt Engineering Contract](../../../artifacts/agent-loop/execution-preparation/prompt-assistance/README.md)                                                                                                                                                  | one contract per materially distinct model-backed review consumer                                    |
| competence              | [Reviewer Competence Evaluation Contract](../../../artifacts/agent-loop/assessment/agent-review/reviewer-competence/contract.md)                                                                                                                                | evaluate exact-subject safety/architecture competence; do not infer eligibility                      |
| assurance authority     | [Assurance Agent Authority Contract](../../../artifacts/agent-loop/assessment/engineering-gate/assurance-agent-authority/contract.md)                                                                                                                           | validate the dispatch chain, not the review outcome                                                  |
| control transition      | [Assurance And Control Transition Contract](../../../artifacts/agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md)                                                                                                                 | keep knowledge, eligibility, review, risk, installation, and observation separate                    |
| runtime observation     | [Operational Observability Contract](../../../artifacts/agent-loop/observation/execution-supervision/operational-observability/contract.md)                                                                                                                     | record selected/activated/completed/accepted/converged separately and join cost to accepted outcomes |
| delivery and settlement | [Slice Delivery And Observability Governance](../../../artifacts/agent-loop/work/session-slice-delivery/slice-delivery-observability-governance.md) and [Runtime Artifact Governance](../../../artifacts/loop-architecture/spec/runtime-artifact-governance.md) | findings are contributions; acceptance, integration, and settlement have separate owners             |

## Gap Analysis

The repository has the pieces but lacks one reusable answer to these questions:

1. Which review architecture was selected, and why was a simpler one
   insufficient?
2. Which exact candidate, policy, evidence bundle, rubrics, reviewer bindings,
   prompt contracts, and correlation rules were frozen before activation?
3. Can the reviewer mutate the candidate, and who owns a corrected revision?
4. How many correction rounds and identical failure fingerprints are allowed?
5. How are missing lenses, disagreement, dissent, abstention, and fan-in
   backpressure handled?
6. Which competence and assurance contracts become mandatory at the protected
   risk boundary?
7. How do review execution, accepted outcomes, rework, escaped defects, cost,
   lifecycle convergence, and settlement join without using agent identity as
   a productivity score?

The new contract answers these questions while existing owner contracts retain
their decisions.

## Actionable Finding Resolution

Review selection and review resolution are separate contracts. The
`agent-review-architecture/v1` record selects topology and binds reviewers;
the additive `review-investigation-resolution/v1` packet represents one
actionable finding without turning the reviewer into a writer, approver, phase
owner, integration owner, or settlement owner.

The reusable resolution flow is:

```text
exact candidate + rubric + evidence
  -> read-only reviewer reproduces the problem
  -> reviewer records causal evidence, confidence, and unknowns
  -> reviewer compares bounded solution alternatives and tradeoffs
  -> reviewer recommends one option and acceptance tests
  -> solution-decision owner chooses, rejects, defers, or escalates
  -> exact candidate owner publishes a new immutable revision
  -> distinct independent revalidator checks that exact revision
  -> acceptance, phase transition, integration, and settlement owners act separately
```

This packet deliberately separates review-content state from runtime worker
state. A useful finding delivered before a valid `worker_done` may be retained
as a review observation when the lifecycle limitation and separate resource
settlement are explicit. It cannot be promoted to accepted completion from the
message content alone.

Every actionable finding includes exact candidate identity, observation and
expected behavior, reproducible evidence, root-cause confidence and unknowns,
affected scope, solution alternatives, one owner-bound recommendation,
acceptance tests, residual risks, correction fingerprint and independent
revalidation criteria. Repeated rejected fingerprints stop equivalent Task
creation and route to replan or HITL.

Correction revision 2 made the initial answers machine-checkable by
binding exact candidate/policy/evidence/rubric digests, unique output artifact
refs, per-reviewer correlation evidence and a shared correlation matrix,
quorum arithmetic and veto behavior, worker-backed capability evidence, queue
and concurrency capacity, fan-in timeout, bounded context requests, partial
completion and cost. The architecture record cannot self-assert a `validated`
status; independent acceptance remains a separate receipt.

Correction revision 3 additionally separates the canonical six-mode execution
mode from review topology, validates common-pattern compatibility, binds exact
observability contract digests, and requires canonical acceptance joins and the
common pattern metric bundle.

Correction revision 4 aligns the owner-directed runtime hold with the phase
state machine and enforces the full common review metric set, nonzero
worker-backed concurrency, and distinct acceptance/integration owners and
contracts.

Correction revision 5 gives every reviewer binding an exact, unique owner,
rejects reviewer identity aliases with candidate, acceptance, or integration
owners, rejects self-referential independence claims, and adds a negative
integrity-digest regression.

## Required Responsibility Handshake

```text
candidate owner freezes candidate + policy + evidence + rubric set
  -> review architecture owner selects the smallest viable pattern
  -> composition resolves reusable profiles or one validated dynamic gap
  -> runtime assigns exact read-only reviewers and correlation disclosures
  -> reviewers publish immutable lens-specific findings
  -> synthesis owner classifies all inputs and retains dissent
  -> candidate owner may publish a new immutable revision
  -> independent acceptance owner accepts/rejects one exact revision
  -> integration/governance/activation owners act only from their contracts
  -> runtime settles assignments, projections, artifacts, and resources
  -> observability joins pattern and cost to accepted outcomes
```

Every arrow is an evidence boundary. No preceding completion implies the next
decision.

## Operation And Observability Improvements

### Before activation

- require exact candidate and governing digests;
- record the simplest viable baseline and rejected architecture candidates;
- freeze lenses, rubrics, required evidence, prompt contracts, independence,
  correlation policy, aggregation, correction, invalidation, and stop rules;
- run shared-worktree and instruction admission for every material wave;
- apply review-queue backpressure before opening another review lane.

### During review

- record selected, activated, and completed as separate states;
- keep lens packets immutable and read-only;
- return missing evidence through a typed context request;
- preserve abstention, dissent, limitations, and unavailable evidence;
- stop the evaluator loop on the second identical fingerprint or its bounded
  revision limit.

### After review

- bind validation and acceptance to the exact reviewed candidate;
- record finding disposition by severity and lens without scoring individual
  agents;
- observe `coordination.review_queue_depth`,
  `coordination.fan_in_wait_seconds`,
  `quality.first_pass_validation_ratio`,
  `quality.acceptance_evidence_coverage_ratio`,
  `quality.rework_amplification_ratio`, accepted-output cycle time, and cost per
  accepted criterion;
- calibrate local finding-confirmation, dismissal, escape, disagreement,
  position/order sensitivity, and human-override measures before mapping them
  to common metrics;
- report partial joins and unknown external outcomes instead of estimating
  exact values;
- settle assignments, worktrees, artifacts, terminals, claims, and lifecycle
  projections before convergence.

## Knowledge Claims

| Claim ID                           | Origin                               | Epistemic kind | Normativity | Statement                                                                                                                                                                                   | Confidence | Source/input refs                                                                     |
| ---------------------------------- | ------------------------------------ | -------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| `claim:review:reuse-validator`     | repository inventory                 | fact           | normative   | Reusable review can remain within the existing `validator` responsibility when topology, output identity, write scope, and downstream authority remain separate.                            | high       | `source:project:responsibility`, `source:project:profiles`                            |
| `claim:review:simplest-pattern`    | project composition                  | procedure      | normative   | Selection starts with a deterministic gate, then adds one reviewer, independent lenses, bounded revision, or qualified assurance only when observable risk and evidence needs require them. | high       | `source:project:workflow-pattern`, `source:external:anthropic`, `source:external:adk` |
| `claim:review:independence`        | project and external composition     | inference      | normative   | Candidate ownership, read-only review, correlation disclosure, dissent preservation, and independent acceptance reduce role conflict but do not prove correctness.                          | high       | `source:project:responsibility`, `source:external:nist`, `source:external:judge-bias` |
| `claim:review:bounded-correction`  | project composition                  | procedure      | normative   | Evaluator feedback may cause a candidate owner to publish a new immutable revision, but unchanged fingerprints and configured round limits stop the loop.                                   | high       | `source:project:workflow-pattern`, `source:external:anthropic`                        |
| `claim:review:no-authority`        | owner contracts                      | fact           | normative   | Review findings, agreement, schema validity, and completion are report-only evidence and cannot imply acceptance, integration, risk approval, or activation.                                | high       | `source:project:responsibility`, `source:project:assurance`                           |
| `claim:review:outcome-observation` | project composition                  | procedure      | normative   | Review count and agent activity are insufficient; observation joins selected topology, finding disposition, rework, escapes, cost, accepted outcome, and resource settlement.               | high       | `source:project:observability`, `source:external:gdpval`                              |
| `claim:review:panel-exception`     | external research and project policy | inference      | advisory    | Debate or quorum should remain exceptional and baseline-tested because additional agents and agreement do not reliably establish better answers.                                            | medium     | `source:external:mad`, `source:external:judge-bias`                                   |

## Sources And Provenance

| Source ID                         | Source                                                                                                                                          | Relevant observation                                                                                                                                                          | Project use                                                                  | Limitation                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `source:project:responsibility`   | [Workflow, Loop, And Agent Responsibility Architecture](./workflow-loop-agent-responsibility-architecture.md)                                   | framework roles, project profiles, authority, and settlement remain distinct                                                                                                  | retain `validator` and exact downstream owners                               | candidate architecture; live adoption remains separate                       |
| `source:project:profiles`         | `artifacts/agents/**/agents/*.yaml` plus the authority map                                                                                      | reusable reviewer purposes and output identities are already specialized                                                                                                      | bind exact-purpose reusable profiles before dynamic synthesis                | file presence or mapping does not prove runtime activation                   |
| `source:project:workflow-pattern` | [Phase Workflow Composition Contract](../../../artifacts/workflows/spec/phase-workflow-composition/contract.md)                                 | registered pipeline, fan-out/fan-in, generator-validator, and expert-pool refs                                                                                                | express review topology through existing owners                              | composition validation is report-only                                        |
| `source:project:assurance`        | [Assurance And Control Transition Contract](../../../artifacts/agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md) | knowledge, eligibility, review, risk, installation, and observation are separate decisions                                                                                    | compose qualified assurance without authority collapse                       | does not select an ordinary review architecture                              |
| `source:project:observability`    | [Operational Observability Contract](../../../artifacts/agent-loop/observation/execution-supervision/operational-observability/contract.md)     | selection, activation, completion, acceptance, convergence, and cost need distinct evidence                                                                                   | observe outcomes without agent productivity scoring                          | common metrics need local labels and joins                                   |
| `source:external:openai-agents`   | [OpenAI Agents SDK orchestration](https://openai.github.io/openai-agents-python/multi_agent/)                                                   | manager-controlled agents-as-tools, handoffs, and code-driven orchestration have different control ownership                                                                  | keep review routing and final synthesis ownership explicit                   | SDK flow does not define Collab authority or settlement                      |
| `source:external:anthropic`       | [Anthropic: Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)                                         | parallel review separates considerations; evaluator-optimizer fits clear criteria and measurable iterative value; agent loops need environmental evidence and stop conditions | justify multi-lens and bounded evaluator modes                               | practice guidance does not prove reviewer independence or acceptance         |
| `source:external:adk`             | [Google ADK workflow agents](https://adk.dev/agents/workflow-agents/)                                                                           | workflow components own execution flow; sequential, parallel, loop, graph, and dynamic structures are distinct                                                                | reinforce Workflow ownership of topology rather than Agent profile ownership | framework names are translated to registered local patterns                  |
| `source:external:nist`            | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                     | roles, oversight, ongoing review, and independent review should be explicit and can mitigate internal bias/conflict                                                           | reinforce independence and periodic calibration                              | voluntary risk framework; not local runtime authority                        |
| `source:external:gdpval`          | [OpenAI GDPval methodology](https://openai.com/index/gdpval/)                                                                                   | expert blind review and detailed rubrics remain the reference while an automated grader is treated as experimental rather than a replacement                                  | require calibration and human/owner labels before stronger automation        | benchmark methodology does not establish project-specific thresholds         |
| `source:external:judge-bias`      | [Judging the Judges](https://arxiv.org/abs/2406.07791)                                                                                          | position bias varies by judge and task and needs explicit measurement                                                                                                         | add order-sensitivity calibration and avoid one-judge universality claims    | research benchmark behavior may not transfer unchanged to repository reviews |
| `source:external:mad`             | [Should we be going MAD?](https://proceedings.mlr.press/v235/smit24a.html)                                                                      | multi-agent debate did not reliably beat simpler strategies without sensitive tuning                                                                                          | keep debate/quorum exceptional and baseline-tested                           | evaluated tasks and protocols are not repository acceptance evidence         |

## Verification Record

- Decision: `revise`
- Verified by: `author migration pre-review; independent knowledge, privacy, and architecture review pending`
- Method: `source-table correlation, applicability and non-authority review, and structural publication fitness`
- Residual uncertainty: `existing architecture claims remain current under their prior publication status, while this modern Projection binding is an unaccepted migration candidate`

## Execution-context Boundary

A consumer context may select the exact candidate, rubric, reviewer purpose,
evidence refs, findings, dissent, limitations, and stop conditions. It must not
store raw prompts, private reasoning, transcripts, secrets, absolute local
paths, mutable runtime handles, or provider-private metadata. Availability or
retrieval of this page does not prove application, review acceptance, phase
transition, or settlement; `authorityEffect` remains `none`.

## Evaluation And Feedback

The report-only contract is useful when it rejects unsafe or incomplete review
plans without blocking compatible existing loops. Evaluate it against:

- low-risk deterministic-only cases;
- one-lens code or document review;
- multi-lens architecture/security/compatibility review;
- evaluator correction with changed and repeated fingerprints;
- missing or correlated assurance reviewers;
- candidate, rubric, prompt, catalog, policy, and assignment drift;
- disagreement, abstention, missing fan-in input, and partial observation joins;
- privacy, runtime recovery, and resource-settlement failures.

Promote only after representative pilots measure false positives, false
negatives, operator burden, cost, runtime parity, rollback, and settlement.

## Unknowns And Conflicts

- The repository has no accepted universal threshold for when one reviewer
  becomes a multi-lens review; the contract therefore records signals and
  owner policy rather than inventing a score.
- Model-family, prompt, source, harness, and dataset differences do not by
  themselves prove independence; material correlation remains explicit.
- Finding precision and escaped-defect measurement need accepted labels and a
  time window. Until those exist, the values are unknown rather than zero.
- Existing loops differ in how they name synthesis and acceptance. Adoption
  must map them without changing existing output identities.
- Runtime adapters do not yet prove complete accepted-outcome and cost joins
  for every loop; partial attribution must remain visible.

## Non-Authority Boundary

This page, the contract, schema validation, profile selection, model quality,
reviewer count, agreement, or a `worker_done` event grants no review
eligibility, acceptance, integration, governance, activation, or runtime
authority. Those remain with their exact owner contracts and live assignments.

## Relationships

- [Workflow, Loop, And Agent Responsibility Architecture](./workflow-loop-agent-responsibility-architecture.md)
- [Engineering Operating Model](../../architecture/engineering-operating-model.md)
- [Agent Workflow](../../operations/agent-workflow.md)
- [Agent Review Architecture Roadmap](../../plan/agent-operation/agent-review-architecture/00-roadmap.md)
- [Supplemental non-runtime readiness roadmap](../../plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md)
- [Six-Mode Offline Evaluation Contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/contract.md)

## Retrieval Cues

Retrieve for agent review architecture, validator selection, evaluator loop,
multi-lens review, review fan-in, reviewer independence, assurance chain,
LLM-as-judge calibration, review observability, or review settlement.

## Invalidation And Refresh

Refresh on any change to common pattern ids, validator responsibility,
authority modes, reviewer profiles, competence objectives, assurance contracts,
prompt contract, operational metric catalog, runtime artifact root, or
workflow-pattern observation schema. Re-run the inventory before quoting its
counts.

## Change History

- `2026-08-17`: initial reusable agent-review architecture comparison,
  inventory, gap analysis, and report-only adoption proposal.
- `2026-08-17`: corrected panel/quorum topology and strengthened immutable
  binding, independence, quorum, execution-capability and backpressure
  requirements in candidate revision 2.
- `2026-08-17`: separated execution and review modes and added cross-contract
  pattern, observability-digest, canonical-join, metric-bundle, and central
  fitness checks in candidate revision 3.
- `2026-08-17`: recorded the accepted Phase 10 contract baseline and added
  sanitized positive offline conformance scaffolding for every review mode;
  runtime calibration and control disposition remain held.
- `2026-08-17`: added the reusable investigation-and-resolution output
  contract and role-separated reviewer research, solution recommendation,
  candidate-owner correction, independent revalidation, and lifecycle
  settlement semantics.
- `2026-08-17`: selected the revision 5 repair for agent-review YAML ownership,
  exact fingerprint binding, protected role separation, actionable alternatives,
  justified-retention evidence, and complete status/action semantics.
