# Component Interoperability Rubric Contract

## Purpose

This package gives an engineering loop a reusable, provider-neutral way to
assess:

1. whether a component satisfies its own stable responsibility;
2. whether a producer and consumer interoperate across one typed relation;
3. whether the required components and relations compose into an acceptable
   scenario; and
4. whether the rubric definition/profile itself is ready for an RSI operation.

All outputs are report-only. A valid or favorable result grants no execution
mode, instruction admission, capability, authority, approval, acceptance,
migration, lifecycle transition, settlement, or external effect.

This contract, its rubric policy, schemas, examples, and Checker are the
canonical reusable owner of component-interoperability assessment semantics.
The evaluated Components remain owners of their own responsibilities and
algorithms; this assessment package does not become a high-level Component or
Composition.

## Package Contents

| Path                                                         | Responsibility                                                                                             |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `vocabularies/component-interoperability-rubric-policy.json` | closed component profiles, relation profiles, nine perspectives, RSI meta-criteria, and operation evidence |
| `schemas/component-interoperability-assessment.schema.json`  | closed machine-readable component, edge, perspective, and composition record                               |
| `schemas/rubric-rsi-review.schema.json`                      | closed machine-readable baseline, holdout, role separation, candidate, and RSI disposition record          |
| `scripts/check_component_interoperability_rubric.py`         | deterministic, read-only validation and derived disposition                                                |
| `scripts/build_current_examples.py`                          | exact-digest regeneration of the current static examples                                                   |
| `scripts/test_component_interoperability_rubric.py`          | positive, negative, non-compensation, spoofing, integrity, and role-separation regression tests            |
| `examples/current-loop-architecture-assessment.example.json` | current static architecture assessment                                                                     |
| `examples/current-rubric-rsi-review.example.json`            | current report-only rubric RSI review                                                                      |

The schemas describe shape. The checker additionally validates catalog
coverage, repository and catalog digests, producer/consumer direction,
evidence and limitation rules, scenario coverage, derived status,
non-compensatory composition, independent RSI roles, replay status, and
canonical integrity.

## When To Apply A Rubric

Use a rubric when the decision contains semantic fitness, several quality
attributes, incomplete evidence, failure adequacy, or contextual tradeoffs.
Do not replace an exact mechanism with a rubric:

| Decision need                                                | Mechanism                                     |
| ------------------------------------------------------------ | --------------------------------------------- |
| ID, revision, digest, schema, vocabulary, cardinality        | deterministic checker                         |
| transition, retry, timeout, checkpoint, recovery, settlement | state machine                                 |
| reachability, cycle, semantic consumer/dependency closure    | graph algorithm                               |
| provider/consumer structural compatibility                   | schema and contract tests                     |
| semantic responsibility, relation fitness, scenario adequacy | rubric                                        |
| cost or preference among already eligible candidates         | constrained optimizer                         |
| authority, acceptance, migration, residual risk              | named human/system owner outside this package |

Apply the component rubric after six-mode routing and exact inventory binding.
Apply the relation rubric after typed producer/consumer edges exist. Apply the
composition rubric only after required relation scenarios have been evaluated.
Apply the RSI meta-rubric after decisions can be joined to independently
labeled outcomes, corrections, and representative holdouts.

### Six-mode activation

Routing chooses the structural execution mode; it does not grant authority and
the rubric does not override the route. Activate only the profiles material to
the selected mode:

| Execution mode    | Primary component/edge rubric activation                                           | Required stop or escalation evidence                                                  |
| ----------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `communication`   | prompt contract, selected context, output/evidence boundary                        | missing objective, privacy conflict, or requested effect                              |
| `investigation`   | knowledge/reference, context projection, provenance, conflict and bias coverage    | source gap, material conflict, stale evidence, or insufficient disclosure depth       |
| `single_task`     | workflow slice, skill, checker, prompt-to-tool edge                                | uncertain target/effect, failed validation, or missing readback                       |
| `loop`            | workflow-to-loop, hook-to-loop, memory-to-context, checkpoint and convergence      | unbounded iteration, repeated fingerprint, missing recovery, or unsettled outcome     |
| `orchestration`   | agent architecture, agent profile, handoff/aggregation, dissent and owner recovery | correlated failure, unbounded fan-in, owner loss, or unresolved dissent               |
| `session_control` | memory namespace, checkpoint, handoff, resume, worktree and resource settlement    | ownership ambiguity, stale checkpoint, private-memory boundary, or unsettled resource |

User or team profiles are applied after common and mode profiles. They may
narrow scope or raise evidence floors, but cannot weaken their protected union.

## Evaluation Algorithm

```text
objective + revision + component inventory + relation inventory
  -> exact component profile coverage
  -> semantic component criteria
  -> typed relation profile and exact invariants
  -> semantic relation criteria and required failure scenarios
  -> nine non-averaged architecture perspectives
  -> non-compensatory composition gates
  -> accepted-outcome join
  -> report-only disposition
```

The result order is intentionally non-compensatory:

- an exact or mandatory failure produces `blocked`;
- a required unavailable, conflicting, partial, or not-applicable fact produces
  `require_context`;
- `eligible_report_only` requires every protected component and relation,
  every required scenario, and a complete accepted-outcome join; and
- operational cost or user preference is considered only after the protected
  eligible set is known.

## Current Architecture Assessment

The current example is a static repository assessment, not a runtime claim.
Its canonical disposition is `require_context`.

### Component view

| Component class     | Result                 | Current interpretation                                                                                             |
| ------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| workflow            | `eligible_report_only` | static responsibility, topology, handoff, validation, and migration evidence are represented                       |
| loop                | `require_context`      | checkpoint/recovery evidence is partial and accepted convergence/settlement evidence is unavailable                |
| agent profile       | `require_context`      | bounded role and authority-neutral language exist; portable runtime validation remains partial                     |
| agent architecture  | `require_context`      | role, handoff, aggregation, and dissent exist; runtime correlation and synthesis-owner recovery remain incomplete  |
| skill               | `require_context`      | trigger, input/output, and fallback exist; repeatability across consumers and providers remains partial            |
| hook                | `require_context`      | lifecycle matching and effect boundaries exist; idempotent receipt, timeout, and failure observations are partial  |
| memory operation    | `require_context`      | namespace, provenance, and privacy exist; correction, expiry, publication, and settlement replay remain partial    |
| dynamic blueprint   | `require_context`      | residual-gap and registered coverage exist; finite non-promotion, expiry, and fallback evidence remain partial     |
| prompt contract     | `require_context`      | objective/privacy boundaries exist; context/tool/output and evaluation/stop evidence remain partial                |
| knowledge reference | `eligible_report_only` | source, applicability, bias/limitation, freshness, and sanitization are explicitly represented                     |
| context projection  | `require_context`      | consumer/provenance boundaries exist; freshness/conflict and measured disclosure budget are incomplete             |
| tool adapter        | `require_context`      | capability/effect boundaries exist; idempotency, retry, receipt, and readback lack representative runtime evidence |
| contract checker    | `eligible_report_only` | closed shape, deterministic boundary, negative oracles, and version binding are implemented in this package        |
| rubric definition   | `require_context`      | purpose and protected gates exist; independently calibrated anchors and lifecycle outcome evidence are incomplete  |
| rubric profile      | `require_context`      | definition binding and protected union exist; consumer calibration and invalidation/migration remain incomplete    |

### Typed relation view

Only `checker -> workflow` is statically eligible in the current example. The
following relations remain `require_context` because static references do not
prove runtime acknowledgement, semantic preservation, uncertain-effect stop,
consumer calibration, or accepted outcomes:

- `workflow -> loop`;
- `agent architecture -> agent profile`;
- `agent profile -> prompt contract`;
- `skill -> tool adapter`;
- `hook -> loop`;
- `memory operation -> context projection`;
- `dynamic blueprint -> loop`;
- `knowledge reference -> context projection`;
- `context projection -> prompt contract`;
- `prompt contract -> tool adapter`;
- `rubric profile -> rubric definition`; and
- `rubric definition -> workflow`.

### Architecture perspectives

| Perspective              | Result      | Main open evidence                                                                                |
| ------------------------ | ----------- | ------------------------------------------------------------------------------------------------- |
| responsibility           | `partial`   | portable component validation and cross-owner handoff                                             |
| structural               | `supported` | exact schema, vocabulary, digest, and checker binding are present for the selected static slice   |
| semantic                 | `partial`   | information-loss, conflict, applicability, and consumer outcome evidence                          |
| behavioral               | `partial`   | runtime ordering, acknowledgement, retry, duplicate, timeout, and recovery receipts               |
| authority/effect         | `partial`   | precheck-to-effect-to-readback continuity and uncertain-effect stop                               |
| lifecycle/recovery       | `partial`   | checkpoint, owner recovery, migration, rollback, and settlement replay                            |
| observability/provenance | `partial`   | end-to-end correlation and accepted-outcome/correction join                                       |
| operational              | `partial`   | representative latency, throughput, backpressure, context budget, and cost                        |
| evolution                | `partial`   | independent historical labels, temporal/family/failure holdouts, migration, and rollback outcomes |

No scalar average is emitted. Structural support therefore cannot hide the
eight partial perspectives.

## Rubric RSI

Treat the rubric as a versioned reusable artifact with its own owner,
population, baseline, evidence, migration, rollback, and correction history.
The current RSI example evaluates all thirteen meta-criteria but remains
`require_context` because false-allow, false-block, abstention, disagreement,
drift, latency, cost, and accepted-outcome metrics are not yet available; the
corpus is not independently labeled; and temporal, component-family, and
relation-failure holdouts are incomplete.

For a material rubric change, freeze the rubric/profile/evaluator/corpus and
workload digests, then require distinct candidate-author, independent-validator,
decision-owner, and effect-owner identities. Replay before promotion. Canary
after approval. Preserve migration and rollback. Join later corrections to the
original decision. The changed rubric cannot validate or promote itself.

User or team profiles may narrow applicability, activate extra criteria, or
raise evidence floors. They may not weaken protected requirements, infer
identity-wide preferences from one interaction, or silently override safety,
privacy, authority, or acceptance boundaries.

## Validation

From the repository root:

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/scripts/build_current_examples.py

python3 artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/scripts/test_component_interoperability_rubric.py

python3 artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/scripts/check_component_interoperability_rubric.py \
  artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/examples/current-loop-architecture-assessment.example.json

python3 artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/scripts/check_component_interoperability_rubric.py \
  artifacts/agent-loop/assessment/engineering-evaluation/component-interoperability/examples/current-rubric-rsi-review.example.json
```

Regeneration updates bindings to the exact current architecture and catalog
bytes. A changed bound file intentionally makes a stale example fail.

## Promotion Boundary And Successors

This bounded phase adds no runtime adapter and changes no existing common
catalog or registry. Promote only after representative positive, negative,
edge, adversarial, stale, duplicate, missing, conflict, recovery, migration,
rollback, correction, and drift cases are joined to independently accepted
outcomes.

Required successors are:

1. register this package through the repository's normal digest-bearing
   registry migration after the shared checkout settles;
2. collect typed runtime edge receipts and accepted-outcome joins without
   treating send success as acceptance or settlement;
3. build an independently labeled historical corpus plus temporal,
   component-family, and relation-failure holdouts;
4. calibrate false allow/block, abstention, disagreement, drift, latency, cost,
   and coverage by component and relation family;
5. add the six locally modeled component classes to the generic artifact-RSI
   catalog only through an explicit compatibility migration; and
6. perform shadow evaluation before any enforcement or automated RSI effect.

## Related Guidance

- [Component Responsibility, Interoperability, And Rubric RSI Evidence](research-evidence.md)
- [Bounded Report-Only Foundation](../../../../../docs/plan/loop-architecture/component-interoperability-rubric/bounded-report-only-foundation.md)
