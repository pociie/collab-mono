import { describe, expect, it } from 'vitest';
import { PromptRunStructuredRoutePrompt } from './prompt-run-structured-route-prompt.js';
import type { PromptRunRoutingContext } from '../context/prompt-run-routing-context-types.js';

const context: PromptRunRoutingContext = {
  request: {
    content: '리팩토링 계획을 세워줘',
    attachments: [
      {
        name: 'plan.md',
        path: 'docs/plan/example.md',
        mimeType: 'text/markdown',
      },
    ],
    contextRefKinds: ['plan', 'workspace_file'],
  },
  workspace: {
    path: '/workspace',
    hasWriteAccess: true,
  },
  activeTask: {
    runId: 'run-1',
    status: 'running',
    summary: 'route inspection',
  },
  availableAgents: Array.from({ length: 13 }, (_, index) => ({
    agentId: `agent-${index}`,
    label: `Agent ${index}`,
    role: 'worker',
    capabilities: ['workspace.edit'],
    preferredTopologies: ['orchestrator_worker'],
    toolPolicyHints: [],
    contextRequirements: [],
  })),
  availableWorkflowTopologies: [],
  availableTools: Array.from({ length: 81 }, (_, index) => ({
    id: `tool-${index}`,
    status: 'available',
    source: 'runtime_artifact',
  })),
  qualitySignals: Array.from({ length: 21 }, (_, index) => ({
    declarationId: `workflow-${index}`,
    metricId: 'confidence',
    status: 'warning',
    currentValue: index,
    trend: 'flat',
  })),
  knowledge: {
    provider: 'lightrag',
    mode: 'local',
    documents: Array.from({ length: 6 }, (_, index) => ({
      sourcePath: `docs/plan/${index}.md`,
      kind: 'plan',
      title: `Plan ${index}`,
      score: 0.8,
      tags: Array.from({ length: 9 }, (_, tagIndex) => `tag-${tagIndex}`),
      policyHints: Array.from({ length: 9 }, (_, hintIndex) => `hint-${hintIndex}`),
      excerpt: 'x'.repeat(400),
    })),
    policyHints: Array.from({ length: 13 }, (_, index) => `policy-${index}`),
    similarScenarios: Array.from({ length: 6 }, (_, index) => ({ index })),
    knownFailures: Array.from({ length: 6 }, (_, index) => ({ index })),
  },
};

describe('PromptRunStructuredRoutePrompt', () => {
  it('projects routing context into bounded structured-router input', () => {
    const prompt = PromptRunStructuredRoutePrompt.fromRoutingContext(context).snapshot();
    const user = JSON.parse(prompt.user) as {
      availableAgents: unknown[];
      availableTools: unknown[];
      qualitySignals: unknown[];
      routingKnowledge: {
        documents: Array<{ excerpt: string; tags: string[]; policyHints: string[] }>;
        policyHints: unknown[];
        similarScenarios: unknown[];
        knownFailures: unknown[];
      };
    };

    expect(prompt.system).toContain('Collab route planner');
    expect(prompt.schema).toMatchObject({
      type: 'object',
      additionalProperties: false,
    });
    expect(user.availableAgents).toHaveLength(12);
    expect(user.availableTools).toHaveLength(80);
    expect(user.qualitySignals).toHaveLength(20);
    expect(user.routingKnowledge.documents).toHaveLength(5);
    expect(user.routingKnowledge.documents[0]?.tags).toHaveLength(8);
    expect(user.routingKnowledge.documents[0]?.policyHints).toHaveLength(8);
    expect(user.routingKnowledge.documents[0]?.excerpt).toHaveLength(360);
    expect(user.routingKnowledge.policyHints).toHaveLength(12);
    expect(user.routingKnowledge.similarScenarios).toHaveLength(5);
    expect(user.routingKnowledge.knownFailures).toHaveLength(5);
  });
});
