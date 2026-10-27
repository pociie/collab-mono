import { describe, expect, it } from 'vitest';
import { MastraDynamicWorkflowAgentExecutionEngine } from '../adapters/outbound/model-execution/mastra-dynamic-workflow-agent-execution-engine.js';
import { DynamicWorkflowAgentExecutionSchedule } from '../domain/workflow-declaration/index.js';

describe('DynamicWorkflowAgentExecutionSchedule', () => {
  it('places independent agents in one wave and serializes conflicting effects', () => {
    const parallel = DynamicWorkflowAgentExecutionSchedule.from({
      maxConcurrency: 4,
      units: [
        {
          id: 'a',
          logicalAgentId: 'a',
          dependsOn: [],
          effectClaims: [{ resource: 'front', mode: 'write' }],
        },
        {
          id: 'b',
          logicalAgentId: 'b',
          dependsOn: [],
          effectClaims: [{ resource: 'back', mode: 'write' }],
        },
      ],
    }).snapshot();
    const serialized = DynamicWorkflowAgentExecutionSchedule.from({
      maxConcurrency: 4,
      units: [
        {
          id: 'a',
          logicalAgentId: 'a',
          dependsOn: [],
          effectClaims: [{ resource: 'shared', mode: 'write' }],
        },
        {
          id: 'b',
          logicalAgentId: 'b',
          dependsOn: [],
          effectClaims: [{ resource: 'shared', mode: 'read' }],
        },
      ],
    }).snapshot();

    expect(parallel.waves).toEqual([{ index: 0, unitIds: ['a', 'b'] }]);
    expect(serialized.waves).toEqual([
      { index: 0, unitIds: ['a'] },
      { index: 1, unitIds: ['b'] },
    ]);
  });
});

describe('MastraDynamicWorkflowAgentExecutionEngine', () => {
  it('runs a dependency-safe wave concurrently through Mastra foreach', async () => {
    const engine = new MastraDynamicWorkflowAgentExecutionEngine();
    let active = 0;
    let peak = 0;
    const report = await engine.conduct({
      workflowId: 'workflow-parallel',
      maxConcurrency: 2,
      units: [
        { id: 'a', logicalAgentId: 'a', dependsOn: [], agent: 'a' },
        { id: 'b', logicalAgentId: 'b', dependsOn: [], agent: 'b' },
      ],
      execute: async agent => {
        active += 1;
        peak = Math.max(peak, active);
        await new Promise(resolve => setTimeout(resolve, 20));
        active -= 1;
        return `done:${agent}`;
      },
    });

    expect(report.mechanism).toBe('mastra');
    expect(report.settled).toBe(true);
    expect(peak).toBe(2);
    expect(report.results.map(result => result.result)).toEqual(['done:a', 'done:b']);
  });

  it('blocks downstream agents when a dependency fails', async () => {
    const engine = new MastraDynamicWorkflowAgentExecutionEngine();
    const executed: string[] = [];
    const report = await engine.conduct({
      workflowId: 'workflow-failure',
      maxConcurrency: 2,
      units: [
        { id: 'a', logicalAgentId: 'a', dependsOn: [], agent: 'a' },
        { id: 'b', logicalAgentId: 'b', dependsOn: ['a'], agent: 'b' },
      ],
      execute: async agent => {
        executed.push(agent);
        if (agent === 'a') throw new Error('boom');
        return agent;
      },
    });

    expect(executed).toEqual(['a']);
    expect(report.settled).toBe(false);
    expect(report.results.map(result => result.status)).toEqual(['failed', 'blocked']);
  });
});
