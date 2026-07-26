# Refactor Coupling Report

Generated: 2026-07-19T06:30:09.913Z

## Summary

- Average score: 90
- Modules: 25
- Cycles: 2
- Forbidden dependencies: 0
- Encapsulation violations: 0
- Hotspots: 80
- Fitness failures: 1

## Modules

| Module | Score | Fan-in | Fan-out | Instability | Abstractness | Distance | Cycles | Violations | Fitness |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| feature-agent-runtime | 94 | 4 | 0 | 0 | 0.463 | 0.537 | 0 | 0 | pass |
| feature-conversation | 34 | 3 | 2 | 0.4 | 0.281 | 0.319 | 0 | 0 | fail |
| feature-team-collaboration | 100 | 1 | 1 | 0.5 | 0.477 | 0.023 | 0 | 0 | pass |
| feature-workspace-model | 94 | 2 | 2 | 0.5 | 0.522 | 0.022 | 0 | 0 | pass |
| app-team-api | 100 | 2 | 2 | 0.5 | 0.414 | 0.086 | 0 | 0 | pass |
| app-workspace-api | 100 | 1 | 2 | 0.667 | 0.418 | 0.085 | 0 | 0 | pass |
| app-chat-gateway | 94 | 0 | 3 | 1 | 0.563 | 0.563 | 0 | 0 | pass |
| service-plugin-catalog | 95 | 2 | 0 | 0 | 0.484 | 0.516 | 0 | 0 | pass |
| service-provenance | 100 | 0 | 2 | 1 | 0.292 | 0.292 | 0 | 0 | pass |
| service-reporting | 91 | 1 | 1 | 0.5 | 0.301 | 0.199 | 0 | 0 | pass |
| app-design-preview | 87 | 2 | 0 | 0 | 0.205 | 0.795 | 0 | 0 | pass |
| app-design-tooling | 100 | 0 | 1 | 1 | 0.2 | 0.2 | 0 | 0 | pass |
| app-display-system | 89 | 5 | 0 | 0 | 0.288 | 0.712 | 0 | 0 | pass |
| app-plugin-catalog | 100 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | pass |
| app-tool-runtime | 93 | 4 | 1 | 0.2 | 0.215 | 0.585 | 0 | 0 | pass |
| app-infra | 90 | 0 | 0 | 0 | 0.313 | 0.687 | 0 | 0 | pass |
| woodpecker-gateway | 81 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | warn |
| tool-agent-runtime-observer | 100 | 0 | 3 | 1 | 0.251 | 0.251 | 0 | 0 | pass |
| tool-design-editor | 80 | 0 | 3 | 1 | 0.272 | 0.272 | 1 | 0 | warn |
| app-metrix-observer | 90 | 0 | 0 | 0 | 0.333 | 0.667 | 0 | 0 | pass |
| app-web-react | 75 | 0 | 7 | 1 | 0.404 | 0.404 | 1 | 0 | warn |
| app-web-shared | 100 | 0 | 1 | 1 | 0.362 | 0.362 | 0 | 0 | pass |
| config | 81 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | warn |
| e2e | 94 | 0 | 1 | 1 | 0.538 | 0.538 | 0 | 0 | pass |
| engine | 88 | 5 | 0 | 0 | 0.25 | 0.75 | 0 | 0 | pass |

## Fitness

- **not_configured** feature-agent-runtime: `` - No module fitness command configured.
- **not_configured** feature-conversation: `` - No module fitness command configured.
- **not_configured** feature-team-collaboration: `` - No module fitness command configured.
- **not_configured** feature-workspace-model: `` - No module fitness command configured.
- **not_configured** app-team-api: `` - No module fitness command configured.
- **not_configured** app-workspace-api: `` - No module fitness command configured.
- **not_configured** app-chat-gateway: `` - No module fitness command configured.
- **not_configured** service-plugin-catalog: `` - No module fitness command configured.
- **not_configured** service-provenance: `` - No module fitness command configured.
- **not_configured** service-reporting: `` - No module fitness command configured.
- **not_configured** app-design-preview: `` - No module fitness command configured.
- **not_configured** app-design-tooling: `` - No module fitness command configured.
- **not_configured** app-display-system: `` - No module fitness command configured.
- **not_configured** app-plugin-catalog: `` - No module fitness command configured.
- **not_configured** app-tool-runtime: `` - No module fitness command configured.
- **not_configured** app-infra: `` - No module fitness command configured.
- **not_configured** woodpecker-gateway: `` - No module fitness command configured.
- **not_configured** tool-agent-runtime-observer: `` - No module fitness command configured.
- **not_configured** tool-design-editor: `` - No module fitness command configured.
- **not_configured** app-metrix-observer: `` - No module fitness command configured.
- **not_configured** app-web-react: `` - No module fitness command configured.
- **not_configured** app-web-shared: `` - No module fitness command configured.
- **not_configured** config: `` - No module fitness command configured.
- **not_configured** e2e: `` - No module fitness command configured.
- **not_configured** engine: `` - No module fitness command configured.
- **fail** governance: `node governance/governance-fitness.mjs` - - strict mode treats warnings as failures

## Hotspots

- **warning** app-web-react: `apps/web/react/src/pages/dashboard/components/workspace/mission-editor-modal.tsx` large_file 3097/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/chat-runtime-context.test.ts` large_file 2937/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/handoff/handoff-package.ts` large_file 1880/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/confidence/runtime-task-profile.ts` large_file 1728/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/tool-capability-set.test.ts` large_file 1579/320 - Split responsibilities while preserving public wrappers.
- **warning** app-chat-gateway: `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` large_file 1541/320 - Split responsibilities while preserving public wrappers.
- **warning** app-metrix-observer: `apps/web/metrix-observer/src/main.tsx` large_file 1472/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/agent-runtime-driver.test.ts` large_file 1464/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts` large_file 1302/320 - Split responsibilities while preserving public wrappers.
- **warning** app-web-react: `apps/web/react/src/pages/workspace/components/chat/OrchestratorChat.client.tsx` large_file 1279/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/confidence/runtime-task-profile.test.ts` large_file 1256/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/runtime-preparation.test.ts` large_file 1252/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/quality/workflow-quality-profile.ts` large_file 1209/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/runtime-preparation-trace.test.ts` large_file 1187/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/runtime-collaboration.test.ts` large_file 1083/320 - Split responsibilities while preserving public wrappers.
- **warning** tool-design-editor: `apps/tools/design-editor/src/panels/DesignControlsPanel.tsx` large_file 1072/320 - Split responsibilities while preserving public wrappers.
- **warning** tool-agent-runtime-observer: `apps/tools/agent-runtime-observer/src/observerModel.ts` large_file 1043/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/handoff-package.test.ts` large_file 1041/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/read-model.ts` large_file 1040/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/execution-configuration.test.ts` large_file 1040/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/context-package/context-package.ts` large_file 1033/320 - Split responsibilities while preserving public wrappers.
- **warning** app-chat-gateway: `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/index.ts` large_file 996/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts` large_file 968/320 - Split responsibilities while preserving public wrappers.
- **warning** app-chat-gateway: `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` large_file 945/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/trace/runtime-preparation-trace.ts` large_file 940/320 - Split responsibilities while preserving public wrappers.
- **warning** tool-design-editor: `apps/tools/design-editor/src/settings-model/modulePriorityPropertyRegistry.ts` large_file 917/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/test/decision-gate.test.ts` large_file 901/320 - Split responsibilities while preserving public wrappers.
- **warning** app-web-react: `apps/web/react/src/pages/workspace/components/workflow/WorkflowAgentPanel.tsx` large_file 859/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/confidence/execution-confidence-evaluator.ts` large_file 846/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `apps/components/core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-materialization.ts` large_file 840/320 - Split responsibilities while preserving public wrappers.

