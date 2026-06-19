import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const require = createRequire(import.meta.url);
const runtime = require('./document-mission-goal-workflow-prompt-demo-runtime.js');

const markdown = `# Sprint Notes

<!-- collab:anchor id="src-error-cases" -->
- 결제 모듈 PRD 섹션 3 보강`;

// JSON is a valid YAML subset. The browser HTML injects js-yaml for the richer
// authoring syntax while this smoke test keeps its parser dependency explicit.
const sidecar = JSON.stringify({
  version: 1,
  doc: { id: 'doc-sprint', source: 'sprint.md', title: 'Sprint Notes' },
  missions: [{
    id: 'mission-payment',
    title: '결제 정책',
    sourceAnchor: 'src-error-cases',
    goals: [{
      id: 'goal-policy',
      title: '사용자 메시지 결정',
      order: 1,
      agentWorkflow: { workflowId: 'workflow-policy' },
    }],
  }],
  promptTemplates: [{
    id: 'prompt-policy',
    title: '정책 선택',
    agent: 'spec',
    category: 'Spec',
    purpose: 'adjustment_request',
    inputs: [],
    template: '정책 후보를 작성한다.',
    outputSchema: { type: 'adjustment_proposal' },
  }],
  workflows: [{
    id: 'workflow-policy',
    goalId: 'goal-policy',
    missionId: 'mission-payment',
    status: 'running',
    primaryAgent: 'spec',
    steps: [{
      id: 'step-policy',
      agent: 'spec',
      status: 'running',
      promptTemplateId: 'prompt-policy',
    }],
  }],
});

const prepared = runtime.compileDemoPair({ markdown, sidecar, parseYaml: JSON.parse });
assert.equal(prepared.document.anchors['src-error-cases'].excerpt, '결제 모듈 PRD 섹션 3 보강');
assert.equal(prepared.missions[0].source.anchorId, 'src-error-cases');

const materialized = runtime.materializePromptAdjustment(prepared.snapshot, {
  requestId: 'adjustment-policy',
  promptRunId: 'prompt-run-policy',
  missionId: 'mission-payment',
  goalId: 'goal-policy',
  workflowId: 'workflow-policy',
  stepId: 'step-policy',
  promptTemplateId: 'prompt-policy',
  output: {
    category: 'Spec',
    type: 'visual_decision',
    title: '메시지 정책',
    question: '어떤 안내를 제공할까요?',
    blocking: true,
    options: [{ id: 'simple', label: '단일 메시지' }],
  },
});

assert.equal(materialized.request.interaction.kind, 'visual_select');
assert.equal(materialized.request.provenance.promptRunId, 'prompt-run-policy');
assert.equal(runtime.createGoals(materialized.snapshot, 'mission-payment')[0].status, 'waiting_feedback');

const resolved = runtime.resolveAdjustment(materialized.snapshot, 'adjustment-policy', 'simple');
assert.equal(runtime.createGoals(resolved, 'mission-payment')[0].status, 'running');

const html = readFileSync(new URL('./document-mission-goal-workflow-prompt-demo.html', import.meta.url), 'utf8');
[
  'document-mission-goal-workflow-prompt-demo-runtime.js',
  'mission-active-docs-panel.jsx',
  'mission-card.jsx',
  'goal-workspace-detail.jsx',
  'goal-workflow-timeline.jsx',
  'adjustment-request-list.jsx',
  '.md 불러오기',
  'YAML 불러오기',
  '.md + YAML 적용',
].forEach(asset => assert.ok(html.includes(asset), `HTML must load ${asset}`));

console.log('Document Mission Goal Workflow Prompt demo fitness passed');
