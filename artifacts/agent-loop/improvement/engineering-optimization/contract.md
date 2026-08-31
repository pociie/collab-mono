# Engineering Optimization Contract

## Purpose

`engineering-optimization/v1` is the provider-neutral, report-only contract
for multi-objective engineering comparison inside an accepted objective and
authority envelope. It keeps eligibility, candidate performance, contextual
pilot preference, preference-evidence strength, robustness, experiments, and
accepted outcomes separately typed.

## Package Layout

```text
engineering-optimization-contract/
  README.md
  vocabularies/engineering-optimization-criterion-policy.json
  vocabularies/artifact-governance-baseline-source.json
  fixtures/personalization-calibration-fixtures.json
  fixtures/artifact-governance-finding-delta-fixtures.json
  fixtures/checker-execution-model-fixtures.json
  schemas/engineering-optimization.schema.json
  schemas/artifact-governance-baseline.schema.json
  schemas/checker-execution-model.schema.json
  schemas/artifact-governance-optimization-profile.schema.json
  examples/engineering-optimization.example.json
  examples/artifact-governance-baseline.example.json
  examples/checker-execution-model.phase-55.example.json
  examples/artifact-governance-optimization-profile.example.json
  vocabularies/checker-execution-source-policy.json
  vocabularies/formatter-identity.json
  scripts/check_engineering_optimization.cjs
  scripts/check_artifact_governance_baseline.cjs
  scripts/collect_artifact_governance_baseline.cjs
  scripts/measure_artifact_governance_checks.cjs
  scripts/shared_checker_execution_model.cjs
  scripts/render_prettier_json.cjs
  scripts/generate_checker_execution_model.cjs
  scripts/check_checker_execution_model.cjs
  scripts/measure_checker_execution_model.cjs
  scripts/check_deprecated_artifact_roots.cjs
  scripts/test_check_engineering_optimization.cjs
  scripts/test_artifact_governance_baseline.cjs
  scripts/test_checker_execution_model.cjs
  scripts/test_deprecated_artifact_roots.cjs
  scripts/artifact_governance_execution_plan.cjs
  scripts/test_artifact_governance_execution_plan.cjs
  examples/deprecated-artifact-root-baseline.example.json
  evaluation-guided-descent/
    contract.md
    algorithm.json
    schemas/evaluation-guided-descent.schema.json
    examples/evaluation-guided-descent.example.json
    implementation.py
    tests/test_implementation.py
```

## Role Separation

Rubric owners define protected constraints and floors. Evidence owners measure
candidate performance. A pilot owns explicit context-bound preference and its
correction. The optimizer admits compatible models and reports sensitivity.
Decision, experiment, acceptance, and effect owners remain distinct. A
recommendation grants none of their authority.

## Guaranteed And Discovered Evidence

The local schema, checker, example, and governance are guaranteed. Objectives,
candidate measurements, consented preference evidence, compatible models,
causal assignment, costs, externalities, accepted outcomes, and current
authority are discovered evidence. The fixture is a deterministic mechanism
test, not proof of live-user preference or realized value.

## Governance And Guardrails

Governance owns objective boundaries, protected criteria, admissible evidence,
context, privacy, decision, and promotion. Guardrails first reject candidates
that fail constraints or floors, then restrict weights to optimization
objectives. Every compatible model covers all and only those objectives and
uses one normalized zero-to-one, higher-is-better utility scale. Guardrails
enforce preference correction/withdrawal and precedence, preserve same-
precedence conflicts, recompute necessary and possible winners plus rank
reversal, and permit a single recommendation only when it is stable and its
preference evidence satisfies explicit strength and interval-width policy.
Evidence strength narrows what importance values are credible; it never
multiplies or raises importance.

The statistical inference fragment treats normalized weights as a joint
simplex object. It records elicitation design, estimator, participant and
observation counts, within-person dependence, effective information, order and
carryover controls, joint uncertainty, sensitivity, target population, and
claim ceiling. A point vector is a seed or summary, never ground truth. One
participant cannot declare a target-population claim, a Bradley-Terry estimator
requires pairwise observations, and unknown repeated-observation dependence
cannot support an automatic robust winner.

## Personalized Robust Mechanism

```text
hard constraints and floors
  -> eligible candidates
  -> criterion performance with uncertainty
  -> exact scope/purpose/impact preference evidence
  -> compatible weight models, not one hidden profile
  -> necessary/possible comparison and rank-reversal check
  -> robust recommendation, bounded question/experiment, or no recommendation
```

Dynamic personalized criteria can only extend comparative or observational
dimensions after provenance, consent, context, uniqueness, measurability,
expiry, correction, scale/direction review, protected-criterion separation,
and downstream validation. They cannot shadow a protected criterion. Material
opposing characteristics are paired with two distinct optimization objectives,
explicit swings, and veto regions. Emergent value requires end-to-end evidence
and double-count control, not a sum of component scores.

## Personalization Calibration Fixtures

The calibration corpus covers preference-before-eligibility, context drift,
explicit/implicit conflict, strong-evidence/low-importance, weak-evidence/high-
estimate, compatible-model rank reversal, dynamic-criterion shadowing,
characteristic interference, and correction/withdrawal. Every path keeps
importance separate from evidence strength and forbids personalization from
creating eligibility or authority. It also rejects point-weight certainty,
single-user population promotion, and independent-sample treatment of unknown
within-person dependence. These cases validate mechanism behavior; they do not
substitute for a consented representative pilot cohort.

## Evaluation-Guided Descent

[`evaluation-guided-descent/v1`](evaluation-guided-descent/contract.md)
specializes this contract for AI-assisted improvement of discrete Artifact and
Loop Architecture controls. It binds minimized task intent, criterion-specific
textual feedback references, a closed proposal-only control space, and paired
Workset evidence. Its deterministic Python reducer applies protected gates,
required-dimension regression guards, minimum useful effect, Pareto filtering,
and development/holdout isolation before emitting a report-only candidate.

The mechanism uses “gradient” as a textual direction for candidate generation.
It does not claim differentiability or numerical convergence, store prompt or
critique bodies, mutate an Artifact, or turn a model, score, beam, or holdout
result into acceptance or effect authority.

## Artifact-Governance Execution Optimization

`artifact-governance-optimization-profile/v1` turns the Phase 55 execution
model into reusable policy inputs: bidirectional dependency closure, bounded
parallel groups, exclusive resources, periodic full canaries, content-addressed
cache keys, mutable-fact exclusions, no-write enforcement, and property/payload
budgets.

The planner selects and batches checkers but never executes their commands. A
changed upstream checker includes downstream dependents, while every selected
checker also includes its prerequisites. Mutable authority, capability, effect,
readback, worktree, and settlement facts always require fresh observation.

```sh
node artifacts/agent-loop/improvement/engineering-optimization/scripts/artifact_governance_execution_plan.cjs \
  --profile artifacts/agent-loop/improvement/engineering-optimization/examples/artifact-governance-optimization-profile.example.json \
  --changed docs/plan/example.md \
  --run-sequence 1
```

## Validation

```sh
node artifacts/agent-loop/improvement/engineering-optimization/scripts/test_check_engineering_optimization.cjs

node artifacts/agent-loop/improvement/engineering-optimization/scripts/check_engineering_optimization.cjs \
  --input artifacts/agent-loop/improvement/engineering-optimization/examples/engineering-optimization.example.json \
  --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/test_artifact_governance_baseline.cjs

node artifacts/agent-loop/improvement/engineering-optimization/scripts/test_deprecated_artifact_roots.cjs

node artifacts/agent-loop/improvement/engineering-optimization/scripts/test_artifact_governance_execution_plan.cjs

python3 artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/tests/test_implementation.py

python3 artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/implementation.py \
  --input artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/examples/evaluation-guided-descent.example.json \
  --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/check_deprecated_artifact_roots.cjs \
  --baseline artifacts/agent-loop/improvement/engineering-optimization/examples/deprecated-artifact-root-baseline.example.json \
  --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/check_artifact_governance_baseline.cjs \
  --input artifacts/agent-loop/improvement/engineering-optimization/examples/artifact-governance-baseline.example.json \
  --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/check_artifact_governance_baseline.cjs \
  --input .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-00/artifact-governance-baseline.json \
  --inventory .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-00/artifact-governance-inventory.json \
  --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/collect_artifact_governance_baseline.cjs \
  --captured-at 2026-08-21T00:00:00.000Z --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/measure_artifact_governance_checks.cjs \
  --input .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-00/artifact-governance-baseline.json \
  --output .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-00/artifact-governance-baseline.measured.json \
  --condition both --repetitions 2 --include-repository-fitness --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/generate_checker_execution_model.cjs --check

node artifacts/agent-loop/improvement/engineering-optimization/scripts/check_checker_execution_model.cjs --pretty

node artifacts/agent-loop/improvement/engineering-optimization/scripts/test_checker_execution_model.cjs

node artifacts/agent-loop/improvement/engineering-optimization/scripts/measure_checker_execution_model.cjs \
  --output .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-55/checker-execution-measurement.json
```

## Artifact-Governance Baseline

`artifact-governance-baseline/v1` is the report-only Phase 00 measurement
envelope for documentation, schema/property, checker, graph, telemetry and
worktree-operation optimization. It binds measurements to exact plan, phase,
source and dirty-manifest digests, preserves cold/warm conditions and nullable
measurements, and requires a limitation whenever a value is unavailable.

The committed snapshot and dirty overlay are separate evidence objects. The
committed inventory is read from the exact `HEAD` tree through Git object
content; the overlay records only relative changed paths and content digests,
so working-tree bytes cannot be mislabeled as committed evidence. The exact
effective committed-plus-overlay `artifacts/loop-architecture/**` path set is
equality-checked against admission records produced from the independent
`artifact-governance-baseline-source.json`. Every effective path materializes
purpose, semantic owner or `owner_pending`, state class, lifecycle, authority,
privacy/retention, canonical root and index/registry disposition. Equality and
typed gaps are derived from those records, never from the physical file-role
classification, which remains an orthogonal size/count projection.
Admission uses a closed set of anchored source policies with no catch-all.
Every effective path must match exactly one policy, including added overlay
files; deleted Loop paths leave the candidate, renamed paths retain their
delete/add truth, and dirty non-Loop paths never enter Loop coverage. The
checker reconstructs the effective set and content identities from exact
committed Git objects plus current dirty overlay bytes, recomputes all per-file
facts, and equality-checks the baseline, coverage and optional inventory
sidecar. The committed 608-file snapshot remains a separate base fact and is
never presented as complete candidate coverage.

Material-rule candidates are separate from files and registries. Each record
has a stable candidate identity and exact source location plus independently
typed current domain, semantic owner, secondary-domain, provided/consumed
contract, translation-owner, runtime-consumer, delivery-path and observed-
enforcement fields. The source catalog declares the bounded identifier grammar,
including rule, responsibility, constraint, finding, policy, requirement,
decision, criterion, contract, phase and pattern IDs. The checker recomputes
candidate ID, kind, declared ID and JSON-pointer or line/column location from
the exact committed-plus-overlay content. Phase 00 retains pending fields as
`unavailable` with a limitation; it does not infer Phase 05 qualification or
Phase 10 ownership.

File, material-rule candidate, relationship, route and runtime-consumer/effect
coverage are independent dimensions. Environment, runtime, provider, six-mode,
coordinator, pattern, role, execution-surface and reusable-family matrices keep
compatibility, selection, activation, completion, acceptance, convergence and
runtime-consumer states separate. Structural presence is reported as declared;
missing provider or lifecycle evidence is typed `unavailable`, and a declaration
without a runtime consumer is `declared_without_consumer`.

Checker observations retain sanitized committed and overlay finding multisets.
Each bounded 120/500-character display carries one compact `contentBinding`
tuple containing both display limits, both normalized full lengths, both
post-display suffix digests, and an identity-plus-occurrence digest. The ID and
message commitments hash the displayed prefix together with its limit, full
length and suffix digest; finding identity hashes those two commitments. This
lets the checker reject display, suffix commitment, truncation/length metadata
and occurrence-count tampering without retaining normalized full finding text
or adding an unbounded property set. Duplicate occurrences remain an exact,
order-independent multiset count. Timing, pass-log and aggregate summary lines are excluded;
failed aggregate logs produce only a stable process-exit finding when no
structured finding exists. Exact multiset differences classify every finding
as `preexisting`, `new`, or `resolved`; an absent or inconsistent side is
`unavailable` or `conflicting`. Adversarial fixtures cover reordering,
post-500-character differences, display/proof/metadata tampering, summary lines
and duplicate-count tampering in addition to replaced, mixed, changed-message,
unavailable and conflicting comparisons.

Coverage matrices are derived from the mode, routing-policy, pattern, role and
independent component-responsibility catalogs. Every component carries semantic,
runtime and effect responsibility, owner and source ref. One explicit relation
per workflow pattern binds exact compatible modes, roles, execution surfaces,
providers and reusable families; the checker requires exact catalog sets and
cross-axis coverage while preserving unavailable runtime-consumer facts.
The checker also compares every responsibility, owner and source-ref field to
the exact governing row and compares relation identity, status, limitation and
all axes rather than accepting a catalog-sized fabricated projection.

Six separately named completion inventories bind report-topic/index coverage,
standalone-report exceptions, review subject/result gaps, provider capability
probes, required join edges and exhaustive pre-contract history to the exact
HEAD and tree. Each entry is `observed`, `excluded`, `gap`, `limited` or
`unavailable` with the required digest and limitation; the checker recomputes
repository-backed entries rather than inferring completion from matrix
presence.

Comparable measurement requires all four committed/overlay × cold/warm
observations for every invoked checker, with the same command/input identity and
repetition count, and with every target/condition available and comparable.
Committed checks run in a runtime-local detached Git clone whose HEAD and tree
are verified before execution; the existing dependency tree is linked for
read-only reuse without an install. Warm observations use one explicit
unmeasured preparatory run;
cold observations do not claim that operating-system caches were flushed. All
invoked tools receive an observed revision or an explicit unavailable record.
Platform, tool revision, input identity,
repetition, variance, shifted cost, maintenance, rollback, reassessment,
property, payload, graph, evaluation, telemetry and worktree cost dimensions
must each be observed or carry an explicit unavailable limitation. Evaluation
uses explicit evaluation-case units, and graph cost records node/edge counts
plus direct and transitive invalidation fan-out rather than substituting a
domain-catalog edge count.

The collector performs only repository-local inventory and static signal
counting. It does not call Orca, GitHub, a model provider or another external
adapter, and it does not close terminals, mutate worktrees, read workspace-
memory content, accept a phase or invent a target threshold. Provider and
lifecycle observations enter only through sanitized refs and aggregate counts
after their own operation contract is applied.

## Shared Checker Execution Model

`checker-execution-model/v1` is the report-only Phase 55 projection for
reusing one immutable source inventory, one content parse per digest, one
validator compilation per schema digest, and one canonical hash utility across
independent governance checks. Its catalog maps changed paths to semantic
domains and then to an acyclic checker DAG. The executor launches every selected
checker as a bounded, isolated read-only process, derives status, exit code and
normalized findings from the actual result, sorts findings deterministically,
and equality-checks the selected closure, normalized findings, per-checker
deterministic result projection and exit state across separately executed full
and change-scoped results. Matching nonzero executions are equivalent but remain
failed and not qualified; nonzero never becomes success. A catalog projection,
empty invented finding set, or forged exit code is never an execution receipt.

Before construction or evaluation, the shared runtime resolver reads exact
repository-root `.nvmrc` and `package.json#/engines/node` bytes through portable
refs, accepts only an exact `x.y.z` selector and the bounded inclusive-lower/
exclusive-upper engine grammar, and proves compatibility. The portable
`repositoryRuntime` projection binds both raw-byte digests, visible values and
the engine JSON Pointer into one identity while fixing
`executablePathStored: false`. Every Node-bound checker uses that identity as
its `tool_runtime_digest`; Python retains its separately observed runtime
identity. A process-version mismatch throws `repository_node_runtime_mismatch`
before model construction, subprocess launch, formatter invocation or output
inspection, so noncanonical runtimes cannot produce or diagnose a candidate.

Cache keys bind canonical catalog and semantic-domain route digests in addition
to tool/runtime, schema, source, config and owner-rule digests. Catalog or route
changes, including a changed selected checker closure, invalidate the affected
identity and force fresh execution; retaining an old key after either mutation
is a forgery.
Installed capability, current authority, effect outcome, acknowledgement,
readback, worktree ownership and settlement are explicit exclusions and force
fresh owner observation. Checker bindings retain exact implementation, owner,
schema, configuration and input digests; a zero/stale catalog digest, unknown
route or checker, missing executable, stale input/cache key, subprocess failure,
or full/change result mismatch keeps qualification closed. A runtime measurement
receipt records cold and warm wall/CPU/RSS plus parse/hash/validator counts and
preserves equivalence, closure, finding, per-checker result, exit and
qualification statuses outside the deterministic source candidate. Ajv
standalone generation remains an optional evaluation and is reported
unavailable when no direct project-owned Ajv runtime surface exists; the model
never relies on a transitive dependency.

The engineering-operation fixture leaf projects its downstream Phase 60 packet
in memory from current sources while running the unchanged 16-case tool-adapter
suite. This avoids a generated-output recursion in which the checker model would
need its own future digest through the Phase 60 packet; it neither writes nor
accepts the downstream tracked candidate, whose independent generator/checker
pair remains the owner of publication.

The deprecated-root baseline preserves the accepted v1 frozen inventory and its
exact source digests while v2 records the completed one-way relocation. Its
report-only checker rejects recreated roots, dual writes, destination drift,
duplicate destinations, live exact-path consumers, and historical outbound
records that still call a relocated old-root ref `present`. A `relocated`
outbound state is valid only when the legacy ref is absent and its declared
canonical ref is present. Historical plans, validated semantic guards, and
immutable relocated metadata may still name retired paths; those strings are
not readers. The canonical portable evidence destinations remain report-only
history and grant no acceptance or runtime authority.

## Lifecycle

Version 1 remains `report_only`. It cannot change a route, budget, model,
worktree, gate, runtime, acceptance state, or effect. Promotion requires
representative hard-failure/high-preference, context drift, rank reversal,
correction, withdrawal, causal limitation, tail/queue regression, shifted
cost, and emergent-value cohorts plus independent validation and rollback.

## Related Governance

- [Engineering Optimization Governance](engineering-optimization-governance.md)
- [Engineering Decision Rubric Contract](../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Operational Observability Contract](../../observation/execution-supervision/operational-observability/contract.md)
- [Engineering Calibration And Review Readiness Contract](../../assessment/engineering-calibration/contract.md)
