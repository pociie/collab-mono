# Phase 60 — Platform-stratified Legacy Bench Pilot

## Goal

Operate a meaningful public engineering slice on the current Apple Silicon
environment after the full Legacy Bench population proved non-portable. Select
tasks by an environment capability rule fixed before task reward observation,
not by removing failed model outcomes.

This phase is a Simulation Loop revision caused by a provider-platform
fingerprint change. It is not a new Loop Architecture component or reusable
Artifact specialization.

## Platform Finding

The Phase 59 Oracle build for `505812-java7-inventory-cost-fix` resolves
Ubuntu 24.04 `arm64`; Azul's configured repository does not provide
`zulu7-jdk` for that architecture. The full ten-task population is therefore
ineligible on this host without changing its task environment.

This is framework/dataset applicability evidence. It is not a Luna, reusable
Artifact, or Loop Architecture quality result.

## Frozen Selection Rule

From `legacy-bench@1.0` at
`12fa7cf969b7a253183388040d566fb353a1ab31`, include every non-Java task and
exclude all three Java 7 tasks before observing their task reward:

- include C, COBOL, Fortran/C++, and assembly tasks (seven tasks);
- exclude `2831b5`, `505812`, and `6fe1ab` Java 7 tasks because their declared
  toolchain is unavailable for the detected host architecture.

The exact seven task ids and digests live in run-private selection evidence.
No further task may be removed after Oracle execution starts.

## Execution

1. Download the exact seven-task registry projection from the same licensed
   source revision.
2. Run Oracle over all seven tasks with bounded concurrency two.
3. Stop on any reward zero, error, timeout, or unsettled resource.
4. If qualified, materialize one shared Artifact projection and run the exact
   Luna `low` unprompted/guided pair.
5. Admit the `medium` pair only after the low pair settles and without changing
   task, prompt, projection, rubric, or verifier identities.

All other rubric, privacy, no-authority, negative-transfer, evidence, and
settlement constraints from Phase 59 remain active.

## Acceptance

All seven Oracle trials must pass. A result can describe applicability only to
this exact source revision, current arm64 Docker environment, and selected
language families. It cannot be generalized to Legacy Bench Java tasks, x86_64
hosts, all Harbor Hub datasets, or production operation.
