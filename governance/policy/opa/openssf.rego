package collab.governance

openssf_policy_input := object.get(input.reports, "openssfPolicyInput", {})

openssf_live_evidence if {
  openssf_policy_input.status == "executed"
  openssf_policy_input.runContext == "woodpecker"
}

openssf_check_score(name) := score if {
  score := openssf_policy_input.checks[name]
}

openssf_thresholds := {
  "Branch-Protection": 7,
  "Code-Review": 8,
  "Token-Permissions": 8
}

openssf_threshold_violation[violation] if {
  minimum := openssf_thresholds[name]
  not openssf_check_score(name)
  violation := {
    "check": name,
    "minimum": minimum,
    "actual": null,
    "reason": "OpenSSF Scorecard check is missing"
  }
}

openssf_threshold_violation[violation] if {
  minimum := openssf_thresholds[name]
  actual := openssf_check_score(name)
  actual < minimum
  violation := {
    "check": name,
    "minimum": minimum,
    "actual": actual,
    "reason": "OpenSSF Scorecard check is below project threshold"
  }
}

default openssf_allow := false

openssf_allow if {
  openssf_live_evidence
  openssf_policy_input.score >= 7
  count(openssf_threshold_violation) == 0
}
