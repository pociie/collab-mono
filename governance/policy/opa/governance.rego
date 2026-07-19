package collab.governance

default allow_strict_promotion := false

allow_strict_promotion if {
  input.rule.currentMode == "report-only"
  input.rule.owner != ""
  input.rule.promotionCriteria != ""
  input.rule.waiverPolicy != ""
  count(input.rule.evidence) > 0
}

expired_waiver[waiver.ruleId] if {
  waiver := input.waivers[_]
  waiver.expired == true
}

external_tool_advisory if {
  input.rule.category == "security"
  input.rule.currentMode == "report-only"
  input.rule.blocking == false
}

default allow_governance_constraints := false

allow_governance_constraints if {
  count(catalog_violation) == 0
  count(expired_waiver) == 0
  dependency_cruiser_allow
  cicd_allow
}
