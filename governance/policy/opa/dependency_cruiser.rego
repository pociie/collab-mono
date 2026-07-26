package collab.governance

dependency_cruiser_report := object.get(input.reports, "dependencyCruiser", {})
dependency_cruiser_config_report := object.get(input.reports, "dependencyCruiserConfig", {})
dependency_cruiser_layer_parity_report := object.get(input.reports, "dependencyCruiserLayerParity", {})

dependency_cruiser_new_violation[violation] if {
  violation := dependency_cruiser_report.newViolations[_]
}

dependency_cruiser_strict_violation[violation] if {
  rule := input.rules[_]
  rule.sourceOfTruth == "dependency-cruiser"
  rule.currentMode == "strict"
  rule.blocking == true
  family := dependency_cruiser_report.ruleFamilies[_]
  family_matches_rule(rule, family)
  family.violationCount > 0
  violation := {
    "ruleId": rule.id,
    "toolRuleFamily": rule.toolRuleFamily,
    "dependencyCruiserRule": family.rule,
    "violationCount": family.violationCount,
    "newViolationCount": family.newViolationCount
  }
}

family_matches_rule(rule, family) if {
  rule.toolRuleFamily == "all"
}

family_matches_rule(rule, family) if {
  family.rule == rule.toolRuleFamily
}

family_matches_rule(rule, family) if {
  family.constraintFamily == rule.toolRuleFamily
}

family_matches_rule(rule, family) if {
  family.governanceRuleId == rule.id
}

default dependency_cruiser_allow := false

dependency_cruiser_allow if {
  dependency_cruiser_config_allow
  dependency_cruiser_report.reportOnly == true
  dependency_cruiser_report.newViolationCount == 0
  count(dependency_cruiser_strict_violation) == 0
  dependency_cruiser_layer_parity_requirement_allow
}

default dependency_cruiser_config_allow := false

dependency_cruiser_config_allow if {
  dependency_cruiser_config_report.ok == true
  dependency_cruiser_config_report.configPath == "governance/tools/dependency-cruiser/dependency-cruiser.config.cjs"
  dependency_cruiser_config_report.ruleFamilyPath == "governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs"
  count(dependency_cruiser_config_report.configRuleNames) > 0
  count(dependency_cruiser_config_report.mappedRuleNames) == count(dependency_cruiser_config_report.configRuleNames)
  count(dependency_cruiser_config_report.governanceRuleIds) > 0
  count(dependency_cruiser_config_report.failures) == 0
}

dependency_cruiser_requires_layer_parity if {
  rule := input.rules[_]
  rule.id == "GOV-DEPGRAPH-LAYER-001"
  rule.sourceOfTruth == "dependency-cruiser"
  rule.currentMode == "strict"
  rule.blocking == true
}

default dependency_cruiser_layer_parity_requirement_allow := false

dependency_cruiser_layer_parity_requirement_allow if {
  not dependency_cruiser_requires_layer_parity
}

dependency_cruiser_layer_parity_requirement_allow if {
  dependency_cruiser_layer_parity_allow
}

default dependency_cruiser_layer_parity_allow := false

dependency_cruiser_layer_parity_allow if {
  dependency_cruiser_layer_parity_report.ok == true
  dependency_cruiser_layer_parity_report.status == "parity-clean"
  dependency_cruiser_layer_parity_report.strictPromotionCandidate == true
  dependency_cruiser_layer_parity_report.dependencyCruiser.layerViolationCount == 0
  dependency_cruiser_layer_parity_report.dependencyCruiser.layerNewViolationCount == 0
}
