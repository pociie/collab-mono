# CI Pipeline Code Model

`definition.mjs` is the source of truth for the governed verification pipeline.
It is a small repository-native pipeline framework: the definition declares
profiles, tasks, DAG dependencies, commands, and evidence requirements;
`render-woodpecker.mjs` compiles that model to Woodpecker YAML; task runners
write immutable run/commit/profile-bound evidence; external reports are
normalized behind the same subject and freshness contract; and OPA exposes
separate deterministic merge and promotion decisions.

## Code organization

The CI/CD code uses a small repository-native definition pattern rather than a
general application workflow runtime:

- `definition.mjs` declares the Woodpecker DAG and promotion profiles;
- `execution-program.mjs` folds immutable execution programs without knowing
  provider tools;
- `file-compliance.mjs` evaluates typed `file_exists`, `file_not_exists`,
  `directory_exists`, and `file_contains` requirements through an injected
  repository view;
- `quality-suite.mjs` materializes repository-quality steps as a reusable
  execution program;
- `contracts.mjs` validates external JSON and execution evidence with Zod;
- `scripts/core/verification.operation.yml` declares verification actions;
- `scripts/core/run-verification.mjs` injects the Node execution environment;
  and
- `scripts/pipeline/evaluate-pipeline-policy.mjs` passes validated evidence to
  OPA, which remains the deterministic final decision authority.

Keep a one-off step inline in the workflow's `steps` array so the execution
order is visible in one place. Extract a named value or function only when it
is reused, has independent branching behavior, or owns a non-trivial contract.
The step/workflow constructors validate and freeze definitions; they must not
grow into a second CI engine.

CI/CD unit tests follow the `config/cicd/**/*.test.mjs` convention and are
discovered automatically by the quality workflow. Adding a test file therefore
does not require maintaining a test-file list. Integration or environment-dependent
checks should use an explicit workflow step rather than the unit-test naming
convention.

TypeScript checks the selected JavaScript modules through
`config/cicd/tsconfig.json` with `checkJs`, strict optional-property handling,
and unchecked-index protection. This keeps the current `.mjs` structure while
allowing gradual typed refactoring.

## CI/CD domain boundaries

Treat file paths and process spawning as adapters, not as the CI/CD domain
model. The repository uses the following domain language and dependency flow:

| Concern                | Owner                                                             | Produces                                                     |
| ---------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| change scope           | `affected.mjs` and Turbo query validation                         | explicit `affected` or fail-safe `full` scope                |
| verification planning  | `definition.mjs`, `quality-suite.mjs`, and `test-selection.mjs`   | profiles, named steps, test partitions, and a dependency DAG |
| task execution         | `scripts/core/**` and `scripts/pipeline/run-task.mjs`             | status-bearing, identity-bound task evidence                 |
| evidence normalization | `evidence.mjs`, Zod contracts, and report adapters                | subject-, digest-, producer-, and freshness-bound evidence   |
| policy decision        | `evaluate-pipeline-policy.mjs` and `pipeline.rego`                | deterministic merge, promotion, or verification decision     |
| provider adaptation    | GitHub status/API, Woodpecker, Vercel, cache, and runtime scripts | provider state and operational observations                  |

`verification.operation.yml` owns action identity and one public verification
entry. The common operation schema validates `actions` as a record, so action
names are not duplicated in a Zod object. Each declaration materializes through
one injected `VerificationEnvironment`; provider-specific Node and Turborepo
adapters stay in the composition module. Concern-local code uses direct paths
for nearby adapters instead of a repository-wide script catalog.

The code follows a functional-core/imperative-shell boundary. YAML declarations
are immutable data; execution and compliance are left-fold/map transformations;
filesystem reads, process spawning, and logging stay in injected environments
and script entries. Zod validates untrusted declarations and JSDoc `checkJs`
keeps the `.mjs` implementation structurally typed. Effect, Remeda, and
ts-pattern remain options for substantially more complex asynchronous effects
or matching, but are not needed for this bounded algebra.

The step/workflow API follows the useful part of typed workflow frameworks:
each step has a stable identity and schema-checked command, a workflow composes
steps, and execution returns a discriminated status. It deliberately omits
agent state, suspension, persistence, and a second scheduler because Woodpecker
already owns distributed DAG execution and OPA owns promotion authority.

Do not add a parallel hand-written verification workflow for a new required
check. Add the task to `definition.mjs`, implement its command under
`config/cicd/scripts/**`, regenerate the workflow, and extend the OPA contract
when the task introduces a new decision property.

## Execution profiles

| Profile     | Trigger                                 | Scope                                                        | Governance evidence                                          |
| ----------- | --------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| `pr`        | pull request to `integration` or `main` | Turbo affected packages from an explicit merge base          | source/target branch-flow observation                        |
| `promotion` | push to `main` or manual Woodpecker run | full repository plus TypeScript project-reference validation | exact merge provenance plus freshness-bound OpenSSF evidence |
| `local`     | direct runner use outside Woodpecker    | full repository plus TypeScript project-reference validation | local policy tools; no live OpenSSF requirement              |

`CICD_PIPELINE_PROFILE` may explicitly select a profile for controlled local
verification. Unknown profile names fail before a task starts. OPA evaluates
`merge_admission`, `promotion_admission`, or `verification_decision` and
validates the exact expected evidence set for that profile. Changing an
environment variable therefore cannot silently reduce the required task set.
Task and governance evidence are bound to the exact candidate subject. The
`branch-flow` task is a compensating observation, not GitHub-side merge
enforcement: GitHub Free private repositories cannot require its status or
prevent a direct push before the workflow runs. OpenSSF remains
repository-posture evidence: its observed commit is
preserved, while promotion requires the same repository/branch and an unexpired
validity interval so a scheduled snapshot can be reused safely.
When `CICD_OPENSSF_EVIDENCE_PATH` is present, governance skips synchronous
Scorecard collection and the admission evaluator reads that snapshot. Without
an injected snapshot, main verification retains live collection as a
fail-closed migration fallback.

## Cost and correctness rules

- All Turbo lanes use the same `.turbo/ci` cache directory. Build artifacts
  produced by the build lane can therefore be reused by test and coverage in
  the shared Woodpecker workspace; `TURBO_TOKEN` and `TURBO_TEAM` additionally
  enable provider-backed reuse when configured.
- PR filtering resolves a concrete merge base. If it cannot be resolved, the
  runner executes the full graph; it never treats an unknown affected set as
  an empty success.
- Changes to CI selection, workspace manifests, lockfiles, root build/type
  configuration, governance, schemas, or loop contracts always escalate an
  affected request to full verification. The selector cannot narrow the checks
  used to validate its own change.
- `test-selection.mjs` partitions packages by executable Turbo task. Packages
  with a `coverage` script run only in the coverage lane; the test lane runs
  packages that have `test` but no `coverage`. Test proxy packages whose command
  delegates to a coverage-owned package are declared in
  `testCoverageDelegates` and omitted too. This prevents the same Vitest suite
  from running once as test and again as coverage.
- Coverage readiness requires every detected Vitest package to expose the
  exact `coverage` script invoked by `turbo run coverage`, and requires visible
  thresholds. A `test:coverage` alias alone is not accepted as proof that the
  coverage lane executes it.
- Coverage's explicit changed-package policy applies under the promotion
  profile's full default as well as under PR affected execution. An explicit
  `CICD_EXECUTION_MODE=full` operator override still forces the full coverage
  package set.
- Package-level `typecheck` has identical semantics in all profiles. The full
  TypeScript project-reference check is a separate promotion/local task, so PR
  and promotion evidence are not mislabeled as the same check.

## Change procedure

1. Edit `definition.mjs` and the bounded runner implementation.
2. Add or update tests in this directory and OPA tests under
   `governance/policy/opa/test/`.
3. Run `node config/cicd/scripts/pipeline/generate-woodpecker-pipeline.mjs --write`.
4. Run the generator check, pipeline tests, Woodpecker workflow validation,
   coverage readiness, and OPA tests.

The `promotion` profile currently governs validation before the repository's
local deployment workflow. The `macbook-local` target is explicitly classified
as a non-production local effect with no production-promotion authority. It
does not claim build-once artifact promotion:
that requires a selected artifact store, immutable digest handoff, provenance
attestation, and rollback-by-digest contract. Until those are selected, the
local deployment continues to check out the accepted commit and rebuild it.
