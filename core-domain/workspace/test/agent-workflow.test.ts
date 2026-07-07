import { describe, expect, it } from 'vitest';
import { createAgentWorkflow } from '../adapters/outbound/engine/project-agent-workflow.js';
import { preparedWorkflow } from './fixture.js';

describe('Agent Workflow', () => {
  it('projects workflow steps, prompt templates, adjustments, and shared feedback', () => {
    const workflow = createAgentWorkflow({
      prepared: preparedWorkflow,
      workflowId: 'workflow-error-map',
    });

    expect(workflow).toMatchObject({
      id: 'workflow-error-map',
      goalId: 'goal-error-map',
      steps: [
        {
          id: 'step-context',
          promptTemplate: {
            id: 'prompt-spec-policy',
          },
        },
        {
          id: 'step-adjust',
          adjustments: [
            {
              id: 'adj-error-policy',
              feedback: [
                {
                  id: 'feedback-pm',
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('keeps adjustment artifacts attached to their options', () => {
    const workflow = createAgentWorkflow({
      prepared: preparedWorkflow,
      workflowId: 'workflow-error-map',
    });

    expect(workflow.adjustments[0]?.options[0]?.artifacts).toEqual([
      expect.objectContaining({
        id: 'artifact-message',
        kind: 'text',
        source: 'adjustment_artifact',
      }),
    ]);
  });
});
