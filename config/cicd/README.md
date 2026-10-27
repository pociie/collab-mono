# CI/CD Configuration

This directory owns repository CI/CD configuration and operator scripts.

The required verification workflow is pipeline-as-code. Edit
`config/cicd/pipeline/definition.mjs`, not the generated Woodpecker YAML, then
render or verify it with:

```sh
node config/cicd/scripts/pipeline/generate-woodpecker-pipeline.mjs --write
node config/cicd/scripts/pipeline/generate-woodpecker-pipeline.mjs --check
```

The definition renders `.woodpecker/ci-governance-policy.yml` as a native DAG:
one immutable Node/npm install feeds parallel quality, fitness, typecheck,
build, CI-definition, branch-flow, and governance lanes; test and
executable coverage follow build. The runners normalize task and external
evidence before OPA evaluates distinct merge-admission and promotion-admission
policies. The code model and extension procedure are documented in
`config/cicd/pipeline/README.md`.

The definition has explicit `pr`, `promotion`, and `local` profiles. Pull
requests use the Git merge-base with their target branch for Turborepo
filtering and validate the declared source/target branch flow. Main pushes and
manual runs remain full-repo verification, verify merge provenance for the
exact commit through the GitHub API, add the TypeScript project-reference
check, and require fresh OpenSSF posture evidence. If the
base cannot be resolved, or a global build/CI/governance input changes, the
task escalates to a full run instead of narrowing validation. OPA binds every
evidence item to the selected profile, pipeline run, commit, producer,
contract digest, and validity interval. On the declared GitHub Free private
repository, this is a compensating CI control: its status cannot make GitHub
block a merge or direct push before CI observes it.

All Turbo lanes share `.turbo/ci`, so build results can be reused by downstream
test and coverage lanes. Test selection is disjoint: packages with an executable
`coverage` script run in coverage, while only packages without that script run
in the ordinary test lane. Explicit test proxies covered by another package are
also excluded through `testCoverageDelegates`. Coverage readiness rejects Vitest
packages that do not expose the exact Turbo-addressable `coverage` script or
visible thresholds.

Root `package.json` exposes only durable CI/CD entrypoints such as Woodpecker
validation, coverage readiness, representative local smoke commands, Woodpecker
operator commands, and Vercel env validation. Profile-specific report paths,
cleanup variants, deploy report validation, and one-off migration commands are
owned here as direct `node config/cicd/scripts/**` or
`node config/deploy/scripts/**` calls.

Canonical script entrypoints live under `config/cicd/scripts/**`:

- `core`: shared CI command runners and readiness primitives;
- `pipeline`: generated-workflow preparation, task evidence, and final OPA
  evaluation;
- `local-smoke`: local service lifecycle, local smoke execution, and readiness
  audits;
- `remote-cache`: Turborepo remote cache validation;
- `report-validation`: CI/CD report contract validation;
- `reports`: durable CI/CD evidence reports;
- `security-evidence`: security preflight checks used by CI/CD;
- `vercel`: Vercel env and Woodpecker gateway validation helpers;
- `woodpecker`: Woodpecker workflow, server, agent, repository, and GitHub
  status operation;
- `woodpecker-secrets`: Woodpecker repository secret manifest validation and
  Vercel-backed sync triggering.

Committed non-secret defaults live in `config/cicd/env/**`. Secret values must
stay in provider secrets, ignored local env files, or another operator-controlled
secret source.

Woodpecker operation files live in `config/cicd/woodpecker/**`. The optional
local operator file is `config/cicd/woodpecker/woodpecker.env`, which is ignored
by git.

Deployment target descriptors stay under `config/deploy/targets/**`, and deploy
execution scripts stay under `config/deploy/scripts/**`.

Local runtime readiness files are declared in
`scripts/local-smoke/local-runtime.requirements.yml`. The TypeScript-checked
compliance adapter validates that YAML, injects the selected deployment target,
and evaluates it through an explicit filesystem environment. Add a new static
file, directory, or content requirement to that YAML instead of adding another
ad hoc `existsSync` branch to the audit script.

## Incremental local restart

Use the affected-service planner when a running local deployment should retain
unaffected processes. It maps changed files through the module boundary and
workspace dependency graphs, expands atomic restart groups, builds the selected
packages before stopping anything, and verifies every restarted service.

Dry-run an explicit task-owned change set first. Explicit paths are important in
a shared dirty worktree because an unrestricted working-tree diff may include
another assignment's files.

```sh
node config/cicd/scripts/local-smoke/restart-affected-services.mjs \
  --paths apps/web/react/src/App.tsx,.env.example
```

Apply the reviewed plan with:

```sh
node config/cicd/scripts/local-smoke/restart-affected-services.mjs \
  --paths apps/web/react/src/App.tsx,.env.example \
  --apply
```

Without `--paths` or `--paths-file`, the planner compares the working tree to
`--base` (default `HEAD`). Add `--include-untracked` only when those files belong
to the same operation. Low-level lifecycle commands also accept a comma-separated
`--service` selection; their PID metadata retains services outside that set.
