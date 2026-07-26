package collab.governance

cicd_workflow := object.get(input.cicd, "governanceWorkflow", {})
vercel_env_manifest := object.get(input.cicd, "vercelEnvManifest", {})
cicd_run_mode := object.get(input.cicd, "runMode", {})
github_scorecard_token_preflight := object.get(input.cicd, "githubScorecardTokenPreflight", {})

cicd_missing[message] if {
  not cicd_workflow.present
  message := "governance workflow must exist"
}

cicd_missing[message] if {
  not cicd_workflow.hasOpenSsfLiveEnv
  message := "governance workflow must request live OpenSSF evidence"
}

cicd_missing[message] if {
  not cicd_workflow.hasPolicyCliEnv
  message := "governance workflow must require policy CLI mode"
}

cicd_missing[message] if {
  not cicd_workflow.hasGithubTokenSecret
  message := "governance workflow must inject github_token secret"
}

cicd_missing[message] if {
  not cicd_workflow.hasGovernanceToolchainPath
  message := "governance workflow must use governance toolchain bins"
}

cicd_missing[message] if {
  not cicd_workflow.runsGovernanceInventory
  message := "governance workflow must run governance inventory fitness"
}

cicd_missing[message] if {
  not cicd_workflow.runsDependencyCruiserConfig
  message := "governance workflow must run dependency-cruiser config fitness"
}

cicd_missing[message] if {
  not cicd_workflow.runsDependencyCruiser
  message := "governance workflow must run dependency-cruiser"
}

cicd_missing[message] if {
  not cicd_workflow.runsOpenSsf
  message := "governance workflow must run OpenSSF Scorecard"
}

cicd_missing[message] if {
  not cicd_workflow.runsOpa
  message := "governance workflow must run OPA"
}

cicd_missing[message] if {
  not cicd_workflow.runsGovernanceCompletion
  message := "governance workflow must run governance completion report"
}

cicd_missing[message] if {
  not cicd_workflow.validatesPolicyTooling
  message := "governance workflow must validate policy tooling"
}

cicd_missing[message] if {
  not cicd_workflow.governanceEvidenceSequenceOrdered
  message := "governance workflow must run evidence commands in required order"
}

cicd_missing[message] if {
  not vercel_env_manifest.present
  message := "Vercel env manifest must exist"
}

cicd_missing[message] if {
  not vercel_env_manifest.gatewayRuntimeComplete
  message := "Vercel manifest must own gateway runtime values"
}

cicd_missing[message] if {
  not vercel_env_manifest.woodpeckerSecretSourceComplete
  message := "Vercel manifest must own Woodpecker repository secret source values"
}

cicd_missing[message] if {
  not vercel_env_manifest.woodpeckerSecretOperatorComplete
  message := "Vercel manifest must own Woodpecker secret operator values"
}

cicd_missing[message] if {
  not vercel_env_manifest.remoteCacheSecretSourceComplete
  message := "Vercel manifest must own Remote Cache secret source values"
}

cicd_missing[message] if {
  not vercel_env_manifest.noVercelCiExecutionOwnership
  message := "Vercel manifest must not own CI execution"
}

cicd_missing[message] if {
  not vercel_env_manifest.noVercelOpenSsfExecutionConsumer
  message := "Vercel manifest must not route OpenSSF execution through gateway runtime"
}

cicd_missing[message] if {
  not github_scorecard_token_preflight.present
  message := "GitHub Scorecard token preflight report must exist"
}

cicd_missing[message] if {
  not github_scorecard_token_preflight.repoFullName
  message := "GitHub Scorecard token preflight must resolve repository full name"
}

cicd_missing[message] if {
  cicd_run_mode.requireLiveOpenSsf
  not github_scorecard_token_preflight.hasTokenValue
  message := "GitHub Scorecard token preflight must have token value in live OpenSSF mode"
}

cicd_missing[message] if {
  cicd_run_mode.requireLiveOpenSsf
  github_scorecard_token_preflight.restRepo != "pass"
  message := "GitHub Scorecard token preflight must pass REST repository lookup in live OpenSSF mode"
}

cicd_missing[message] if {
  cicd_run_mode.requireLiveOpenSsf
  github_scorecard_token_preflight.restCommits != "pass"
  message := "GitHub Scorecard token preflight must pass REST commit list lookup in live OpenSSF mode"
}

cicd_missing[message] if {
  cicd_run_mode.requireLiveOpenSsf
  github_scorecard_token_preflight.graphqlCommitHistory != "pass"
  message := "GitHub Scorecard token preflight must pass GraphQL commit history lookup in live OpenSSF mode"
}

default cicd_allow := false

cicd_allow if {
  count(cicd_missing) == 0
}
