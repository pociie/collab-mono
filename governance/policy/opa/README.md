# OPA Governance Policy Pilot

## Purpose

This directory pilots policy-as-code for governance fitness decisions. The
policy evaluates catalog promotion discipline, waiver expiry, dependency graph
evidence, OpenSSF Scorecard policy input, and Woodpecker CI/CD contract
evidence.

## Command

```sh
npm run fitness:opa:report
```

To install or verify the required project-local CLI, use:

```sh
node governance/toolchain/install-governance-policy-tools.mjs
export PATH="$PWD/governance/toolchain/openssf-scorecard/bin:$PWD/governance/toolchain/opa/bin:$PATH"
opa version
```

Set `GOVERNANCE_REQUIRE_POLICY_CLI=1` when missing CLI tooling should fail the
run instead of recording fallback evidence. The Woodpecker governance policy
workflow uses this strict CLI posture.

## Output

```text
.tmp/governance/opa/governance-policy-input.json
.tmp/governance/opa/governance-policy-report.json
```

## Policy Input

`opa-governance-report.mjs` generates structured input before invoking OPA.
OpenSSF Scorecard output is normalized before policy evaluation:

```json
{
  "score": 8.2,
  "checks": {
    "Branch-Protection": 8,
    "Code-Review": 9,
    "Token-Permissions": 8
  },
  "repo": "github.com/pociie/collab-mono",
  "runContext": "woodpecker",
  "status": "executed",
  "failureCategory": null
}
```

For private repository security policy, local live evidence is not enough.
`openssf.rego` requires `runContext=woodpecker` before allowing the OpenSSF
threshold policy.

The generated report includes `policyDecision`, a compact summary of the Rego
result. Woodpecker live validation requires OpenSSF and CI/CD policy acceptance
there, not only successful CLI execution.

`validate-governance-policy-tooling.mjs` writes
`.tmp/governance/policy-tooling-validation-report.json` on both success and
failure. That report is the handoff evidence for whether local validation passed
or which Woodpecker OpenSSF/OPA policy requirements are still missing.

The validation report also includes
`.tmp/ci-woodpecker/github-scorecard-token-preflight.json`. In Woodpecker live
mode, that preflight must prove token value, REST repository lookup, REST commit
list lookup, and GraphQL default-branch commit history access before OpenSSF
Scorecard posture results can be trusted.

The same preflight report is also copied into generated OPA input under
`cicd.githubScorecardTokenPreflight`. OPA requires the preflight report and
resolved repository name in every mode. When `cicd.runMode.requireLiveOpenSsf`
is true, Rego also requires token value, REST repository lookup, REST commit
list lookup, and GraphQL commit history lookup to pass. This keeps local
Vercel-runtime token sourcing report-only while making Woodpecker live OpenSSF
evidence strict about private repository access.

The same generated input summarizes Vercel/Woodpecker CI/CD ownership under
`cicd.vercelEnvManifest`. Vercel may own gateway runtime values, Woodpecker
repository secret source values, secret operator values, and Remote Cache secret
source values. It must not be represented as the CI execution owner or as the
OpenSSF execution surface.

The CI/CD policy also checks the governance workflow evidence sequence. The
Woodpecker governance policy step must run catalog fitness, inventory fitness,
dependency-cruiser config mapping fitness, dependency-cruiser report evidence,
OpenSSF Scorecard, OPA, governance completion evidence, governance scorecard,
and final policy-tooling validation. This keeps local and Woodpecker governance
runners aligned as new report-only constraints are added without keeping a
separate CI-log recovery bundle as policy evidence.

`pipeline.rego` is the strict admission policy. The generated Woodpecker DAG
writes one `collab-ci-task-evidence/v2` report per required lane and normalizes
governance and OpenSSF reports as external evidence. Branch-flow is ordinary
subject-bound task evidence produced by the compensating Woodpecker check. The
policy exposes `merge_admission`, `promotion_admission`, and
`verification_decision`; each entrypoint validates the exact profile evidence
set, subject SHA, repository and branch, pipeline run, producer, contract/input
digests, resolved execution scope, and validity interval. Missing, malformed,
future-dated, stale, cross-subject, or failed evidence is a denial. OPA consumes
structured evidence only and does not interpret raw CI logs. Its decision is a
CI admission verdict; on the declared GitHub Free private repository it has no
provider authority to block a merge or direct push.

OpenSSF is modeled as repository-posture evidence rather than functional
commit verification. Its source commit stays in the evidence, but promotion
matches repository and branch plus the configured freshness window. Set
`CICD_OPENSSF_EVIDENCE_PATH` to evaluate an externally retained scheduled/main
snapshot instead of the default report path. The governance runner also skips
its live Scorecard call when that variable is set; without it, main verification
keeps live collection as a fail-closed migration fallback.

Dependency-cruiser config mapping is also policy input. The generated OPA input
copies `.tmp/governance/dependency-cruiser/config-fitness-report.json` to
`reports.dependencyCruiserConfig`, and `dependency_cruiser.rego` requires that
configured dependency-cruiser rules and mapped governance rule families stay in
sync before `dependency_cruiser_allow` can pass.

`catalog.rego` also requires every governance catalog rule to declare
source-of-truth metadata: `sourceOfTruth`, `failureHandling`, `constraintType`,
`decisionLayer`, `controlStrength`, and `replacementCandidateFor`.

## Runtime Prerequisite

Install the `opa` CLI through
`governance/toolchain/install-governance-policy-tools.mjs` to execute the Rego
policy directly from the fixed governance-local path:

```text
governance/toolchain/opa/bin/opa
```

If the CLI is absent outside strict policy-tooling mode, the
wrapper keeps the run report-only, records `opa-cli-unavailable`, and evaluates
the same governance input with a local equivalent check so the report surface
remains useful.

In Woodpecker governance policy runs, `opa eval` is required. A missing CLI or a
broken Rego evaluation fails the policy-tooling workflow because the toolchain
evidence is incomplete.

## Promotion Rule

Do not connect this pilot to runtime authorization, Kubernetes, deployment, or
GitHub enforcement in this branch. Promote only after policy readability,
maintainability, and overlap with Node scripts are reviewed.
