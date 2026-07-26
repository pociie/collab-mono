# Ask for additional planning details

## Routing Knowledge Metadata

- id: scenario.planning-info-request
- kind: routing_scenario
- sourcePath: resources/fixtures/routing/routing-scenarios.json
- scenarioId: planning-info-request
- tags: approval, coordination, design-artifact, plan-inspection, routing
- policyHints: design_artifact_requests_should_preserve_artifact_expectations

## Headings

- none

## Excerpt

Ask for additional planning details 구체적인 계획을 수립하고 싶은데 필요한 정보가 있으면 템플릿을 통해 먼저 질문해줘. Expected: {"routeKind":"model_response","topology":"human_interrupt","approvalRequired":false,"surfaceKinds":["clarification_request"]} Structured judgement: {"primaryIntent":"plan","workflowTopology":"human_interrupt","actionAuthority":"plan_only","complexity":"open_ended","risk":"low","needsHumanDecision":true,"needsMoreContext":true

## Search Text

Ask for additional planning details 구체적인 계획을 수립하고 싶은데 필요한 정보가 있으면 템플릿을 통해 먼저 질문해줘. Expected: {"routeKind":"model_response","topology":"human_interrupt","approvalRequired":false,"surfaceKinds":["clarification_request"]} Structured judgement: {"primaryIntent":"plan","workflowTopology":"human_interrupt","actionAuthority":"plan_only","complexity":"open_ended","risk":"low","needsHumanDecision":true,"needsMoreContext":true,"selectedAgentIds":["orchestrator"],"requiredCapabilities":["conversation.respond","template.prompt"],"requiredContextKinds":["planning_preferences"],"recommendedModelTier":"default","confidence":0.88,"reasoning":"The user wants a planning conversation that can request missing information through a template."}
