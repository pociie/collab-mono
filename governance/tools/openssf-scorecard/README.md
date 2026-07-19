# OpenSSF Scorecard Governance Report

## Purpose

This tool records report-only security and supply-chain posture evidence.
OpenSSF Scorecard results should feed the governance scorecard by individual
check, not by aggregate score alone.

## Command

```sh
npm run fitness:openssf-scorecard:report
```

By default, the command records local CLI availability without running a live
remote scan. The Woodpecker governance policy workflow installs the CLI into
`governance/toolchain/openssf-scorecard/bin`, exports the governance-local
toolchain path, and runs the live scan with `GOVERNANCE_RUN_OPENSSF=1`.

To install or verify the required project-local CLI, use:

```sh
node governance/toolchain/install-governance-policy-tools.mjs
export PATH="$PWD/governance/toolchain/openssf-scorecard/bin:$PWD/governance/toolchain/opa/bin:$PATH"
scorecard version
```

To run the local CLI after installing Scorecard, use:

```sh
GOVERNANCE_RUN_OPENSSF=1 npm run fitness:openssf-scorecard:report
```

Set `GOVERNANCE_OPENSSF_REPO` to override the repository identifier. In
Woodpecker, the wrapper also accepts `CI_REPO` or `CI_REPO_NAME` and normalizes
`owner/repo` values to `github.com/owner/repo`.
Set `GOVERNANCE_REQUIRE_POLICY_CLI=1` when missing CLI tooling should fail the
run instead of recording advisory evidence.

## Output

```text
.tmp/governance/openssf-scorecard/scorecard.json
```

## Runtime Prerequisite

Install the OpenSSF Scorecard CLI locally through
`governance/toolchain/install-governance-policy-tools.mjs` or let Woodpecker run
that installer in `.woodpecker/ci-governance-policy.yml`.

The expected fixed binary path is:

```text
governance/toolchain/openssf-scorecard/bin/scorecard
```

If the CLI is absent outside strict policy-tooling mode, the wrapper remains
successful and records `cli-unavailable` as report-only evidence. If
`GOVERNANCE_REQUIRE_POLICY_CLI=1` is set, the wrapper fails because the
governance policy toolchain is incomplete.

## Promotion Rule

Do not promote the aggregate score as a hard gate. Promote only reviewed
individual checks with a known owner, false-positive policy, and waiver path.
