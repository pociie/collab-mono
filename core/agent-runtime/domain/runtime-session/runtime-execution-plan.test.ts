import { describe, expect, it } from 'vitest';
import {
  RuntimeExecutionPlan,
} from './index.js';

describe('RuntimeExecutionPlan', () => {
  it('provides orchestration and agent claim material through isolated domain reads', () => {
    const workAreaIds = ['frontend'];
    const boundFlowIds = ['front-review'];
    const agentScope = ['frontend', 'review'];
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-1',
      requestRefId: 'request-1',
      route: 'workspace_edit_plan',
      workspacePath: '/workspace/project',
      workAreaIds,
      boundFlowIds,
      primaryFlowId: 'front-review',
      agent: {
        id: 'frontend-agent',
        name: 'Frontend Agent',
        tier: 'team',
        scope: agentScope,
      },
      agentSource: 'compiled-artifact',
      outputContract: {
        kind: 'workspace_edit_plan',
        requiresVerification: true,
      },
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
      },
    });

    workAreaIds.push('source-mutated');
    boundFlowIds.push('source-mutated-flow');
    agentScope.push('source-mutated-scope');

    const orchestration = plan.orchestrationScope();
    const executionSnapshot = orchestration.executionSnapshot();
    const claim = plan.agentClaim();

    (executionSnapshot.workAreaIds as string[]).push('read-mutated');
    (executionSnapshot.boundFlowIds as string[]).push('read-mutated-flow');
    (claim?.scope as string[]).push('read-mutated-scope');

    expect(plan.orchestrationScope().executionSnapshot()).toEqual({
      workAreaIds: ['frontend'],
      boundFlowIds: ['front-review'],
      primaryFlowId: 'front-review',
    });
    expect(plan.agentClaim()).toEqual({
      agentId: 'frontend-agent',
      name: 'Frontend Agent',
      tier: 'team',
      scope: ['frontend', 'review'],
      source: 'compiled-artifact',
    });
    expect(plan.toSnapshot().orchestrator).toEqual({
      workAreaIds: ['frontend'],
      boundFlowIds: ['front-review'],
      primaryFlowId: 'front-review',
    });
  });
});
