package collab.governance

catalog_required_metadata_fields := [
  "sourceOfTruth",
  "failureHandling",
  "constraintType",
  "decisionLayer",
  "controlStrength"
]

catalog_violation[violation] if {
  rule := input.rules[_]
  field := catalog_required_metadata_fields[_]
  not rule[field]
  violation := {
    "ruleId": rule.id,
    "field": field,
    "reason": "governance rules must declare source-of-truth metadata"
  }
}

catalog_violation[violation] if {
  rule := input.rules[_]
  not is_array(rule.replacementCandidateFor)
  violation := {
    "ruleId": rule.id,
    "field": "replacementCandidateFor",
    "reason": "governance rules must declare replacement candidates as an array"
  }
}

catalog_violation[violation] if {
  rule := input.rules[_]
  rule.currentMode == "strict"
  not rule.owner
  violation := {
    "ruleId": rule.id,
    "field": "owner",
    "reason": "strict governance rules must declare an owner"
  }
}

catalog_violation[violation] if {
  rule := input.rules[_]
  rule.currentMode == "strict"
  count(rule.evidence) == 0
  violation := {
    "ruleId": rule.id,
    "field": "evidence",
    "reason": "strict governance rules must declare evidence"
  }
}

catalog_violation[violation] if {
  rule := input.rules[_]
  rule.currentMode == "strict"
  not rule.promotionCriteria
  violation := {
    "ruleId": rule.id,
    "field": "promotionCriteria",
    "reason": "strict governance rules must declare promotion criteria"
  }
}

catalog_violation[violation] if {
  rule := input.rules[_]
  rule.currentMode == "strict"
  not rule.waiverPolicy
  violation := {
    "ruleId": rule.id,
    "field": "waiverPolicy",
    "reason": "strict governance rules must declare a waiver policy"
  }
}

catalog_violation[violation] if {
  rule := input.rules[_]
  security_rule_requires_live_openssf(rule)
  not openssf_live_evidence
  violation := {
    "ruleId": rule.id,
    "field": "openssf-live-evidence",
    "reason": "strict or hard-gate security governance requires live OpenSSF Scorecard evidence"
  }
}

security_rule_requires_live_openssf(rule) if {
  rule.category == "security"
  rule.currentMode == "strict"
}

security_rule_requires_live_openssf(rule) if {
  rule.category == "security"
  rule.failureHandling == "strict"
}

security_rule_requires_live_openssf(rule) if {
  rule.category == "security"
  rule.failureHandling == "hard-gate"
}

security_rule_requires_live_openssf(rule) if {
  rule.category == "security"
  rule.blocking == true
}
