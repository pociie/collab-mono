# Phase 58 — Public Harbor Workset Qualification Pilot

## Goal

Run every task in one small, explicitly licensed public Harbor dataset before
expanding the population. Determine whether the unmodified benchmark can
evaluate engineering outcome, which Loop Architecture dimensions require an
evaluation-only Artifact projection, and whether fixed Luna reasoning arms are
operationally comparable.

This is a public-workset qualification phase, not a claim that every Harbor Hub
dataset or task has run.

All Harbor operations in this phase belong to the Engineering Workset
Simulation Loop and its Harbor adapter. Only settled portable simulation
evidence may enter Engineering Evaluation or Artifact-improvement work.

## Entry Fence

- exact registry dataset name, version, source repository, commit and task ids;
- explicit source license and local-use disposition;
- per-task content digest, environment resource bounds and verifier isolation;
- completed memory-backed Composition operability proof;
- qualified Harbor, Codex and GPT-5.6 Luna adapter;
- bounded concurrency, cost, timeout, cleanup and retention policy;
- no Agent Runtime or Chat Gateway dependency.

## Work

1. Query the live Harbor registry and retain the observed dataset/task totals.
2. Download candidate datasets into the runtime-private memory namespace.
3. Hold any candidate whose source license, revision or adapter parity cannot
   be frozen; do not blend held tasks into the execution population.
4. Select one small licensed dataset and freeze every task digest.
5. Run the oracle arm first to qualify images, solutions and verifiers.
6. Run the full selected dataset with GPT-5.6 Luna `low` and `medium` under the
   same task and environment revisions. Add `high` only as a bounded failed-
   task sample.
7. Keep the public benchmark reward separate from Artifact/Architecture rubric
   results. Benchmark success does not prove Artifact reuse.
8. If an Artifact-aware arm is admitted, expose only a frozen read-only
   projection of selected reusable Artifact descriptors to both arms and vary
   only the admitted instruction/selection policy.
9. Classify every failure as task, environment, verifier, model, Artifact
   discovery, Composition, Workflow, Architecture, Swarm or evaluator-owned.
10. Reconcile trial environments and publish only sanitized metadata evidence.

## Initial Frozen Slice

- dataset: `codepde@1.0`;
- source: `laude-institute/harbor-datasets` at
  `9f9643d7dabe9dc5cee774061c551abb9447d184`;
- initial license observation: Apache-2.0 was inferred from repository metadata
  but the pinned task source exposes no license file; the slice is therefore
  `held` rather than license-qualified;
- tasks: all five CodePDE tasks;
- domain: scientific computing and numerical PDE solvers;
- held candidate: `terminal-bench-sample@2.0`, because the pinned sample source
  repository did not expose an explicit license at qualification time.

The slice adds real public execution evidence but does not satisfy the broader
domain and document-topology coverage target by itself.

## Qualification Correction

Execution exposed two entry-fence failures that must remain visible:

- the pinned `harbor-datasets` task source does not contain the license file
  cited by the initial selection record; and
- the published `codepde-reacdiff1d` Oracle produces nRMSE `0.1509` against a
  `< 0.05` verifier threshold and therefore earns reward zero.

The CodePDE run is retained as negative framework-qualification evidence. It
cannot be used for Luna, Artifact, Loop Architecture, or reward-guided
improvement claims. Phase 59 selects a separately licensed population.
Its metadata-only projection is retained at
`.collab/artifacts/prompt-driven-engineering-workset-evaluation/codepde-public-oracle-r1/simulation-evidence.json`,
bound to the adjacent Working Memory Loop record and validated by the
Engineering Workset Simulation Loop checker.

## Acceptance

- all five selected task digests remain frozen across arms;
- oracle verification completes without hidden-verifier leakage;
- every Luna trial has exact model, requested effort, usage, result and
  exception metadata;
- task success and Artifact/Architecture quality remain separate dimensions;
- failed trials retain their exact failure owner and are not converted into
  Loop Architecture gaps without repeated architectural evidence;
- every Docker environment and trial resource is terminally reconciled;
- the run evidence says `qualified`, `held` or `failed`, never `complete`, when
  only one public dataset has run.

## Stop And Replan

Stop on source or license ambiguity, image pull or architecture incompatibility,
hidden verifier exposure, task digest drift, provider-budget breach, repeated
unchanged environment failure, missing usage metadata, or unreconciled Docker
resources. Do not expand to another public dataset until the current slice has
an owner-classified result.
