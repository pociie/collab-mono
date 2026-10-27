import { InternalSpans } from '@mastra/core/observability';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import type {
  DynamicWorkflowAgentExecutionReport,
  DynamicWorkflowAgentExecutionRequestUnit,
  DynamicWorkflowAgentExecutionResult,
  ExecuteDynamicWorkflowAgents,
} from '../../../application/ports/inbound/execute-dynamic-workflow-agents.js';
import { DynamicWorkflowAgentExecutionSchedule } from '../../../domain/workflow-declaration/index.js';

const waveUnitSchema = z.object({
  unitId: z.string().min(1),
  waveIndex: z.number().int().nonnegative(),
});
const waveReceiptSchema = z.object({
  unitId: z.string().min(1),
  status: z.enum(['completed', 'failed']),
});

export class MastraDynamicWorkflowAgentExecutionEngine implements ExecuteDynamicWorkflowAgents {
  async conduct<TAgent, TResult>(input: {
    readonly workflowId: string;
    readonly units: readonly DynamicWorkflowAgentExecutionRequestUnit<TAgent>[];
    readonly maxConcurrency: number;
    readonly execute: (agent: TAgent) => Promise<TResult>;
  }): Promise<DynamicWorkflowAgentExecutionReport<TAgent, TResult>> {
    const schedule = DynamicWorkflowAgentExecutionSchedule.from({
      units: input.units,
      maxConcurrency: input.maxConcurrency,
    }).snapshot();
    if (schedule.status === 'blocked') {
      return {
        mechanism: 'mastra',
        workflowId: input.workflowId,
        status: 'blocked',
        settled: false,
        waves: schedule.waves,
        results: input.units.map(unit => ({
          unitId: unit.id,
          agent: unit.agent,
          status: 'blocked' as const,
        })),
        findings: schedule.findings,
      };
    }

    const unitsById = new Map(input.units.map(unit => [unit.id, unit]));
    const resultsById = new Map<string, DynamicWorkflowAgentExecutionResult<TAgent, TResult>>();

    for (const wave of schedule.waves) {
      const runnableIds: string[] = [];
      for (const unitId of wave.unitIds) {
        const unit = unitsById.get(unitId)!;
        const failedDependency = unit.dependsOn.find(
          dependency => resultsById.get(dependency)?.status !== 'completed',
        );
        if (failedDependency) {
          resultsById.set(unitId, {
            unitId,
            agent: unit.agent,
            status: 'blocked',
            error: new Error(`Dependency ${failedDependency} did not complete.`),
          });
        } else {
          runnableIds.push(unitId);
        }
      }
      if (runnableIds.length === 0) continue;
      await this.executeWave({
        workflowId: input.workflowId,
        waveIndex: wave.index,
        unitIds: runnableIds,
        unitsById,
        concurrency: Math.min(Math.max(1, input.maxConcurrency), runnableIds.length),
        execute: input.execute,
        resultsById,
      });
    }

    const results = input.units.map(
      unit =>
        resultsById.get(unit.id) ?? {
          unitId: unit.id,
          agent: unit.agent,
          status: 'blocked' as const,
          error: new Error('Agent execution did not reach a terminal state.'),
        },
    );
    const settled = results.every(result => result.status === 'completed');
    return {
      mechanism: 'mastra',
      workflowId: input.workflowId,
      status: settled ? 'completed' : 'incomplete',
      settled,
      waves: schedule.waves,
      results,
      findings: results
        .filter(result => result.status !== 'completed')
        .map(result => `${result.unitId}:${result.status}`),
    };
  }

  private async executeWave<TAgent, TResult>(input: {
    readonly workflowId: string;
    readonly waveIndex: number;
    readonly unitIds: readonly string[];
    readonly unitsById: ReadonlyMap<string, DynamicWorkflowAgentExecutionRequestUnit<TAgent>>;
    readonly concurrency: number;
    readonly execute: (agent: TAgent) => Promise<TResult>;
    readonly resultsById: Map<string, DynamicWorkflowAgentExecutionResult<TAgent, TResult>>;
  }): Promise<void> {
    const executeAgent = createStep({
      id: 'execute-dynamic-agent',
      inputSchema: waveUnitSchema,
      outputSchema: waveReceiptSchema,
      execute: async ({ inputData }) => {
        const unit = input.unitsById.get(inputData.unitId);
        if (!unit) throw new Error(`Unknown dynamic agent execution unit ${inputData.unitId}.`);
        try {
          const result = await input.execute(unit.agent);
          input.resultsById.set(unit.id, {
            unitId: unit.id,
            agent: unit.agent,
            status: 'completed',
            result,
          });
          return { unitId: unit.id, status: 'completed' as const };
        } catch (error) {
          input.resultsById.set(unit.id, {
            unitId: unit.id,
            agent: unit.agent,
            status: 'failed',
            error,
          });
          return { unitId: unit.id, status: 'failed' as const };
        }
      },
    });
    const workflow = createWorkflow({
      id: `collab-dynamic-agent-wave-${input.waveIndex}`,
      description: `Execute dependency-safe dynamic agent wave for ${input.workflowId}.`,
      inputSchema: z.array(waveUnitSchema),
      outputSchema: z.array(waveReceiptSchema),
      options: {
        shouldPersistSnapshot: () => false,
        validateInputs: true,
        tracingPolicy: { internal: InternalSpans.ALL },
      },
    })
      .foreach(executeAgent, {
        concurrency: input.concurrency,
        id: `agent-wave-${input.waveIndex}`,
        metadata: { title: `Agent wave ${input.waveIndex + 1}` },
      })
      .commit();
    const run = await workflow.createRun({
      disableScorers: true,
      shouldPersistSnapshot: () => false,
      tracingPolicy: { internal: InternalSpans.ALL },
    });
    const result = await run.start({
      inputData: input.unitIds.map(unitId => ({ unitId, waveIndex: input.waveIndex })),
    });
    if (result.status !== 'success') {
      throw new Error(`Mastra dynamic agent wave did not succeed: ${result.status}`);
    }
    z.array(waveReceiptSchema).parse(result.result);
  }
}
