# Engineering Operating Model

**Primary semantic owner for engineering decision support.** Reviewed 2026-08-11.
This model does not change module ownership, runtime authority, compliance
posture, deployment responsibility, or acceptance authority.

## EOM-vision

**For** Collab engineers, reviewers, maintainers, and the stakeholders who
accept bounded changes, **who** need to evolve a reorganizing system without
losing domain meaning, evidence, or recovery options, **Collab engineering is**
a DDD-style decision-support capability **that** frames work in bounded-context
language, selects evidence-backed designs, and routes delivery through existing
authorities. **Unlike** a universal scorecard, provider ranking, or autonomous
approval mechanism, **it** makes beneficiaries, problem, capability boundary,
value, differentiator, and refusal explicit: it refuses to invent authority,
thresholds, compliance, runtime state, or acceptance from activity signals.

### Relationship to DDD's Domain Vision Statement

DDD's Domain Vision Statement is a short, revisable description of the Core
Domain, its differentiating value, and the interests it serves. The paragraph
above is an engineering-facing vision for decision support; it does not replace
a product Domain Vision Statement for Collab's Core Domain. When product/domain
owners select such a statement, it supplies the value direction and this model
must translate—not redefine—that direction into engineering characteristics,
evidence, combinations, tradeoffs, and stop rules.

| Surface                                                                      | Primary question                                                  | Owns                                                                                                   | Does not own                                                      |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| selected product Domain Vision Statement                                     | Why is the Core Domain valuable and differentiating, and to whom? | concise Core Domain purpose, value proposition, beneficiary interests, and revisions from insight      | engineering mechanics, live work state, or delivery acceptance    |
| this Engineering Operating Model                                             | How should engineering protect and deliver that value?            | quality priorities, capability boundaries, combinations, tradeoffs, evidence, and decision rules       | product value authority, runtime coordination, or self-acceptance |
| [`artifacts/loop-architecture`](../../artifacts/loop-architecture/README.md) | How does authorized work execute, converge, recover, and settle?  | provider-neutral work, authority, worktree, contribution, delivery, recovery, and settlement contracts | stakeholder value priority, architecture scoring, or acceptance   |

Fitness checks may verify that these responsibilities remain represented, but
they do not promote a vision, preference, observation, or runtime receipt into
decision or acceptance authority.

### Engineering goals

1. Preserve user intent, domain language, invariants, and public contracts.
2. Produce correct, independently validated, and reviewable outcomes.
3. Keep changes bounded, reversible, resumable, and recoverable.
4. Maintain consistency across plan, runtime, contribution, delivery, and effect views.
5. Isolate providers, SDKs, transports, storage, and UI behind ports/adapters.
6. Enable humans and agents to understand ownership, authority, evidence, and next action.
7. Improve flow, cost, and automation only against accepted outcomes and guard metrics.
8. Convert repeated failures or ambiguity into better documentation, checks, contracts, or skills.

### Non-goals

1. No individual productivity ranking.
2. No maximizing Task/commit/token counts.
3. No hidden self-approval.
4. No provider coupling.
5. No premature hard-gating of unproven signals.

This also excludes universal architecture scoring, assumed stakeholder priorities,
new runtime or acceptance authority, and claims of ISO, SSDF, SRE, DORA, or
SPACE conformance.

## EOM-authority-and-boundary

Engineering decides and validates source design; work operation coordinates Run,
Task, Dispatch, assignment, worktree, contribution, and settlement. A GitHub
issue is a work-item adapter record, not live execution state; a worker is not
an agent profile; and a contribution is not automatic integration. Use the
[ubiquitous language](../../artifacts/loop-architecture/core/ubiquitous-language-governance.md),
[work-item governance](../../artifacts/loop-architecture/core/github-work-item-governance.md),
[worktree lifecycle](../../artifacts/loop-architecture/core/worktree-lifecycle-governance.md),
[contribution governance](../../artifacts/loop-architecture/core/semantic-contribution-integration-governance.md),
and [source-control governance](../../artifacts/loop-architecture/core/source-control-governance.md)
for their respective authorities.

## EOM-lifecycle-hook-model

Engineering lifecycle hooks express repeatable evidence checkpoints around a
bounded operation. `PreHook` and `PostHook` are timing roles, not new authority
classes and not synonyms for provider command hooks.

| Role       | Runs against                                                      | May produce                                                                                        | Must not claim                                                                                                  |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `PreHook`  | an operation that has not crossed its declared lifecycle boundary | bounded context, readiness/policy result, continue/hold/stop/HITL recommendation, input digest     | rollback, post-effect settlement, or authority not present in the operation                                     |
| `PostHook` | an operation receipt and canonical read-back after the boundary   | validation, reconciliation, successor fence, recovery/HITL recommendation, output/read-back digest | that the earlier effect was prevented, rewritten, rolled back, integrated, or activated without owning evidence |

Every project binding names the lifecycle boundary, trigger, handler/protocol,
owner, order, input and output contracts, timeout, failure policy, side-effect
policy, idempotency keys, authority mode, and receipt type. Existing protocols
under `artifacts/loop-architecture/hooks/**` retain their semantic identity;
the binding selects whether and where one is used as a PreHook or PostHook.

The provider-neutral contract belongs to
[Harness PreHook/PostHook Contract](../../artifacts/loop-architecture/package/harness-engineering/references/harness-pre-post-hook-contract.md).
Codex, Claude, middleware, CI, and future runtimes require separate adapters
that prove trust, event mapping, handler capability, failure semantics,
observability, and rollback before activation. The default project control
strength is report-only.

## EOM-tier-rule

Resolve a decision by the following tiers; a lower tier cannot silently override
a higher tier. Tiering is a decision rule, not equal weight inside a tier.

| Tier   | Prescribed concern                                                                                                                                                                                                                                                                                                  | Intra-tier weighting and evidence default                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Tier 0 | authorized action and least privilege; safety, privacy, and secret/data protection; semantic correctness and domain invariant preservation; integrity of canonical history and evidence; recoverability for destructive, external, or hard-to-reverse effects                                                       | A Tier 0 violation blocks or requires explicit HITL/policy authority; efficiency never compensates.                  |
| Tier 1 | state convergence across intent, execution, contribution, delivery, and runtime effect; reliability, idempotency, deterministic validation, and reproducibility; compatibility and controlled migration; ownership clarity, isolation, and bounded failure; reversibility, resumability, and operational settlement | For incomplete/contradictory evidence, prefer containment, reconciliation, and recoverable progress over throughput. |
| Tier 2 | domain purity and architectural fitness; maintainability, cohesion, and low connascence; testability and independent reviewability; observability, traceability, and explainability; portability, evolvability, interoperability, and replaceable adapters; operability and understandable documentation            | Compare material characteristics with scenario evidence; record `unavailable` evidence rather than infer it.         |
| Tier 3 | feedback speed, delivery lead time, concurrency, and scalability; automation and bounded autonomy; token/tool/cost efficiency per accepted outcome; developer experience and cognitive-load reduction                                                                                                               | Tier 3 only while Tier 0/1 hold and Tier 2 guard metrics do not regress beyond accepted budget.                      |

## EOM-current-focus

During the current project-structure reorganization, the tier order remains the
decision rule while the following characteristics receive explicit attention:

1. **Tier 0 floor — semantic correctness and evidence integrity.** Preserve
   domain language, invariants, public intent, authority, and canonical evidence;
   no throughput gain compensates for losing them.
2. **Tier 1 dominant focus — convergence, ownership, recoverability, and
   compatibility.** Keep plan, worktree, contribution, Git delivery, and effect
   state reconcilable; make every changed surface owned, resumable, and safely
   migratable.
3. **Tier 2 guard — domain purity, reviewability, and operational legibility.**
   Preserve domain/application dependency direction, independent validation,
   and enough traceability to diagnose and settle work without importing
   provider concerns into the model.
4. **Tier 3 constrained optimization — feedback speed, concurrency, and cost.**
   Optimize them only inside the safe set left by Tiers 0–2, using accepted
   outcomes rather than activity volume as the denominator.

For work execution, the default expression of this focus is a task-root
worktree with one serialized writer, concurrent readers, validation after claim
release, and integration after acceptance. Use a delegated child only for the
closed isolation/recovery reasons and bottom-up settlement defined by
[worktree lifecycle governance](../../artifacts/loop-architecture/core/worktree-lifecycle-governance.md),
the [shared-worktree coordination contract](../../artifacts/loop-architecture/package/shared-worktree-coordination-contract.md),
and [branch-operation governance](../../artifacts/loop-architecture/core/branch-operation-governance.md).

## EOM-capabilities

| Capability            | Inputs                                                                                                    | Outputs/evidence                                                                                                                 | Owner/authority                                                      | Collaboration points                                        | Failure/stop behavior                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Discover and frame    | current source truth, context, constraints, unknowns, affected boundaries, stop conditions                | bounded problem, beneficiaries, constraints, unknowns, affected-boundary record, and stop evidence                               | engineering owner frames; work operation binds live work             | stakeholders, work-item and module owners                   | stop on absent source truth, scope, owner, authority, or stop evidence           |
| Model and decide      | domain concepts, architecture options, strengthened/weakened characteristics, accepted decisions          | context map; option comparison; characteristics strengthened and weakened; accepted decision evidence                            | authorized decider accepts material tradeoff                         | domain owner, consumers, reviewers                          | stop on Tier 0 conflict or contradictory ownership                               |
| Plan and coordinate   | bounded slices, ownership, dependencies, validation ladders, worktree/semantic claims, change propagation | ordered bounded slice, ownership/dependency record, validation ladder, worktree/semantic claim, and change-propagation evidence  | planning owner; work operation owns live coordination                | contributors, validators, integration owner                 | stop on overlapping write claim, stale target, or unsettled worktree             |
| Implement and migrate | smallest owned surface, behavior, compatibility, dependency direction                                     | source change proving smallest owned surface, behavior, compatibility, dependency direction, and migration/rollback route        | engineering owner implements within accepted scope                   | consumers, adapter and composition owners                   | stop on a concrete adapter in domain/application or an unapproved break          |
| Validate and review   | requirements, invariants, architecture, safety, regression risk independently where required              | independent requirements, invariant, architecture, safety, and regression-risk validation/review evidence                        | validator/reviewer independently checks; acceptance remains separate | owner, consumers, security/privacy reviewer when applicable | stop on failed, missing, stale, or unverifiable evidence                         |
| Integrate and deliver | semantic contributions, exact Git facts, provider work items, checks, settlement, no inferred authority   | semantic contribution record, exact Git facts, provider work-item evidence, checks, settlement, and separate acceptance evidence | integration owner accepts separately                                 | contributor, target owner, release process                  | stop on target drift, failed check, missing settlement, or inferred authority    |
| Operate and observe   | facts, traces, metrics, signals, decisions; unknown≠zero; activity≠value                                  | facts → traces → metrics → signals → decisions evidence, with `unavailable` for unknown                                          | service/operation owner selects operational use                      | observability and privacy owners                            | stop on missing joins, sensitive labels, assumed threshold, or activity-as-value |
| Recover and learn     | checkpoint, resume, rollback, replan, repeated fingerprints, accepted guidance                            | checkpoint/resume/rollback/replan record; closed repeated fingerprint; promotion evidence only for repeated accepted guidance    | recovery/review owner chooses follow-up                              | affected owners and validators                              | stop when recovery authority, evidence, or safe route is absent                  |

## EOM-quality-crosswalk

ISO/IEC 25010:2023 is a nine-characteristic exploration checklist, not a
prescribed Collab metric set or conformance claim. Select only material
qualities through QAW.

| ISO/IEC 25010:2023 characteristic | Collab crosswalk or disposition                          |
| --------------------------------- | -------------------------------------------------------- |
| functional suitability            | requirement and invariant coverage                       |
| performance efficiency            | selected journey evidence only; no threshold is implied  |
| compatibility                     | public contracts and controlled migration                |
| interaction capability            | affected consumers and UI/adapters where material        |
| reliability                       | convergence, idempotency, retry, and recovery            |
| security                          | existing security ownership and SSDF vocabulary          |
| maintainability                   | cohesion, low connascence, and reviewability             |
| flexibility                       | evolvability, interoperability, and replaceable adapters |
| safety                            | Tier 0 protected effects and recoverability              |

Existing operational families—progress, delivery, quality, cost_efficiency,
coordination, recovery—remain governed by
[operational-observability governance](../../artifacts/loop-architecture/core/operational-observability-governance.md);
its `authorityEffect: none` remains intact.

SRE and DORA do not invent thresholds before #60 trustworthy populations and
joins. SRE applies only after a service owner selects a user journey, indicator,
window, target, and response policy. DORA is only application/service delivery
evidence with complete joins, never a person, model, provider, Task, token, or
cross-service ranking. SSDF coverage is checked without duplicating security
ownership; SSDF supplies secure-development vocabulary, does not replace threat
modeling or security assessment, and proves no compliance. SPACE is
multidimensional with no rankings: a balanced qualitative guardrail, not
workforce surveillance or a required survey. Agent-harness observations are
contextual, not universal: lifecycle, coordination, recovery, and
instrumentation evidence only—not a productivity measure.

## EOM-combinations-and-conflicts

### Beneficial combinations

| Combination                                                                      | Emergent value                                                 |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| bounded autonomy + explicit authority + independent validation                   | safe delegation without self-approval                          |
| domain purity + portability + testability                                        | provider-independent business behavior that is cheap to verify |
| observability + traceability + recovery                                          | diagnosable and resumable operation rather than opaque retry   |
| isolation + ownership clarity + semantic reconciliation                          | useful parallelism with controlled fan-in                      |
| consistency + idempotency + immutable receipts                                   | retry-safe convergence across tools and providers              |
| compatibility + evolvability + bounded migration                                 | change without silent consumer breakage                        |
| maintainability + small slices + fast focused checks                             | short feedback loops with limited regression radius            |
| privacy + content-free correlation + bounded metrics                             | learning without sensitive reasoning/source payloads           |
| cost efficiency + accepted-outcome denominator + guard metrics                   | cheaper delivery without low-quality activity                  |
| task-root co-location + one serialized writer + independent validation           | low-handoff collaboration without concurrent mutation          |
| delegated child isolation + bottom-up integration + root-only delivery           | scalable decomposition without uncontrolled PR fan-out         |
| separate worktree/Git/Task/semantic lineage + immutable checkpoints + settlement | recoverable orchestration without conflating authorities       |

### Tradeoffs

| Conflict pair                                                                    | Default                                             | Permitted exception                                 | Required evidence                                                                    | Stop/escalation                                 |
| -------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------- |
| delivery speed vs stability and validation depth                                 | stability and validation depth                      | authorized bounded slice                            | validation depth, recovery route, and effect evidence                                | stop/escalate when evidence is absent           |
| agent autonomy vs human/policy control                                           | human/policy control                                | explicit authority-bounded autonomy                 | authority, validation, and expiry                                                    | stop/escalate absent authority                  |
| parallelism vs ownership and state consistency                                   | ownership and state consistency                     | isolated, reconciled parallel work                  | ownership, semantic claim, and reconciliation evidence                               | stop/escalate overlap or divergence             |
| flexibility/local optimization vs standards and cross-module coherence           | standards and cross-module coherence                | accepted bounded local variation                    | governing revision and affected-module evidence                                      | stop/escalate unilateral drift                  |
| observability/debuggability vs privacy and cardinality                           | privacy and cardinality boundaries                  | approved minimum diagnostic collection              | data classification, cardinality, and review                                         | stop/escalate sensitive or unbounded labels     |
| innovation/evolvability vs compatibility and migration cost                      | compatibility and migration cost                    | accepted controlled migration                       | consumers, migration, and rollback evidence                                          | stop/escalate unapproved breakage               |
| strong enforcement vs report-only learning and false-positive risk               | report-only learning                                | promotion after repeated accepted guidance/evidence | repeated evidence, false-positive review, and authority                              | stop/escalate premature hard gate               |
| reuse/abstraction vs local clarity and premature generalization                  | local clarity                                       | demonstrated repeated stable need                   | use sites, maintenance burden, and review                                            | stop/escalate premature generalization          |
| resilience/retry vs duplicate effects and stale work                             | duplicate-effect and stale-work protection          | idempotent recoverable retry                        | identity, immutable receipts, and settlement evidence                                | stop/escalate non-idempotent or stale effect    |
| cost/latency optimization vs correctness, evidence coverage, and maintainability | correctness, evidence coverage, and maintainability | accepted bounded optimization                       | guard metrics, validation, and maintenance evidence                                  | stop/escalate regressions or missing evidence   |
| task-root reuse vs delegated child isolation                                     | task root with one serialized writer                | a closed isolation/recovery reason                  | exact selector/receipt, ownership, checkpoint/digest, selected base, and actual HEAD | stop/escalate unknown ownership or any mismatch |

## EOM-decision-protocol

Use this exact five-step order:

1. **D-01** reject unauthorized, unsafe, privacy-breaking, corrupting, or non-recoverable options.
2. **D-02** preserve accepted intent, domain invariants, public contracts, and exact governing revisions.
3. **D-03** prefer convergent, idempotent, recoverable, and independently verifiable options.
4. **D-04** minimize long-term coupling and maintenance burden.
5. **D-05** optimize feedback time, concurrency, and cost within the remaining safe set.

A complete architecture-decision template is:

```text
Decision ID/title and date:
Context and decision owner:
Options:
Tier 0 checks:
Characteristics strengthened and weakened:
Affected boundaries and semantic conflict domains:
Evidence quality and unknowns:
Compatibility/migration impact:
Validation and guard metrics:
Rollback/expiry:
Accepted decision and invalidation conditions:
```

## EOM-lenses-and-checks

### Exploration

1. Which source is authoritative and at what revision?
2. Which domain language, invariants, public surfaces, and consumers are affected?
3. Which states or providers could diverge?
4. What is unknown, inferred, unavailable, or stale?
5. Which action is external, destructive, irreversible, or authority-sensitive?
6. What can be tested report-only before enforcement?
7. What evidence would falsify the preferred option?

### Review

1. Is requirement and invariant coverage complete?
2. Does layer/dependency/public-surface conformance hold?
3. Does state convergence, idempotency, retry, and recovery behavior hold?
4. What is the compatibility and migration impact?
5. Does observability respect privacy/cardinality boundaries?
6. Are operational ownership, settlement, and rollback established?
7. Does the characteristic tradeoff record state residual risk?
8. Does a repeated issue lead to a fitness rule, package reference, skill, or runbook improvement?

These questions are decision support, not compliance, acceptance, or runtime authority.

| Lens and retained question                                                                                                   | Existing profile/skill                         | Evidence                                         | Commands                                                                |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------- |
| Domain meaning: What beneficiary problem, ubiquitous language, bounded context, and invariant are changed?                   | engineering source-evidence and quality roles  | context map, source, invariant, decision         | `node governance/ddd/context-map-fitness.mjs`                           |
| Boundary placement: Is it domain, application, adapter, or composition, and does dependency direction remain valid?          | module operating model                         | module map, import surface                       | `node governance/hexagonal-architecture/hexagonal-fitness.mjs`          |
| Public contract: Which consumers, subpaths, compatibility, and migration route are affected?                                 | public-surface review                          | exports, consumer and migration evidence         | `node governance/public-surfaces/package-export-surface-fitness.mjs`    |
| Authority/safety: Who may decide or perform the effect, and what must fail closed?                                           | existing work-operation authority routes       | authority, policy, secret/privacy classification | `node governance/governance-fitness.mjs`                                |
| Recovery: What is reversible, destructive, external, or hard to reverse, and how is it recovered?                            | worktree lifecycle and contribution governance | settlement, rollback, recovery trace             | `node artifacts/loop-architecture/scripts/check_loop_architecture.py`   |
| Evidence quality: Is primary evidence direct, current, sufficient, and limited in applicability?                             | engineering source-evidence role               | source/disposition table and validation receipt  | `node governance/documentation/engineering-operating-model-fitness.mjs` |
| Operational learning: What selected journey, limitation, and observation can be learned without ranking people or providers? | operational-observability governance           | bounded observation and limitation               | `node governance/documentation/engineering-operating-model-fitness.mjs` |

These lenses route to existing profiles, skills, contracts, and authorities;
they introduce no role, runtime state, hard gate, or threshold.

## EOM-utility-tree

The stakeholder/business goal is trustworthy, evolvable Collab delivery and
runtime operation. QAW participants prioritize candidate leaves; scenario
priorities and response measures are **stakeholder decision pending**. ATAM
records sensitivity points, tradeoffs, risks, and non-risks rather than a score.

```text
Stakeholder/business goal: trustworthy, evolvable Collab delivery and runtime operation
├─ Tier 0: authority integrity → least-privilege protected effects
├─ Tier 0: semantic correctness → preserve bounded-context invariants
├─ Tier 0: recoverability → fence destructive/external/hard-to-reverse effects
├─ Tier 1: stability/consistency → compatible public and canonical evidence routes
├─ Tier 2: sustainable engineering quality → testable, observable, maintainable boundaries
└─ Tier 3: sustainable flow → modify, validate, observe, and learn without ranking claims
```

| Scenario                   | Goal                                   | Tier/characteristics                               | Source                        | Stimulus                                                      | Artifact                        | Environment                             | Response                                                | Response measure             | Sensitivity                       | Tradeoff                                                           | Failure/containment                        | Evidence                                      | Owner/authority                                  | Validation                                       | Review/expiry                                       | Stop condition                                               |
| -------------------------- | -------------------------------------- | -------------------------------------------------- | ----------------------------- | ------------------------------------------------------------- | ------------------------------- | --------------------------------------- | ------------------------------------------------------- | ---------------------------- | --------------------------------- | ------------------------------------------------------------------ | ------------------------------------------ | --------------------------------------------- | ------------------------------------------------ | ------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------ |
| QA-01 Authority integrity  | prevent unauthorized effect            | Tier 0: authority integrity, safety                | protected-effect request      | mutation lacks current positive authority                     | source and decision route       | retry or handoff                        | no effect; record decision/recovery route               | stakeholder decision pending | authority freshness               | autonomy vs human/policy control                                   | contain by failing closed                  | authority, policy, execution, validation refs | existing authorized decider; acceptance separate | negative integration test and independent review | review on governing revision; expiry with authority | absent/conflicting authority                                 |
| QA-02 Semantic correctness | preserve domain language and invariant | Tier 0/2: semantic correctness, domain purity      | bounded-context change        | proposed adapter import or invariant violation                | domain/application boundary     | implementation review                   | reject placement and return to owning layer             | stakeholder decision pending | invariant or dependency direction | innovation/evolvability vs compatibility and migration cost        | contain by routing to owning layer         | module map, import evidence, invariant        | engineering owner; domain owner collaborates     | DDD and hexagonal fitness                        | review on boundary change; expiry with decision     | concrete adapter in domain/application or invariant conflict |
| QA-03 Recoverability       | prevent stale or duplicate effect      | Tier 0/1: recoverability, convergence, idempotency | lifecycle settlement event    | duplicate or delayed worker completion                        | Task–Dispatch settlement record | original Dispatch settled or superseded | associate only current identity; fence stale completion | stakeholder decision pending | identity and receipt immutability | resilience/retry vs duplicate effects and stale work               | contain with identity fence and settlement | recovery trace and settlement receipt         | recovery owner; integration acceptance separate  | deterministic replay/settlement fixture          | review after recovery; expiry with settlement       | missing recovery route or identity evidence                  |
| QA-04 Decision safety      | retain honest observation              | Tier 2/3: evidence quality, bounded flow           | delivery/cycle metric request | required revision, validation, or cross-system join is absent | bounded observation             | report-only export                      | emit `unavailable` with limitation and follow-up        | stakeholder decision pending | join completeness                 | strong enforcement vs report-only learning and false-positive risk | contain as report-only                     | source and decision refs                      | service/operation owner selects use              | snapshot/checker fixture                         | review when evidence changes; no implied expiry     | assumed metric, threshold, or ranking claim                  |

## EOM-rubric-composition-boundary

Engineering rubrics make the utility tree operational without turning quality
language into authority. The EOM supplies Tier ordering, quality lenses,
scenario framing, and tradeoff questions. A selected rubric profile supplies
the bounded decision, applicable component responsibility, criteria, evidence,
anchors, stop conditions, owner, and validity window. Stakeholder-owned response
measures and weights remain decision pending until explicitly selected.

Rubrics use four criterion kinds: mandatory, qualifying, comparative, and
observational. Mandatory failures, unavailable evidence, and material conflicts
remain visible and cannot be compensated by a total or average. Comparative
values may rank already eligible alternatives, while observations inform later
learning only. Each assessment therefore records facts, inference,
counterevidence, alternatives, limitations, exact rubric/profile digests, and a
closed disposition rather than a universal quality score.

Keep these decisions separate:

1. whether a follow-up loop is necessary;
2. which loop, if any, is eligible for separate selection;
3. whether an existing workflow, loop, agent profile, agent architecture,
   skill, hook, contract/checker, knowledge/reference, or dynamic blueprint
   should be reused, composed, improved, retained task-specific, or considered
   for retirement;
4. whether one immutable candidate passes deterministic and independent
   validation; and
5. whether an authorized owner later accepts, promotes, activates, or schedules
   anything.

AI may classify cited evidence and explain a proposed disposition. Deterministic
checks own schema, closed vocabulary, digest, freshness, applicability, and
hard-gate validation. Humans or existing policy authorities own material
thresholds, residual-risk acceptance, exceptions, and promotion. Prompt bodies,
transcripts, private reasoning, secrets, and runtime handles stay outside the
tracked rubric artifact.

The reusable rubric model, research basis, component criteria, and adversarial
evaluation requirements are maintained in
[Engineering Decision Rubrics And Reuse Evaluation](../../artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md).
Its report-only implementation plan is
[Engineering Decision Rubric Governance](../plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md).
The current report-only contract candidate is
[Engineering Decision Rubric Contract](../../artifacts/loop-architecture/package/engineering-decision-rubric-contract/README.md);
its passing deterministic examples do not replace independent validation or
adoption.

## EOM-evidence-route

Route **prose → primary source/evidence → decision → fitness/validation →
feedback**. The model states intent; source and immutable evidence constrain it;
an authorized decision selects a bounded change; fitness and focused validation
test structural claims; feedback becomes a limited observation or experiment.
Missing evidence, failed validation, stale target, conflict, or absent authority
stops the route and escalates to the owning decision path.

## Promotion boundary

Report-only signals and experiments do not become hard enforcement. Promotion
is only after repeated accepted guidance/evidence and through an existing
authority; no authority is inferred from a signal, experiment, or checker.
Lifecycle-hook promotion additionally requires an exact provider adapter,
positive and negative fixtures, timeout/error behavior, idempotency,
observability, a rollback route, and a digest-bound authority decision.

## Stop conditions

Stop and route to the owning decision path for unresolved ownership/source
truth; unproven module/runtime responsibility; duplicate/contradict loop
vocabulary; a brittle prose-wide hard gate; runtime/provider/API/deployment/
secret/destructive expansion; or related issue contract/base drift.

## EOM-references

| Primary source                                                                                                                    | Edition/version or publication identity         | Reviewed   | Collab mapping                                               | Applicability limitation/disposition                                               |
| --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| [Eric Evans, Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf) | 2015 reference; Domain Vision Statement pattern | 2026-08-11 | product-vision and engineering-model responsibility boundary | guides Core Domain value direction; does not grant runtime or acceptance authority |
| [ISO/IEC 25010](https://www.iso.org/standard/78176.html)                                                                          | ISO/IEC 25010:2023                              | 2026-08-11 | quality exploration checklist and QAW candidates             | not a prescribed metric set or conformance claim                                   |
| [SEI Quality Attribute Workshop collection](https://www.sei.cmu.edu/library/quality-attribute-workshop-collection/)               | SEI library collection                          | 2026-08-11 | scenario framing and stakeholder prioritization              | priorities/thresholds are stakeholder decision pending                             |
| [SEI ATAM technical report](https://www.sei.cmu.edu/documents/1980/2001_004_001_13835.pdf)                                        | CMU/SEI-2001-TR-004                             | 2026-08-11 | tradeoff, sensitivity, risk, and non-risk analysis           | no architecture score or acceptance authority                                      |
| [NIST SSDF](https://doi.org/10.6028/NIST.SP.800-218)                                                                              | NIST SP 800-218 Rev. 1.1                        | 2026-08-11 | secure-development vocabulary                                | does not replace threat modeling, assessment, or prove compliance                  |
| [Google SRE SLO guidance](https://sre.google/sre-book/service-level-objectives/)                                                  | Site Reliability Engineering book, SLO chapter  | 2026-08-11 | selected service journey/indicator discussion                | applies only after service owner selects journey, window, target, and response     |
| [DORA metrics](https://dora.dev/guides/dora-metrics/)                                                                             | DORA guide                                      | 2026-08-11 | application/service delivery evidence                        | complete joins only; never person/model/provider/Task ranking                      |
| [SPACE framework](https://dl.acm.org/doi/10.1145/3454124.3454127)                                                                 | ACM Queue/CHI 2021 publication                  | 2026-08-11 | balanced qualitative guardrail                               | not workforce surveillance or a required survey                                    |

Durable support references remain the linked repository contracts above. No
mutable Run, temporary directory, or run-local evidence reference is durable
authority.
