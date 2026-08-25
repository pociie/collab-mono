# Loop Architecture Plan Realization Conformance

- Plan status: `selected`
- Plan revision: `2`
- Owner: `loop-architecture-governance-owner`
- Execution mode: `loop`
- Execution surface: `local_coordinator_only`
- Base branch: `integration`
- Delivery target: `integration`
- Realization manifest ref: `artifacts/loop-architecture/package/harness-phase-contract/examples/phase-realization-manifest.example.json`

## Purpose

Add a reusable, report-only conformance spine from an authored phase plan to
its declared outputs, checker/runtime bindings, completion axes, invalidation
rules, central fitness execution, and bounded claim ceiling. Correct the known
portable-runtime documentation drift that motivated the common mechanism.

## Owned Scope

- `artifacts/loop-architecture/package/harness-phase-contract/**`
- `artifacts/loop-architecture/package/tool-adapter-contract/**`
- `artifacts/loop-architecture/package/operational-observability-contract/**`
- `artifacts/loop-architecture/package/architecture-domain-research-contract/README.md`
- `artifacts/loop-architecture/package/knowledge-context-assessment-contract/README.md`
- `artifacts/loop-architecture/scripts/**`
- `artifacts/loop-architecture/README.md`
- `.woodpecker/ci-loop-architecture.yml`
- `config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs`
- this plan document

## Compatibility

Existing phase documents remain valid v1 planning history. The phase template
selects the additive v2 realization binding for new work. The new manifest and
checker registry are report-only and grant no phase, validation, acceptance,
runtime, integration, or effect authority.

## Implementation Contract

1. Add a machine-readable phase-realization manifest and deterministic
   standard-library checker under the existing harness phase owner.
2. Preserve independent structural, semantic, contract, implementation,
   validation, runtime, and integration completion axes.
3. Add a checker registry under the existing tool-adapter owner with runtime,
   dependency, effect, cache, input, and central-fitness declarations.
4. Make the central Loop Architecture checker discover required registry
   entries instead of maintaining a partial duplicate command list.
5. Reject repository documentation that relies on a personal absolute path;
   keep adversarial fixtures explicitly out of that scan.
6. Bind CI to the repository Node line, installed lockfile dependencies, and
   Python before executing the composed checks.
7. Keep the repository workflow validator synchronized with the exact runtime,
   dependency-install, full-history, and command sequence required by the Loop
   Architecture workflow.
8. Make digest-bound historical Git objects reachable from the delivered
   branch, while preserving corrected current content and keeping full-history
   clone cost isolated to the dedicated architecture workflow.
9. Prevent composed Python checks from writing interpreter bytecode into the
   repository so local and CI no-write evidence remain equivalent.

## Validation

- targeted harness phase contract tests;
- targeted checker-registry tests;
- central Loop Architecture checker tests and entrypoint;
- documentation links and registry checks;
- repository Node 22.22.0 execution for Node-bound checks;
- workflow-validator and Woodpecker strict-lint checks for the exact dedicated
  full-history clone and command sequence;
- clone-plugin reproduction proving every dereferenced historical commit is
  reachable from the delivered branch;
- tracked diff/no-write verification around check-only commands.

## Stop And Replan Conditions

Stop and replan if the implementation requires changing application/runtime
source, changing the root dependency set or lockfile, fabricating historical
phase receipts, or converting report-only evidence into acceptance authority.

## Rollback

Revert the additive manifest/registry integration and restore the previous
static composed-check list as one bounded change. Do not remove or rewrite
historical `.collab` evidence.

## Completion

Completion requires the example realization manifest to validate against the
exact plan digest, all required checker entries to be reachable from the
central runner, targeted and central tests to pass without tracked writes, and
portable documentation to contain no real personal executable or dependency
path. The quality validator must accept the same workflow contract that the
central runner executes, and every digest-bound Git object used by a required
checker must be reachable from the delivered branch in a clean clone.
