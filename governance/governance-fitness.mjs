#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const checks = [
  {
    id: 'GOV-MODULE-001',
    label: 'module names',
    mode: 'strict',
    command: ['node', 'governance/module-boundaries/module-naming-fitness.mjs'],
  },
  {
    id: 'GOV-MODULE-002',
    label: 'package names',
    mode: 'strict',
    command: ['node', 'governance/module-boundaries/package-naming-fitness.mjs'],
  },
  {
    id: 'GOV-MODULE-003',
    label: 'workspace boundary',
    mode: 'strict',
    command: ['node', 'governance/module-boundaries/workspace-boundary-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-MODULE-003A',
    label: 'package manifest structure',
    mode: 'strict',
    command: ['node', 'governance/module-boundaries/package-manifest-fitness.mjs'],
  },
  {
    id: 'GOV-MODULE-003B',
    label: 'root script surface',
    mode: 'strict',
    command: ['node', 'governance/module-boundaries/root-script-surface-fitness.mjs'],
  },
  {
    id: 'GOV-MODULE-003C',
    label: 'package manifest policy report',
    mode: 'report-only',
    command: ['node', 'governance/module-boundaries/package-manifest-policy-report.mjs'],
  },
  {
    id: 'GOV-MODULE-004',
    label: 'import path discipline',
    mode: 'strict',
    command: ['node', 'governance/module-boundaries/import-path-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-MODULE-005',
    label: 'generated artifact boundary',
    mode: 'strict',
    command: [
      'node',
      'governance/module-boundaries/generated-artifact-boundary-fitness.mjs',
      '--strict',
    ],
  },
  {
    id: 'GOV-DDD-001',
    label: 'DDD module responsibility',
    mode: 'strict',
    command: ['node', 'governance/ddd/module-responsibility-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-DDD-002',
    label: 'DDD context map',
    mode: 'strict',
    command: ['node', 'governance/ddd/context-map-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-TYPESCRIPT-001',
    label: 'TypeScript/ESLint config drift',
    mode: 'strict',
    command: ['node', 'governance/typescript/typescript-eslint-config-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-SURFACE-001',
    label: 'package export surfaces',
    mode: 'strict',
    command: ['node', 'governance/public-surfaces/package-export-surface-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-SURFACE-002',
    label: 'root facades',
    mode: 'strict',
    command: ['node', 'governance/public-surfaces/root-facade-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-SURFACE-003',
    label: 'package public imports',
    mode: 'strict',
    command: ['node', 'governance/public-surfaces/package-public-import-fitness.mjs', '--strict'],
  },
  {
    id: 'GOV-SURFACE-004',
    label: 'feature composition surfaces',
    mode: 'strict',
    command: [
      'node',
      'governance/public-surfaces/feature-composition-surface-fitness.mjs',
      '--strict',
    ],
  },
  {
    id: 'GOV-HEX-001',
    label: 'component hexagonal shape',
    mode: 'strict',
    command: [
      'node',
      'governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs',
      '--strict',
    ],
  },
  {
    id: 'GOV-HEX-002',
    label: 'component layer dependency',
    mode: 'strict',
    command: [
      'node',
      'governance/hexagonal-architecture/component-layer-dependency-fitness.mjs',
      '--strict',
    ],
  },
  {
    id: 'GOV-HEX-003',
    label: 'composition boundary',
    mode: 'strict',
    command: [
      'node',
      'governance/hexagonal-architecture/composition-boundary-fitness.mjs',
      '--strict',
    ],
  },
  {
    id: 'GOV-HEX-004',
    label: 'chat gateway port boundary',
    mode: 'strict',
    command: ['node', 'governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs'],
  },
  {
    id: 'GOV-WEB-001',
    label: 'web fitness',
    mode: 'strict',
    command: ['node', 'governance/web/web-fitness.mjs'],
  },
  {
    id: 'GOV-ENV-001',
    label: 'environment secret boundary',
    mode: 'strict',
    command: ['node', 'governance/environment/env-secret-boundary-fitness.mjs'],
  },
  {
    id: 'GOV-ENV-002',
    label: 'Vercel env ownership',
    mode: 'strict',
    command: ['node', 'governance/environment/vercel-env-ownership-fitness.mjs'],
  },
  {
    id: 'GOV-ENV-003',
    label: 'development webhook production isolation',
    mode: 'strict',
    command: ['node', 'governance/environment/development-webhook-production-fitness.mjs'],
  },
  {
    id: 'GOV-HARNESS-001',
    label: 'harness engineering',
    mode: 'strict',
    command: ['node', 'governance/harness/harness-engineering-fitness.mjs'],
  },
  {
    id: 'GOV-DOC-002',
    label: 'engineering operating model',
    mode: 'strict',
    command: ['node', 'governance/documentation/engineering-operating-model-fitness.mjs'],
  },
  {
    id: 'GOV-DOC-003',
    label: 'GitHub issue planning and handoff',
    mode: 'strict',
    command: ['node', 'governance/documentation/github-issue-operations-fitness.mjs'],
  },
  {
    id: 'GOV-DOC-004',
    label: 'reference knowledge wiki',
    mode: 'strict',
    command: ['node', 'governance/documentation/reference-knowledge-fitness.mjs'],
  },
  {
    id: 'GOV-DOC-005',
    label: 'artifact knowledge repository',
    mode: 'strict',
    command: ['node', 'governance/documentation/artifact-knowledge-fitness.mjs'],
  },
  {
    id: 'GOV-DOC-031',
    label: 'cross-store knowledge repository boundary',
    mode: 'strict',
    command: ['node', 'governance/documentation/knowledge-repository-boundary-fitness.mjs'],
  },
  {
    id: 'GOV-DOC-032',
    label: 'knowledge repository gate policy',
    mode: 'strict',
    command: ['node', 'governance/documentation/knowledge-repository-gate-policy-fitness.mjs'],
  },
  {
    id: 'GOV-GITHUB-001',
    label: 'GitHub UI projection contract',
    mode: 'strict',
    command: ['node', 'governance/github/github-ui-fitness.mjs'],
  },
  {
    id: 'GOV-GITHUB-002',
    label: 'human resources and project management contract',
    mode: 'strict',
    command: ['node', 'governance/github/human-resources-project-management-fitness.mjs'],
  },
  {
    id: 'GOV-GITHUB-003',
    label: 'team work admission contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/team-work-admission-contract/tests/test_team_work_admission.py',
    ],
  },
  {
    id: 'GOV-DOC-006',
    label: 'knowledge context contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-context-contract/scripts/test_check_knowledge_contract.py',
    ],
  },
  {
    id: 'GOV-DOC-007',
    label: 'knowledge context contract examples',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_contract.py',
      '--context',
      'artifacts/loop-architecture/package/knowledge-context-contract/examples/task-context-v2.example.json',
      '--change-set',
      'artifacts/loop-architecture/package/knowledge-context-contract/examples/knowledge-change-set.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-008',
    label: 'knowledge Projection example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_contract.py',
      '--context',
      'artifacts/loop-architecture/package/knowledge-context-contract/examples/knowledge-projection.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-009',
    label: 'execution context example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_contract.py',
      '--projection',
      'artifacts/loop-architecture/package/knowledge-context-contract/examples/knowledge-projection.example.json',
      '--context',
      'artifacts/loop-architecture/package/knowledge-context-contract/examples/execution-context.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-010',
    label: 'dynamic agent blueprint example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/check_dynamic_agent_blueprint.cjs',
      'artifacts/loop-architecture/package/dynamic-agent-composition-contract/examples/dynamic-agent-blueprint.example.json',
    ],
  },
  {
    id: 'GOV-DOC-011',
    label: 'dynamic agent blueprint tests',
    mode: 'strict',
    command: [
      'node',
      '--test',
      'artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/test_check_dynamic_agent_blueprint.cjs',
    ],
  },
  {
    id: 'GOV-DOC-012',
    label: 'prompt engineering contract example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/prompt-engineering-contract/scripts/check_prompt_engineering_contract.py',
      'artifacts/loop-architecture/package/prompt-engineering-contract/examples/prompt-engineering-contract.example.json',
    ],
  },
  {
    id: 'GOV-DOC-013',
    label: 'prompt engineering contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/prompt-engineering-contract/scripts/test_check_prompt_engineering_contract.py',
    ],
  },
  {
    id: 'GOV-DOC-014',
    label: 'agent review architecture tests',
    mode: 'strict',
    command: [
      'node',
      '--test',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/test_check_agent_review_architecture.cjs',
    ],
  },
  {
    id: 'GOV-DOC-015',
    label: 'agent review multi-lens example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/examples/multi-lens-review.example.json',
    ],
  },
  {
    id: 'GOV-DOC-016',
    label: 'agent review panel quorum example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/scripts/check_agent_review_architecture.cjs',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/examples/panel-quorum.example.json',
    ],
  },
  {
    id: 'GOV-DOC-017',
    label: 'six-mode offline evaluation tests',
    mode: 'strict',
    command: [
      'node',
      '--test',
      'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/test_check_six_mode_offline_evaluation.cjs',
    ],
  },
  {
    id: 'GOV-DOC-018',
    label: 'six-mode offline evaluation example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/check_six_mode_offline_evaluation.cjs',
      '--input',
      'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/examples/six-mode-offline-evaluation.example.json',
    ],
  },
  {
    id: 'GOV-DOC-019',
    label: 'six-mode HITL feedback tests',
    mode: 'strict',
    command: [
      'node',
      '--test',
      'artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/scripts/test_check_six_mode_hitl_feedback.cjs',
    ],
  },
  {
    id: 'GOV-DOC-020',
    label: 'six-mode HITL feedback example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/scripts/check_six_mode_hitl_feedback.cjs',
      '--input',
      'artifacts/loop-architecture/package/six-mode-hitl-feedback-contract/examples/six-mode-hitl-feedback.example.json',
    ],
  },
  {
    id: 'GOV-DOC-021',
    label: 'phase plan document tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_plan_documents.py',
    ],
  },
  {
    id: 'GOV-DOC-021A',
    label: 'completion and successor reconciliation tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/test_check_completion_successor_reconciliation.py',
    ],
  },
  {
    id: 'GOV-DOC-022',
    label: 'six-mode follow-up loop routing tests',
    mode: 'strict',
    command: [
      'node',
      '--test',
      'artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract/scripts/test_check_six_mode_follow_up_loop_routing.cjs',
    ],
  },
  {
    id: 'GOV-DOC-023',
    label: 'six-mode follow-up loop routing example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract/scripts/check_six_mode_follow_up_loop_routing.cjs',
      '--input',
      'artifacts/loop-architecture/package/six-mode-follow-up-loop-routing-contract/examples/six-mode-follow-up-loop-routing.example.json',
    ],
  },
  {
    id: 'GOV-DOC-024',
    label: 'six-mode HITL operation loop package',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_loop_package.py',
      'artifacts/agent-loop/operation/six-mode-hitl-feedback',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-025',
    label: 'engineering decision rubric tests',
    mode: 'strict',
    command: [
      'node',
      '--test',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/scripts/test_check_engineering_decision_rubric.cjs',
    ],
  },
  {
    id: 'GOV-DOC-026',
    label: 'engineering decision rubric definition',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/scripts/check_engineering_decision_rubric.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/vocabularies/engineering-rubric-definition.json',
    ],
  },
  {
    id: 'GOV-DOC-027',
    label: 'engineering decision rubric profile',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/scripts/check_engineering_decision_rubric.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/profiles/six-mode-follow-up.profile.json',
    ],
  },
  {
    id: 'GOV-DOC-028',
    label: 'engineering decision rubric assessment',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/scripts/check_engineering_decision_rubric.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/examples/engineering-rubric-assessment.example.json',
    ],
  },
  {
    id: 'GOV-DOC-029',
    label: 'engineering rubric assessor prompt contract',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/prompt-engineering-contract/scripts/check_prompt_engineering_contract.py',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/examples/engineering-rubric-assessor-prompt-contract.example.json',
    ],
  },
  {
    id: 'GOV-DOC-030',
    label: 'engineering rubric evaluation cases',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/scripts/check_engineering_decision_rubric.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-decision-rubric-contract/examples/engineering-rubric-evaluation-cases.json',
    ],
  },
  {
    id: 'GOV-DOC-031',
    label: 'human decision loop contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/human-decision-loop-contract/scripts/test_check_human_decision_loop.cjs',
    ],
  },
  {
    id: 'GOV-DOC-032',
    label: 'engineering optimization contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-optimization-contract/scripts/test_check_engineering_optimization.cjs',
    ],
  },
  {
    id: 'GOV-DOC-033',
    label: 'engineering gate contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-gate-contract/scripts/test_check_engineering_gate.cjs',
    ],
  },
  {
    id: 'GOV-DOC-034',
    label: 'human decision operation loop package',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_loop_package.py',
      'artifacts/agent-loop/operation/human-decision',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-035',
    label: 'engineering optimization operation loop package',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_loop_package.py',
      'artifacts/agent-loop/operation/engineering-optimization',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-036',
    label: 'engineering gate operation loop package',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_loop_package.py',
      'artifacts/agent-loop/operation/engineering-gate',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-036A',
    label: 'engineering calibration operation loop package',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_loop_package.py',
      'artifacts/agent-loop/operation/engineering-calibration',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-036B',
    label: 'agent composition contract tests',
    mode: 'strict',
    command: ['node', 'artifacts/loop-architecture/scripts/test_check_agent_composition.cjs'],
  },
  {
    id: 'GOV-DOC-036C',
    label: 'agent composition repository check',
    mode: 'strict',
    command: ['node', 'artifacts/loop-architecture/scripts/check_agent_composition.cjs'],
  },
  {
    id: 'GOV-DOC-036D',
    label: 'successor activation operation loop package',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_loop_package.py',
      'artifacts/agent-loop/operation/successor-activation',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-036E',
    label: 'successor activation contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/successor-activation-contract/scripts/test_check_successor_activation.cjs',
    ],
  },
  {
    id: 'GOV-DOC-036F',
    label: 'successor activation contract example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/successor-activation-contract/scripts/check_successor_activation.cjs',
      'artifacts/loop-architecture/package/successor-activation-contract/examples/successor-activation.example.json',
    ],
  },
  {
    id: 'GOV-DOC-036G',
    label: 'HITL optimization gates current successor activation',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/successor-activation-contract/scripts/check_successor_activation.cjs',
      'docs/report/hitl-optimization-gates-architecture/phase-50-successor-activation.json',
    ],
  },
  {
    id: 'GOV-DOC-037',
    label: 'engineering calibration readiness contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_calibration_readiness.cjs',
    ],
  },
  {
    id: 'GOV-DOC-038',
    label: 'HITL optimization gates calibration readiness manifest',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_calibration_readiness.cjs',
      '--input',
      'docs/report/hitl-optimization-gates-architecture/phase-50-calibration-manifest.json',
    ],
  },
  {
    id: 'GOV-DOC-039',
    label: 'engineering independent review input contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_independent_review_input.cjs',
    ],
  },
  {
    id: 'GOV-DOC-040',
    label: 'engineering independent review input example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_independent_review_input.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-independent-review-input.example.json',
    ],
  },
  {
    id: 'GOV-DOC-041',
    label: 'engineering representative calibration plan contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_representative_calibration_plan.cjs',
    ],
  },
  {
    id: 'GOV-DOC-042',
    label: 'engineering representative calibration plan example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_plan.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json',
    ],
  },
  {
    id: 'GOV-DOC-043',
    label: 'HITL optimization gates representative calibration plan',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_plan.cjs',
      '--input',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-plan.json',
    ],
  },
  {
    id: 'GOV-DOC-044',
    label: 'engineering calibration bundle contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_calibration_bundle.cjs',
    ],
  },
  {
    id: 'GOV-DOC-046',
    label: 'engineering representative calibration run contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_representative_calibration_run.cjs',
    ],
  },
  {
    id: 'GOV-DOC-047',
    label: 'engineering representative calibration run example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_run.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json',
      '--plan',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json',
    ],
  },
  {
    id: 'GOV-DOC-048',
    label: 'HITL optimization gates representative calibration run',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_run.cjs',
      '--input',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json',
      '--plan',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-plan.json',
    ],
  },
  {
    id: 'GOV-DOC-048A',
    label: 'engineering single-user self-pilot operation contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_single_user_self_pilot_operation.cjs',
    ],
  },
  {
    id: 'GOV-DOC-048B',
    label: 'engineering single-user self-pilot operation example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_single_user_self_pilot_operation.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-single-user-self-pilot-operation.example.json',
      '--plan',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json',
      '--run',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json',
    ],
  },
  {
    id: 'GOV-DOC-048C',
    label: 'HITL optimization gates current single-user self-pilot operation',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_single_user_self_pilot_operation.cjs',
      '--input',
      'docs/report/hitl-optimization-gates-architecture/phase-50-single-user-self-pilot-operation.json',
      '--plan',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-plan.json',
      '--run',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json',
    ],
  },
  {
    id: 'GOV-DOC-048D',
    label: 'engineering managed-record custody readiness contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_managed_record_custody_readiness.cjs',
    ],
  },
  {
    id: 'GOV-DOC-048E',
    label: 'engineering managed-record custody readiness example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_managed_record_custody_readiness.cjs',
      '--input',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-managed-record-custody-readiness.example.json',
      '--plan',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json',
      '--run',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json',
      '--operation',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-single-user-self-pilot-operation.example.json',
    ],
  },
  {
    id: 'GOV-DOC-048F',
    label: 'HITL optimization gates current managed-record custody readiness',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_managed_record_custody_readiness.cjs',
      '--input',
      'docs/report/hitl-optimization-gates-architecture/phase-50-managed-record-custody-readiness.json',
      '--plan',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-plan.json',
      '--run',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json',
      '--operation',
      'docs/report/hitl-optimization-gates-architecture/phase-50-single-user-self-pilot-operation.json',
    ],
  },
  {
    id: 'GOV-DOC-045',
    label: 'HITL optimization gates calibration bundle closure',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_calibration_bundle.cjs',
      '--repo-root',
      '.',
      '--readiness',
      'docs/report/hitl-optimization-gates-architecture/phase-50-calibration-manifest.json',
      '--representative-plan',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-plan.json',
      '--representative-run',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json',
    ],
  },
  {
    id: 'GOV-DOC-045A',
    label: 'HITL optimization gates plan and operating-state reconciliation',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/scripts/check_completion_successor_reconciliation.py',
      '--plan-directory',
      'docs/plan/agent-operation/hitl-optimization-gates-architecture',
      '--readiness',
      'docs/report/hitl-optimization-gates-architecture/phase-50-calibration-manifest.json',
      '--representative-run',
      'docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json',
      '--problem-report',
      'docs/report/hitl-optimization-gates-architecture/problem.md',
      '--solution-report',
      'docs/report/hitl-optimization-gates-architecture/solution.md',
    ],
  },
  {
    id: 'GOV-DOC-049',
    label: 'knowledge store projection contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-store-projection-contract/scripts/test_check_knowledge_store_projection.py',
    ],
  },
  {
    id: 'GOV-DOC-050',
    label: 'knowledge store projection examples',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-store-projection-contract/scripts/check_knowledge_store_projection.py',
      '--catalog',
      'artifacts/loop-architecture/package/knowledge-store-projection-contract/examples/knowledge-source-catalog.example.json',
      '--projection',
      'artifacts/loop-architecture/package/knowledge-store-projection-contract/examples/knowledge-corpus-projection.example.json',
      '--sync',
      'artifacts/loop-architecture/package/knowledge-store-projection-contract/examples/knowledge-corpus-sync-observation.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-051',
    label: 'knowledge context assessment contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-context-assessment-contract/scripts/test_check_knowledge_context_assessment.py',
    ],
  },
  {
    id: 'GOV-DOC-052',
    label: 'knowledge context assessment example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-context-assessment-contract/scripts/check_knowledge_context_assessment.py',
      '--input',
      'artifacts/loop-architecture/package/knowledge-context-assessment-contract/examples/knowledge-context-assessment.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-053',
    label: 'knowledge offline gate evaluation tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-offline-gate-evaluation-contract/scripts/test_check_knowledge_offline_gate_evaluation.py',
    ],
  },
  {
    id: 'GOV-DOC-054',
    label: 'knowledge offline gate evaluation example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/knowledge-offline-gate-evaluation-contract/scripts/check_knowledge_offline_gate_evaluation.py',
      '--input',
      'artifacts/loop-architecture/package/knowledge-offline-gate-evaluation-contract/examples/knowledge-offline-gate-evaluation.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-055',
    label: 'agent knowledge consumption contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/agent-knowledge-consumption-contract/scripts/test_check_agent_knowledge_consumption.py',
    ],
  },
  {
    id: 'GOV-DOC-056',
    label: 'agent knowledge consumption example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/agent-knowledge-consumption-contract/scripts/check_agent_knowledge_consumption.py',
      '--input',
      'artifacts/loop-architecture/package/agent-knowledge-consumption-contract/examples/agent-knowledge-consumption-receipt.example.json',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-057',
    label: 'knowledge contract schema examples',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/knowledge-store-projection-contract/scripts/test_knowledge_contract_schemas.cjs',
    ],
  },
  {
    id: 'GOV-DOC-058',
    label: 'artifact improvement cycle contract tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/test_artifact_improvement_cycle.cjs',
    ],
  },
  {
    id: 'GOV-DOC-059',
    label: 'artifact improvement cycle example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/check_artifact_improvement_cycle.cjs',
      '--input',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/examples/artifact-improvement-cycle.split.example.json',
    ],
  },
  {
    id: 'GOV-DOC-060',
    label: 'artifact portfolio snapshot generation parity',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/collect_artifact_portfolio.cjs',
      '--check',
    ],
  },
  {
    id: 'GOV-DOC-061',
    label: 'artifact portfolio snapshot example',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/check_artifact_portfolio.cjs',
      '--input',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/examples/artifact-portfolio.current.snapshot.json',
    ],
  },
  {
    id: 'GOV-DOC-062',
    label: 'artifact operation shadow generation parity',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/evaluate_artifact_operation_shadow.cjs',
      '--check',
    ],
  },
  {
    id: 'GOV-DOC-063',
    label: 'artifact portfolio RSI tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/test_artifact_portfolio_rsi.cjs',
    ],
  },
  {
    id: 'GOV-DOC-064',
    label: 'artifact historical candidate generation parity',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/collect_artifact_history_candidates.cjs',
      '--check',
    ],
  },
  {
    id: 'GOV-DOC-065',
    label: 'artifact historical label independence',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/check_artifact_history_labels.cjs',
    ],
  },
  {
    id: 'GOV-DOC-066',
    label: 'artifact semantic graph generation parity',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/collect_artifact_semantic_graph.cjs',
      '--check',
    ],
  },
  {
    id: 'GOV-DOC-067',
    label: 'artifact historical holdout replay parity',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/evaluate_artifact_historical_replay.cjs',
      '--check',
    ],
  },
  {
    id: 'GOV-DOC-068',
    label: 'artifact evolution candidate generation parity',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/generate_artifact_evolution_candidate.cjs',
      '--check',
    ],
  },
  {
    id: 'GOV-DOC-069',
    label: 'artifact evidence-closed evolution readiness tests',
    mode: 'strict',
    command: [
      'node',
      'artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/test_artifact_evolution_readiness.cjs',
    ],
  },
  {
    id: 'GOV-DOC-070',
    label: 'loop scope hierarchy contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/loop-scope-hierarchy-contract/scripts/test_check_loop_scope_hierarchy.py',
    ],
  },
  {
    id: 'GOV-DOC-071',
    label: 'loop scope hierarchy report-only registry',
    mode: 'report-only',
    command: [
      'python3',
      'artifacts/loop-architecture/package/loop-scope-hierarchy-contract/scripts/check_loop_scope_hierarchy.py',
      '--json',
    ],
  },
  {
    id: 'GOV-DOC-072',
    label: 'loop scope reuse observation example',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/operational-observability-contract/scripts/check_operational_observation.py',
      '--input',
      'artifacts/loop-architecture/package/operational-observability-contract/examples/loop-scope-reuse-observation.example.json',
      '--format',
      'markdown',
      '--strict',
    ],
  },
  {
    id: 'GOV-DOC-073',
    label: 'reusable artifact assessment contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/reusable-artifact-assessment-contract/scripts/test_reusable_artifact_assessment.py',
    ],
  },
  {
    id: 'GOV-DOC-074',
    label: 'reusable artifact inventory generation parity',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/reusable-artifact-assessment-contract/scripts/test_reusable_artifact_inventory.py',
    ],
  },
  {
    id: 'GOV-DOC-075',
    label: 'reusable artifact pilot contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/reusable-artifact-assessment-contract/scripts/test_reusable_artifact_pilot.py',
    ],
  },
  {
    id: 'GOV-DOC-076',
    label: 'reusable artifact capability lifecycle contract tests',
    mode: 'strict',
    command: [
      'python3',
      'artifacts/loop-architecture/package/reusable-artifact-capability-lifecycle-contract/scripts/test_reusable_artifact_capability_lifecycle.py',
    ],
  },
  {
    id: 'GOV-CONFIG-001',
    label: 'config script ownership',
    mode: 'strict',
    command: ['node', 'governance/config/config-script-ownership-fitness.mjs'],
  },
];

for (const check of checks) {
  runCommand(`${check.id} ${check.label}`, check.command);
}

assertNoModulePackageFitnessScripts();
assertNoModuleLocalFitnessFiles();
assertNoApplicationSocketEmit();
assertNoFeatureApplicationTestFiles();
assertAgentRuntimeApplicationTimePrimitivesStayInCollaborators();
assertNoAgentRuntimeUseCaseTimerPrimitives();
assertNoAgentRuntimePerRunCollaboratorFactories();
assertRefactorFitnessUsesRootGovernance();

if (failures.length > 0) {
  for (const failure of failures) console.error(`[governance fitness] ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[governance fitness] ok');
}

function runCommand(label, command) {
  const result = spawnSync(command[0], command.slice(1), {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    failures.push(
      `${label} failed:\n${[result.stdout, result.stderr].filter(Boolean).join('\n').trim()}`,
    );
  }
}

function assertNoModulePackageFitnessScripts() {
  for (const packageJson of sourceFiles(projectRoot, file => file.endsWith('package.json'))) {
    const relativePath = relative(projectRoot, packageJson);
    if (relativePath === 'package.json') continue;
    const pkg = JSON.parse(readFileSync(packageJson, 'utf8'));
    if (pkg.scripts?.fitness) {
      failures.push(`${relativePath} must not define a module-local fitness script.`);
    }
  }
}

function assertNoModuleLocalFitnessFiles() {
  const allowedPrefix = `${resolve(projectRoot, 'governance')}/`;
  const roots = ['apps', 'shared', 'config'];
  for (const root of roots) {
    for (const fitnessFile of sourceFiles(
      resolve(projectRoot, root),
      file => file.includes('/fitness/') && file.endsWith('.mjs'),
    )) {
      if (fitnessFile.startsWith(allowedPrefix)) continue;
      failures.push(
        `module-local fitness file must move under governance: ${relative(projectRoot, fitnessFile)}`,
      );
    }
  }
}

function assertNoApplicationSocketEmit() {
  const files = sourceFiles(
    resolve(projectRoot, 'apps/components/generic-sub-domain/chat-gateway/application'),
    file => file.endsWith('.ts') && !file.endsWith('.test.ts'),
  );
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (/client\.emit|ctx\.client\.emit/.test(text)) {
      failures.push(
        `application layer must publish through ports, not Socket.IO emit: ${relative(projectRoot, file)}`,
      );
    }
  }
}

function assertNoFeatureApplicationTestFiles() {
  const files = sourceFiles(
    resolve(projectRoot, 'apps/components/core-domain'),
    file => file.includes('/application/use-cases/') && file.endsWith('.test.ts'),
  );
  for (const file of files) {
    failures.push(
      `feature application use-case tests must live under the feature test directory: ${relative(projectRoot, file)}`,
    );
  }
}

function assertAgentRuntimeApplicationTimePrimitivesStayInCollaborators() {
  const allowed = new Set([
    'apps/components/core-domain/agent-runtime/application/runtime-clock.ts',
    'apps/components/core-domain/agent-runtime/application/workflow-plan-generation-attempt-delay.ts',
  ]);
  const files = sourceFiles(
    resolve(projectRoot, 'apps/components/core-domain/agent-runtime/application'),
    file => file.endsWith('.ts') && !file.endsWith('.test.ts'),
  );
  for (const file of files) {
    const relativePath = relative(projectRoot, file);
    if (allowed.has(relativePath)) continue;

    const text = readFileSync(file, 'utf8');
    if (/\bDate\.now\s*\(|\bnew\s+Date\s*\(|\bsetTimeout\s*\(/.test(text)) {
      failures.push(
        `agent-runtime application time primitives must stay in dedicated collaborators: ${relativePath}`,
      );
    }
  }
}

function assertNoAgentRuntimeUseCaseTimerPrimitives() {
  const files = sourceFiles(
    resolve(projectRoot, 'apps/components/core-domain/agent-runtime/application/use-cases'),
    file => file.endsWith('-use-case.ts'),
  );
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (/\bsetTimeout\s*\(/.test(text)) {
      failures.push(
        `agent-runtime use-cases must delegate timer primitives to collaborators: ${relative(projectRoot, file)}`,
      );
    }
  }
}

function assertNoAgentRuntimePerRunCollaboratorFactories() {
  const files = sourceFiles(
    resolve(projectRoot, 'apps/components/core-domain/agent-runtime/application/use-cases'),
    file => file.endsWith('-use-case.ts'),
  );
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (/\b[A-Za-z0-9_]+ForRun\s*\(/.test(text)) {
      failures.push(
        `agent-runtime use-case collaborators must be selected during construction, not per run: ${relative(projectRoot, file)}`,
      );
    }
  }
}

function assertRefactorFitnessUsesRootGovernance() {
  const scriptPath = 'governance/refactor-coupling/refactor-coupling-fitness.mjs';
  const script = readFileSync(resolve(projectRoot, scriptPath), 'utf8');
  if (
    /features\/[^'"]+\/fitness|apps\/[^'"]+\/fitness|services\/[^'"]+\/fitness|engine\/[^'"]+\/fitness/.test(
      script,
    )
  ) {
    failures.push(
      `${scriptPath} must call root governance fitness, not module-local fitness files.`,
    );
  }
}

function sourceFiles(root, predicate) {
  if (!existsSync(root)) return [];
  const files = [];
  const visit = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (
        entry.name === 'node_modules' ||
        entry.name === 'dist' ||
        entry.name === '.git' ||
        entry.name === '.tmp'
      )
        continue;
      const path = resolve(current, entry.name);
      if (entry.isDirectory()) {
        visit(path);
      } else if (entry.isFile() && predicate(path)) {
        files.push(path);
      }
    }
  };
  visit(root);
  return files;
}
