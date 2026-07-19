package collab.governance

valid_dependency_cruiser_config_report := {
  "ok": true,
  "configPath": "governance/tools/dependency-cruiser/dependency-cruiser.config.cjs",
  "ruleFamilyPath": "governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs",
  "configRuleNames": [
    "no-circular-dependencies",
    "domain-must-not-depend-on-adapters"
  ],
  "mappedRuleNames": [
    "no-circular-dependencies",
    "domain-must-not-depend-on-adapters"
  ],
  "governanceRuleIds": [
    "GOV-DEPGRAPH-CYCLE-001",
    "GOV-DEPGRAPH-LAYER-001"
  ],
  "failures": []
}

test_report_only_rule_can_be_promoted_when_owned if {
  allow_strict_promotion with input as {
    "rule": {
      "currentMode": "report-only",
      "owner": "project-structure",
      "promotionCriteria": "reviewed",
      "waiverPolicy": "expiry-bound",
      "evidence": ["catalog"]
    },
    "waivers": []
  }
}

test_openssf_allows_reviewed_thresholds if {
  openssf_allow with input as {
    "reports": {
      "openssfPolicyInput": {
        "status": "executed",
        "runContext": "woodpecker",
        "score": 8.2,
        "checks": {
          "Branch-Protection": 7,
          "Code-Review": 8,
          "Token-Permissions": 8
        }
      }
    }
  }
}

test_openssf_blocks_missing_live_evidence if {
  not openssf_allow with input as {
    "reports": {
      "openssfPolicyInput": {
        "status": "skipped-by-default",
        "runContext": "local",
        "score": null,
        "checks": {}
      }
    }
  }
}

test_openssf_blocks_local_live_evidence_for_private_repo_policy if {
  not openssf_allow with input as {
    "reports": {
      "openssfPolicyInput": {
        "status": "executed",
        "runContext": "local",
        "score": 9,
        "checks": {
          "Branch-Protection": 9,
          "Code-Review": 9,
          "Token-Permissions": 9
        }
      }
    }
  }
}

test_cicd_allows_governance_workflow_contract if {
  cicd_allow with input as {
    "cicd": {
      "runMode": {
        "requireLiveOpenSsf": false
      },
      "governanceWorkflow": {
        "present": true,
        "hasOpenSsfLiveEnv": true,
        "hasPolicyCliEnv": true,
        "hasGithubTokenSecret": true,
        "hasGovernanceToolchainPath": true,
        "runsGovernanceInventory": true,
        "runsDependencyCruiserConfig": true,
        "runsDependencyCruiser": true,
        "runsOpenSsf": true,
        "runsOpa": true,
        "runsGovernanceCompletion": true,
        "validatesPolicyTooling": true,
        "governanceEvidenceSequenceOrdered": true
      },
      "githubScorecardTokenPreflight": {
        "present": true,
        "repoFullName": "pociie/collab-mono",
        "hasTokenValue": false,
        "restRepo": null,
        "restCommits": null,
        "graphqlCommitHistory": null
      },
      "vercelEnvManifest": {
        "present": true,
        "gatewayRuntimeComplete": true,
        "woodpeckerSecretSourceComplete": true,
        "woodpeckerSecretOperatorComplete": true,
        "remoteCacheSecretSourceComplete": true,
        "noVercelCiExecutionOwnership": true,
        "noVercelOpenSsfExecutionConsumer": true
      }
    }
  }
}

test_cicd_blocks_reordered_governance_evidence_sequence if {
  not cicd_allow with input as {
    "cicd": {
      "runMode": {
        "requireLiveOpenSsf": false
      },
      "governanceWorkflow": {
        "present": true,
        "hasOpenSsfLiveEnv": true,
        "hasPolicyCliEnv": true,
        "hasGithubTokenSecret": true,
        "hasGovernanceToolchainPath": true,
        "runsGovernanceInventory": true,
        "runsDependencyCruiserConfig": true,
        "runsDependencyCruiser": true,
        "runsOpenSsf": true,
        "runsOpa": true,
        "runsGovernanceCompletion": true,
        "validatesPolicyTooling": true,
        "governanceEvidenceSequenceOrdered": false
      },
      "githubScorecardTokenPreflight": {
        "present": true,
        "repoFullName": "pociie/collab-mono",
        "hasTokenValue": false,
        "restRepo": null,
        "restCommits": null,
        "graphqlCommitHistory": null
      },
      "vercelEnvManifest": {
        "present": true,
        "gatewayRuntimeComplete": true,
        "woodpeckerSecretSourceComplete": true,
        "woodpeckerSecretOperatorComplete": true,
        "remoteCacheSecretSourceComplete": true,
        "noVercelCiExecutionOwnership": true,
        "noVercelOpenSsfExecutionConsumer": true
      }
    }
  }
}

test_cicd_reports_reordered_governance_evidence_sequence if {
  cicd_missing["governance workflow must run evidence commands in required order"] with input as {
    "cicd": {
      "runMode": {
        "requireLiveOpenSsf": false
      },
      "governanceWorkflow": {
        "present": true,
        "hasOpenSsfLiveEnv": true,
        "hasPolicyCliEnv": true,
        "hasGithubTokenSecret": true,
        "hasGovernanceToolchainPath": true,
        "runsGovernanceInventory": true,
        "runsDependencyCruiserConfig": true,
        "runsDependencyCruiser": true,
        "runsOpenSsf": true,
        "runsOpa": true,
        "runsGovernanceCompletion": true,
        "validatesPolicyTooling": true,
        "governanceEvidenceSequenceOrdered": false
      },
      "githubScorecardTokenPreflight": {
        "present": true,
        "repoFullName": "pociie/collab-mono",
        "hasTokenValue": false,
        "restRepo": null,
        "restCommits": null,
        "graphqlCommitHistory": null
      },
      "vercelEnvManifest": {
        "present": true,
        "gatewayRuntimeComplete": true,
        "woodpeckerSecretSourceComplete": true,
        "woodpeckerSecretOperatorComplete": true,
        "remoteCacheSecretSourceComplete": true,
        "noVercelCiExecutionOwnership": true,
        "noVercelOpenSsfExecutionConsumer": true
      }
    }
  }
}

test_cicd_blocks_vercel_ci_execution_ownership if {
  not cicd_allow with input as {
    "cicd": {
      "runMode": {
        "requireLiveOpenSsf": false
      },
      "governanceWorkflow": {
        "present": true,
        "hasOpenSsfLiveEnv": true,
        "hasPolicyCliEnv": true,
        "hasGithubTokenSecret": true,
        "hasGovernanceToolchainPath": true,
        "runsGovernanceInventory": true,
        "runsDependencyCruiserConfig": true,
        "runsDependencyCruiser": true,
        "runsOpenSsf": true,
        "runsOpa": true,
        "runsGovernanceCompletion": true,
        "validatesPolicyTooling": true,
        "governanceEvidenceSequenceOrdered": true
      },
      "githubScorecardTokenPreflight": {
        "present": true,
        "repoFullName": "pociie/collab-mono",
        "hasTokenValue": false,
        "restRepo": null,
        "restCommits": null,
        "graphqlCommitHistory": null
      },
      "vercelEnvManifest": {
        "present": true,
        "gatewayRuntimeComplete": true,
        "woodpeckerSecretSourceComplete": true,
        "woodpeckerSecretOperatorComplete": true,
        "remoteCacheSecretSourceComplete": true,
        "noVercelCiExecutionOwnership": false,
        "noVercelOpenSsfExecutionConsumer": true
      }
    }
  }
}

test_cicd_requires_scorecard_token_preflight_in_live_mode if {
  not cicd_allow with input as {
    "cicd": {
      "runMode": {
        "requireLiveOpenSsf": true
      },
      "governanceWorkflow": {
        "present": true,
        "hasOpenSsfLiveEnv": true,
        "hasPolicyCliEnv": true,
        "hasGithubTokenSecret": true,
        "hasGovernanceToolchainPath": true,
        "runsGovernanceInventory": true,
        "runsDependencyCruiserConfig": true,
        "runsDependencyCruiser": true,
        "runsOpenSsf": true,
        "runsOpa": true,
        "runsGovernanceCompletion": true,
        "validatesPolicyTooling": true,
        "governanceEvidenceSequenceOrdered": true
      },
      "githubScorecardTokenPreflight": {
        "present": true,
        "repoFullName": "pociie/collab-mono",
        "hasTokenValue": false,
        "restRepo": null,
        "restCommits": null,
        "graphqlCommitHistory": null
      },
      "vercelEnvManifest": {
        "present": true,
        "gatewayRuntimeComplete": true,
        "woodpeckerSecretSourceComplete": true,
        "woodpeckerSecretOperatorComplete": true,
        "remoteCacheSecretSourceComplete": true,
        "noVercelCiExecutionOwnership": true,
        "noVercelOpenSsfExecutionConsumer": true
      }
    }
  }
}

test_cicd_allows_scorecard_token_preflight_in_live_mode if {
  cicd_allow with input as {
    "cicd": {
      "runMode": {
        "requireLiveOpenSsf": true
      },
      "governanceWorkflow": {
        "present": true,
        "hasOpenSsfLiveEnv": true,
        "hasPolicyCliEnv": true,
        "hasGithubTokenSecret": true,
        "hasGovernanceToolchainPath": true,
        "runsGovernanceInventory": true,
        "runsDependencyCruiserConfig": true,
        "runsDependencyCruiser": true,
        "runsOpenSsf": true,
        "runsOpa": true,
        "runsGovernanceCompletion": true,
        "validatesPolicyTooling": true,
        "governanceEvidenceSequenceOrdered": true
      },
      "githubScorecardTokenPreflight": {
        "present": true,
        "repoFullName": "pociie/collab-mono",
        "hasTokenValue": true,
        "restRepo": "pass",
        "restCommits": "pass",
        "graphqlCommitHistory": "pass"
      },
      "vercelEnvManifest": {
        "present": true,
        "gatewayRuntimeComplete": true,
        "woodpeckerSecretSourceComplete": true,
        "woodpeckerSecretOperatorComplete": true,
        "remoteCacheSecretSourceComplete": true,
        "noVercelCiExecutionOwnership": true,
        "noVercelOpenSsfExecutionConsumer": true
      }
    }
  }
}

test_dependency_cruiser_allows_stable_baseline if {
  dependency_cruiser_allow with input as {
    "reports": {
      "dependencyCruiserConfig": valid_dependency_cruiser_config_report,
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 0,
        "newViolations": []
      }
    }
  }
}

test_dependency_cruiser_blocks_new_findings if {
  not dependency_cruiser_allow with input as {
    "reports": {
      "dependencyCruiserConfig": valid_dependency_cruiser_config_report,
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 1,
        "newViolations": [
          {
            "rule": "no-circular-dependencies",
            "from": "a.ts",
            "to": "b.ts"
          }
        ]
      }
    }
  }
}

test_dependency_cruiser_allows_strict_clean_family if {
  dependency_cruiser_allow with input as {
    "rules": [
      {
        "id": "GOV-DEPGRAPH-PROD-TEST-001",
        "sourceOfTruth": "dependency-cruiser",
        "currentMode": "strict",
        "blocking": true,
        "toolRuleFamily": "production-code-must-not-import-tests"
      }
    ],
    "reports": {
      "dependencyCruiserConfig": valid_dependency_cruiser_config_report,
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 0,
        "newViolations": [],
        "ruleFamilies": [
          {
            "rule": "production-code-must-not-import-tests",
            "violationCount": 0,
            "newViolationCount": 0
          }
        ]
      }
    }
  }
}

test_dependency_cruiser_blocks_strict_family_violation if {
  dependency_cruiser_strict_violation[_] with input as {
    "rules": [
      {
        "id": "GOV-DEPGRAPH-PROD-TEST-001",
        "sourceOfTruth": "dependency-cruiser",
        "currentMode": "strict",
        "blocking": true,
        "toolRuleFamily": "production-code-must-not-import-tests"
      }
    ],
    "reports": {
      "dependencyCruiserConfig": valid_dependency_cruiser_config_report,
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 0,
        "newViolations": [],
        "ruleFamilies": [
          {
            "rule": "production-code-must-not-import-tests",
            "violationCount": 1,
            "newViolationCount": 1
          }
        ]
      }
    }
  }
}

test_dependency_cruiser_allows_strict_layer_with_clean_parity if {
  dependency_cruiser_allow with input as {
    "rules": [
      {
        "id": "GOV-DEPGRAPH-LAYER-001",
        "sourceOfTruth": "dependency-cruiser",
        "currentMode": "strict",
        "blocking": true,
        "toolRuleFamily": "hexagonal-layer-direction"
      }
    ],
    "reports": {
      "dependencyCruiserConfig": valid_dependency_cruiser_config_report,
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 0,
        "newViolations": [],
        "ruleFamilies": [
          {
            "rule": "domain-must-not-depend-on-adapters",
            "constraintFamily": "hexagonal-layer-direction",
            "governanceRuleId": "GOV-DEPGRAPH-LAYER-001",
            "violationCount": 0,
            "newViolationCount": 0
          }
        ]
      },
      "dependencyCruiserLayerParity": {
        "ok": true,
        "status": "parity-clean",
        "strictPromotionCandidate": true,
        "dependencyCruiser": {
          "layerViolationCount": 0,
          "layerNewViolationCount": 0
        }
      }
    }
  }
}

test_dependency_cruiser_blocks_strict_layer_without_clean_parity if {
  not dependency_cruiser_allow with input as {
    "rules": [
      {
        "id": "GOV-DEPGRAPH-LAYER-001",
        "sourceOfTruth": "dependency-cruiser",
        "currentMode": "strict",
        "blocking": true,
        "toolRuleFamily": "hexagonal-layer-direction"
      }
    ],
    "reports": {
      "dependencyCruiserConfig": valid_dependency_cruiser_config_report,
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 0,
        "newViolations": [],
        "ruleFamilies": []
      },
      "dependencyCruiserLayerParity": {
        "ok": false,
        "status": "parity-drift",
        "strictPromotionCandidate": false,
        "dependencyCruiser": {
          "layerViolationCount": 0,
          "layerNewViolationCount": 0
        }
      }
    }
  }
}

test_dependency_cruiser_blocks_unmapped_config_rule if {
  not dependency_cruiser_allow with input as {
    "reports": {
      "dependencyCruiserConfig": {
        "ok": true,
        "configPath": "governance/tools/dependency-cruiser/dependency-cruiser.config.cjs",
        "ruleFamilyPath": "governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs",
        "configRuleNames": [
          "no-circular-dependencies",
          "unmapped-import-rule"
        ],
        "mappedRuleNames": [
          "no-circular-dependencies"
        ],
        "governanceRuleIds": [
          "GOV-DEPGRAPH-CYCLE-001"
        ],
        "failures": []
      },
      "dependencyCruiser": {
        "reportOnly": true,
        "newViolationCount": 0,
        "newViolations": []
      }
    }
  }
}

test_catalog_blocks_blocking_security_without_live_openssf if {
  catalog_violation[_] with input as {
    "rules": [
      {
        "id": "GOV-SECURITY-HARD-001",
        "category": "security",
        "currentMode": "strict",
        "blocking": true,
        "owner": "project-structure",
        "evidence": ["scorecard"],
        "promotionCriteria": "reviewed",
        "waiverPolicy": "expiry-bound"
      }
    ],
    "reports": {
      "openssfScorecard": {
        "status": "skipped-by-default",
        "checks": []
      }
    }
  }
}

test_catalog_blocks_strict_security_without_live_openssf_even_when_not_blocking if {
  catalog_violation[violation] with input as {
    "rules": [
      {
        "id": "GOV-SECURITY-STRICT-001",
        "category": "security",
        "currentMode": "strict",
        "blocking": false,
        "owner": "project-structure",
        "evidence": ["scorecard"],
        "promotionCriteria": "reviewed",
        "waiverPolicy": "expiry-bound",
        "sourceOfTruth": "openssf-scorecard",
        "failureHandling": "warning",
        "constraintType": "security-posture",
        "decisionLayer": "team",
        "controlStrength": "L",
        "replacementCandidateFor": []
      }
    ],
    "reports": {
      "openssfPolicyInput": {
        "status": "skipped-by-default",
        "runContext": "local",
        "checks": {}
      }
    }
  }

  violation.ruleId == "GOV-SECURITY-STRICT-001"
  violation.field == "openssf-live-evidence"
}

test_catalog_blocks_rule_without_source_of_truth_metadata if {
  catalog_violation[_] with input as {
    "rules": [
      {
        "id": "GOV-MISSING-METADATA-001",
        "currentMode": "report-only",
        "blocking": false,
        "evidence": ["governance/catalog/governance-rule-catalog.json"],
        "replacementCandidateFor": []
      }
    ],
    "reports": {
      "openssfPolicyInput": {
        "status": "skipped-by-default",
        "runContext": "local",
        "checks": {}
      }
    }
  }
}
