# Refactor Coupling Report

Generated: 2026-07-01T22:43:22.724Z

## Summary

- Average score: 91
- Modules: 20
- Cycles: 1
- Forbidden dependencies: 0
- Encapsulation violations: 0
- Hotspots: 80
- Fitness failures: 0

## Modules

| Module | Score | Fan-in | Fan-out | Instability | Abstractness | Distance | Cycles | Violations | Fitness |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| app-chat-gateway | 98 | 0 | 3 | 1 | 0.418 | 0.418 | 0 | 0 | pass |
| app-plugin-catalog | 100 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | pass |
| app-provenance | 100 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | pass |
| app-report | 100 | 0 | 1 | 1 | 0.048 | 0.048 | 0 | 0 | pass |
| app-team-api | 95 | 0 | 3 | 1 | 0.512 | 0.512 | 0 | 0 | pass |
| app-workspace-api | 100 | 0 | 4 | 1 | 0.149 | 0.149 | 0 | 0 | pass |
| app-metrix-observer | 90 | 0 | 0 | 0 | 0.333 | 0.667 | 0 | 0 | pass |
| app-web-react | 78 | 0 | 5 | 1 | 0.414 | 0.414 | 1 | 0 | warn |
| app-web-shared | 92 | 0 | 0 | 0 | 0.391 | 0.609 | 0 | 0 | pass |
| e2e | 94 | 0 | 1 | 1 | 0.56 | 0.56 | 0 | 0 | pass |
| engine | 88 | 6 | 0 | 0 | 0.25 | 0.75 | 0 | 0 | pass |
| feature-agent-runtime | 95 | 4 | 0 | 0 | 0.471 | 0.529 | 0 | 0 | pass |
| feature-conversation | 34 | 3 | 2 | 0.4 | 0.278 | 0.322 | 0 | 0 | fail |
| feature-team-collaboration | 94 | 1 | 2 | 0.667 | 0.37 | 0.037 | 0 | 0 | pass |
| feature-workspace-model | 85 | 3 | 3 | 0.5 | 0.424 | 0.076 | 0 | 0 | pass |
| service-plugin-catalog | 95 | 2 | 0 | 0 | 0.484 | 0.516 | 0 | 0 | pass |
| service-provenance | 100 | 1 | 2 | 0.667 | 0.292 | 0.041 | 0 | 0 | pass |
| service-reporting | 91 | 2 | 1 | 0.333 | 0.344 | 0.323 | 0 | 0 | pass |
| team-contracts | 99 | 4 | 0 | 0 | 0.618 | 0.382 | 0 | 0 | pass |
| workspace-contracts | 100 | 3 | 0 | 0 | 0.694 | 0.306 | 0 | 0 | pass |

## Fitness

- **not_configured** app-chat-gateway: `` - No module fitness command configured.
- **not_configured** app-plugin-catalog: `` - No module fitness command configured.
- **not_configured** app-provenance: `` - No module fitness command configured.
- **not_configured** app-report: `` - No module fitness command configured.
- **not_configured** app-team-api: `` - No module fitness command configured.
- **not_configured** app-workspace-api: `` - No module fitness command configured.
- **not_configured** app-metrix-observer: `` - No module fitness command configured.
- **not_configured** app-web-react: `` - No module fitness command configured.
- **not_configured** app-web-shared: `` - No module fitness command configured.
- **not_configured** e2e: `` - No module fitness command configured.
- **not_configured** engine: `` - No module fitness command configured.
- **not_configured** feature-agent-runtime: `` - No module fitness command configured.
- **not_configured** feature-conversation: `` - No module fitness command configured.
- **not_configured** feature-team-collaboration: `` - No module fitness command configured.
- **not_configured** feature-workspace-model: `` - No module fitness command configured.
- **not_configured** service-plugin-catalog: `` - No module fitness command configured.
- **not_configured** service-provenance: `` - No module fitness command configured.
- **not_configured** service-reporting: `` - No module fitness command configured.
- **not_configured** team-contracts: `` - No module fitness command configured.
- **not_configured** workspace-contracts: `` - No module fitness command configured.
- **pass** governance: `node fitness/governance/governance-fitness.mjs` - [governance fitness] ok

## Hotspots

- **warning** app-chat-gateway: `app-chat-gateway` fitness_violation 3/2 - Fan-out increased from 2 to 3.
- **blocking** feature-conversation: `feature-conversation` fitness_violation 34/91 - Module score decreased from 91 to 34.
- **warning** feature-agent-runtime: `features/agent-runtime/test/chat-runtime-context.test.ts` large_file 2485/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/handoff/handoff-package.ts` large_file 1872/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/tool-capability-set.test.ts` large_file 1512/320 - Split responsibilities while preserving public wrappers.
- **warning** app-metrix-observer: `apps/web/metrix-observer/src/main.tsx` large_file 1472/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/confidence/runtime-task-profile.ts` large_file 1444/320 - Split responsibilities while preserving public wrappers.
- **warning** app-web-react: `apps/web/react/src/pages/workspace/components/chat/OrchestratorChat.client.tsx` large_file 1254/320 - Split responsibilities while preserving public wrappers.
- **warning** app-web-react: `apps/web/react/src/pages/dashboard/components/workspace/mission-editor-modal.tsx` large_file 1187/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/quality/workflow-quality-profile.ts` large_file 1102/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/confidence/runtime-task-profile.test.ts` large_file 1077/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/agent-runtime-driver.test.ts` large_file 1051/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/handoff-package.test.ts` large_file 1041/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/context-package/context-package.ts` large_file 1033/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/runtime-collaboration.test.ts` large_file 905/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/execution-configuration.test.ts` large_file 877/320 - Split responsibilities while preserving public wrappers.
- **warning** app-web-react: `apps/web/react/src/pages/workspace/components/workflow/WorkflowAgentPanel.tsx` large_file 859/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/decision-gate.test.ts` large_file 831/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/runtime-preparation.test.ts` large_file 819/320 - Split responsibilities while preserving public wrappers.
- **warning** app-web-react: `apps/web/react/src/lib/chat-client/chat-session-contract.ts` large_file 799/320 - Split responsibilities while preserving public wrappers.
- **warning** app-chat-gateway: `apps/services/chat-gateway/domain/prompt-run/index.ts` large_file 775/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/context-package.test.ts` large_file 740/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/runtime-preparation-trace.test.ts` large_file 733/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/workflow-declaration/dynamic-workflow-materialization.ts` large_file 731/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/trace/runtime-preparation-trace.ts` large_file 729/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/quality-profile.test.ts` large_file 693/320 - Split responsibilities while preserving public wrappers.
- **warning** app-metrix-observer: `apps/web/metrix-observer/src/main.tsx` branch_complexity 689/45 - Move branching rules into domain objects or policy rules.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/tooling/tool-capability-provisioning.ts` large_file 683/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/domain/runtime-session/runtime-negotiation.ts` large_file 673/320 - Split responsibilities while preserving public wrappers.
- **warning** feature-agent-runtime: `features/agent-runtime/test/runtime-execution-plan.test.ts` large_file 655/320 - Split responsibilities while preserving public wrappers.

