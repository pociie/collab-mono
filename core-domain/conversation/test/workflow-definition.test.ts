import { describe, expect, it } from 'vitest';
import {
  entrySteps,
  findStep,
  hasApprovalGates,
  isStepReady,
  nextStepsAfter,
  Workflow,
  type WorkflowDefinition,
} from '../domain/workflow/workflow-definition.js';

const definition = (): WorkflowDefinition => ({
  id: 'workflow-docs',
  title: 'Docs workflow',
  description: 'Write and review docs.',
  steps: [
    {
      id: 'draft',
      agentKind: 'doc',
      instructions: 'Draft docs',
      tools: ['workspace.write'],
      requiredApproval: false,
      dependsOn: [],
    },
    {
      id: 'review',
      agentKind: 'qa',
      instructions: 'Review docs',
      tools: ['review.structured'],
      requiredApproval: true,
      dependsOn: ['draft'],
    },
  ],
});

describe('Workflow', () => {
  it('keeps workflow dependency rules inside the workflow object', () => {
    const workflow = Workflow.from(definition());

    expect(workflow.entrySteps().map(step => step.id)).toEqual(['draft']);
    expect(workflow.nextStepsAfter('draft').map(step => step.id)).toEqual(['review']);
    expect(workflow.findStep('review')).toEqual(expect.objectContaining({
      requiredApproval: true,
    }));
    expect(workflow.readiness(['draft']).toSnapshot()).toEqual({
      workflowId: 'workflow-docs',
      entrySteps: [expect.objectContaining({ id: 'draft' })],
      approvalGateStepIds: ['review'],
      readyStepIds: ['draft', 'review'],
    });
    expect(workflow.hasApprovalGates()).toBe(true);
    expect(workflow.isStepReady('review', ['draft'])).toBe(true);
    expect(workflow.isStepReady('review', [])).toBe(false);
  });

  it('keeps legacy workflow helpers equivalent to the workflow object', () => {
    const snapshot = definition();
    const workflow = Workflow.from(snapshot);

    expect(entrySteps(snapshot)).toEqual(workflow.entrySteps());
    expect(nextStepsAfter(snapshot, 'draft')).toEqual(workflow.nextStepsAfter('draft'));
    expect(findStep(snapshot, 'review')).toEqual(workflow.findStep('review'));
    expect(hasApprovalGates(snapshot)).toBe(workflow.hasApprovalGates());
    expect(isStepReady(snapshot, 'review', ['draft'])).toBe(workflow.isStepReady('review', ['draft']));
  });
});
