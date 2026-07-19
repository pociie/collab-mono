# Frontend design alternatives as three images

## Routing Knowledge Metadata

- id: scenario.frontend-design-three-images
- kind: routing_scenario
- sourcePath: resources/fixtures/routing/routing-scenarios.json
- scenarioId: frontend-design-three-images
- tags: approval, coordination, design-artifact, permission-gate, plan-inspection, routing, workspace-write
- policyHints: design_artifact_requests_should_preserve_artifact_expectations, subagent_permission_decision_should_create_coordination_surface, workspace_write_should_surface_permission_gate

## Headings

- none

## Excerpt

Frontend design alternatives as three images 프론트엔드의 작업 승인 패널 디자인 시안 3가지를 이미지 형태로 제공해줘. Expected: {"routeKind":"workspace_edit_plan","topology":"human_interrupt","approvalRequired":true,"surfaceKinds":["design_alternative_gallery","permission_gate"],"artifactKinds":["image"]} Structured judgement: {"primaryIntent":"edit_workspace","workflowTopology":"orchestrator_worker","actionAuthority":"write_after_approval","compl

## Search Text

Frontend design alternatives as three images 프론트엔드의 작업 승인 패널 디자인 시안 3가지를 이미지 형태로 제공해줘. Expected: {"routeKind":"workspace_edit_plan","topology":"human_interrupt","approvalRequired":true,"surfaceKinds":["design_alternative_gallery","permission_gate"],"artifactKinds":["image"]} Structured judgement: {"primaryIntent":"edit_workspace","workflowTopology":"orchestrator_worker","actionAuthority":"write_after_approval","complexity":"compound","risk":"medium","needsHumanDecision":true,"needsMoreContext":false,"selectedAgentIds":["design-subagent"],"requiredCapabilities":["design.generate.alternatives","artifact.preview"],"requiredContextKinds":["workspace_path"],"recommendedModelTier":"strong","confidence":0.91,"reasoning":"The user asks a subagent to provide three visual design alternatives before implementation."}
