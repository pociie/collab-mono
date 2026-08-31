# Harbor Adapter Workset Materialization Contract

## Purpose

This component deterministically derives a run-private Harbor workset from a
revision-bound public or internal source workset. It places a frozen,
read-only projection of explicitly selected reusable `artifacts/**` members in
every task environment so Artifact-blind and Artifact-aware trials can use the
same task, image, tools, resources, and verifier.

It is an evaluation adapter owned by the Engineering Workset Simulation Loop. It does
not define a product runtime, execute an agent, choose a six-mode route, grant
authority, accept a result, or treat benchmark reward as evidence of Artifact
reuse.

## Inputs

`harbor-artifact-workset-materialization-request/v1` binds:

- a source workset under the repository or run-private memory;
- a destination under `.collab/memory/**`;
- the exact source revision and license qualification record;
- one or more regular files under `artifacts/**`; and
- the task directories included in the frozen population.

Every task must contain `instruction.md`, `task.toml`, and
`environment/Dockerfile`. The source workset remains unmodified.

## Output

Each derived task contains an identical projection at
`environment/collab-artifacts/` and copies it into
`/opt/collab-artifacts/` during image construction. The root
`artifact-workset-manifest.json` records source, task, projection, and derived
digests without timestamps or host-specific absolute paths.

The materializer never copies prompt bodies, transcripts, secrets, runtime
handles, `.collab/memory`, hidden evaluation labels, or generated evidence
into the projection.

## Dynamic Artifact Projection

After reusable coverage, the lane Controller may supply one validated
`dynamic-artifact-composition-resolution-decision/v1`. Generic Harbor
materialization may project only selected non-topology dynamic Artifacts from
the current claim's `.collab/artifacts/**` boundary. It binds the plan revision,
Artifact refs and digests, high-level Component refs, validation evidence,
validity, expiry, invalidation, fallback, and operation-evidence contract into
the treatment manifest. Baseline arms receive the same task and environment but
not the dynamic treatment instruction.

A topology-bearing dynamic blueprint is not projected as operated topology
unless the plan contains an exact native Subject topology receipt ref and
digest and the qualified custom Subject path can consume it. A generic Harbor
Agent may still operate non-topology task support; that evidence is scored only
as dynamic Artifact composition and cannot substitute for Architecture or
Swarm operation. Harbor does not author, promote, or reinterpret the dynamic
Artifact.

## Comparison Boundary

The baseline and treatment arms MUST execute the same derived workset digest.
The Artifact-blind arm receives no instruction to inspect the projection. The
Artifact-aware arm may receive a revision-bound evaluation instruction that
requires considered, rejected, and selected Artifact refs plus observable
architecture events. Benchmark reward and Artifact/Loop Architecture rubric
results remain separate outcomes.

The treatment may emit the compatibility
`artifact-aware-harbor-trial-observation/v2` or
`artifact-aware-harbor-trial-observation/v3`. New trials use the preferred
`artifact-aware-harbor-trial-observation/v4`. V4 preserves the V3 separation of
initial/effective mode, subject execution shape, static Agent Architecture,
dynamic Agent Swarm, responsibility classes, and transition decision digests.
It additionally separates Artifact selection from actual operation for the
Architecture, Swarm, and each responsibility. An `operated` or
`partially_operated` claim requires one or more provider-neutral SHA-256 event
digests derived from the trajectory; a selected descriptor, controller trace,
test command, or final prose summary is not operation evidence. The Harbor
controller topology remains in the run envelope and must not be reported as
the subject topology.

An Architecture or Swarm may be scored as `operated` only when those digests
are projected from a validated `subject-topology-operation-receipt/v2` owned
by the native Workflow Pattern Execution Work Loop. Harbor consumes the exact
request, profile-application, Subject-packet, runtime-attestation, Workflow
record, validation, and settlement bindings; it does not create them. The
receipt preserves route and reasoning lineage, the selected Workflow Pattern,
Architecture, optional Swarm, coordination policy, and separate Controller
identity. Its typed packet families cover member qualification, delegation,
assignment acknowledgement, contribution, validation, dissent, aggregation,
handoff, reassignment, recovery, and per-resource settlement.

Pattern-specific minimums are checked. Every operated packet actor binds to an
exact Subject role and reusable Agent profile plus a portable, content-bound
profile-application record and provider-runtime attestation. Naming a
benchmark verifier after an Agent profile is not profile-application evidence,
so the verifier cannot silently impersonate an Agent validator role. The
Simulation-owned v1 receipt remains read-only Round 7 compatibility evidence;
new operation claims must use the native v2 contract.
optional dissent, reassignment, and recovery events are retained when they
occur but are never invented merely to satisfy a score. Controller observation
or intervention events are excluded from every Subject operation total.

V4 also binds requested and effective reasoning effort to the selected
Artifact refs and their allowed effort envelope. A `compliant`, `promoted`, or
`reduced` decision must end inside that envelope; an incompatible configured
effort remains explicit and cannot be scored as valid reasoning control merely
because the task produced an answer. This is an observation of configuration
and Artifact compatibility, not private reasoning content or proof of
reasoning depth.

The checker proves only closed shape, selected reusable Artifact refs,
operation-claim consistency, observable route/shape/responsibility/Workflow
summaries, and no-authority closure. It reports operation completeness
separately from document validity: a valid `not_operated` observation is useful
negative evidence but cannot satisfy an operational Architecture, Swarm, or
responsibility reward. Semantic correctness, transition operation, event
provenance, and operational reuse still require independent rubric evidence
and the Harbor trajectory.

## Observable Checkpoint Projection

New intervention-aware trials bind
`observable-engineering-workset-quality-intervention/v1` at every applicable
plan-wide boundary: route resolution, pre-execution, material topology or
membership transition, pre-aggregation, recovery, and post-execution. A
one-shot generic Agent can substantiate only the boundaries outside its model
call. Material in-flight intervention requires a custom Subject Agent or
provider callback whose qualification receipt proves that it can pause at the
declared boundary, consume an admitted
`engineering-workset-quality-obligation-amendment/v1`, return Subject-role
acknowledgements and changed-fingerprint evidence, and resume without exposing
private reasoning. Missing support is a typed provider limitation, never a
claim that the checkpoint or transition operated.

When the installed Harbor revision supports schema `1.4` multi-step tasks,
the adapter may materialize:

1. a readiness step with a separate verifier and multidimensional
   `min_reward` for protected route, effort, topology-operation, privacy, and
   task-specific criteria;
2. the engineering execution step, admitted only after readiness passes; and
3. a final verification/observation step using `multi_step_reward_strategy =
"final"` when the last verifier already represents the whole task.

The shared environment, step order, verifier environment mode, reward keys,
thresholds, and per-step artifact paths are Harbor mechanics. Criterion
meaning and the resulting disposition remain owned by the Simulation Loop's
provider-neutral algorithm. If multi-step capability is unavailable, the
adapter must run the same readiness check before creating a single-step job
and record that limitation; it cannot omit the checkpoint silently.

Mode and execution-shape decisions are consumed from
`adaptive-execution-control`. Only a ready Architecture-plus-Swarm successor
may enter the separate topology-transition/work-reallocation request port.
The custom Subject Agent then projects the accepted successor and the selected
coordination policy into Harbor mechanics. Harbor does not choose the mode,
Architecture, Swarm, agreement policy, reallocation, or settlement meaning.

Only sanitized decision metadata may be collected as per-step artifacts.
Instructions, trajectories, private reasoning, hidden verifier assets, and
provider handles remain runtime-private.

## Terminal Reward Projection

The default Workset path projects the provider-neutral
[`workset-terminal-reward-assessment/v1`](../../../../engineering-evaluation/workset-terminal-reward/contract.md)
after the Subject execution settles and the final Engineering Evaluation is
available. Earlier step rewards are readiness/process observations only. They
may stop on a protected failure but cannot become the task's terminal quality
reward or select an Artifact improvement.

Map Reward Kit as follows:

| Local surface         | Reward Kit / Harbor surface                                          | Constraint                                                                               |
| --------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| protected gates       | isolated programmatic groups with `all-pass` or `required-pass`      | no model-only protected evidence and no scalar compensation                              |
| named dimensions      | one directory per active dimension                                   | retain discover, reuse, create, update, split, merge, and dynamic composition separately |
| semantic observations | calibrated judge criteria                                            | preserve disagreement, limitations, evaluator revision, and abstention                   |
| primary reward        | root `reward` with all-required active aggregation                   | task feedback only; never promotion                                                      |
| diagnostic reward     | separate weighted aggregation                                        | only after protected eligibility                                                         |
| final task result     | last multi-step verifier plus `multi_step_reward_strategy = "final"` | use only when the last verifier represents the entire Workset                            |
| detailed evidence     | `reward-details.json` and collected step artifacts                   | raw material remains run-private; project sanitized refs and digests                     |

Under Harbor's `final` strategy, an early `min_reward` stop exports the
aborted step's verifier result at trial level. The adapter must mark that
projection as an aborted protected failure or withhold the completed-final-
evaluation binding. It must never relabel the intermediate result as the
ordinary whole-Workset terminal reward.

The normalized terminal assessment binds the final evaluation report back to
the exact settled simulation digest. It also binds complete Artifact lifecycle
applicability and any reusable-plus-dynamic Artifact Component composition,
operation, outcome, validity, expiry, and fallback evidence. A selected ref,
created file, provider score, or successful test alone cannot satisfy those
claims.

## Failure Rules

Fail closed when a task is incomplete, an Artifact ref escapes `artifacts/**`,
the destination escapes `.collab/memory/**`, a source or projection digest
changes, the Dockerfile marker is ambiguous, or the destination already
exists. A failed materialization grants no execution, acceptance, settlement,
or improvement effect.
