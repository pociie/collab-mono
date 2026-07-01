import { describe, expect, it } from 'vitest';
import {
  createExecuteWorkflowUseCase,
  DefaultWorkflowExecutionRequestMaterialAssembler,
  type WorkflowExecutionRequestMaterialAssembly,
} from '../application/use-cases/execute-workflow-use-case.js';
import type {
  WorkflowExecutionContext,
  WorkflowExecutionEngine,
  WorkflowExecutionEvent,
} from '../application/ports/outbound/workflow-execution-engine.js';

const input = {
  entryInput: 'implement runtime workflow',
  missionId: 'mission-1',
  workAreaIds: ['area-1', 'area-2'],
  declarationId: 'workflow-1',
  contextItems: [
    {
      missionId: 'mission-1',
      name: 'plan',
      detail: 'runtime execution plan',
      use: 'execution',
      prior: true,
    },
  ],
};

async function collect(events: AsyncIterable<WorkflowExecutionEvent>): Promise<WorkflowExecutionEvent[]> {
  const collected: WorkflowExecutionEvent[] = [];
  for await (const event of events) collected.push(event);
  return collected;
}

describe('createExecuteWorkflowUseCase', () => {
  it('streams workflow events with the execution context materialized from input', async () => {
    let receivedEntryInput = '';
    let receivedContext: WorkflowExecutionContext | undefined;
    const engine: WorkflowExecutionEngine = {
      async *stream(entryInput, context) {
        receivedEntryInput = entryInput;
        receivedContext = context;
        yield { kind: 'agent_started', agentId: 'agent-1' };
      },
      run: async () => ({ kind: 'completed', finalOutput: 'done' }),
    };

    await expect(collect(createExecuteWorkflowUseCase(engine).stream(input))).resolves.toEqual([
      { kind: 'agent_started', agentId: 'agent-1' },
    ]);
    expect(receivedEntryInput).toBe(input.entryInput);
    expect(receivedContext).toEqual({
      missionId: input.missionId,
      workAreaIds: input.workAreaIds,
      contextItems: input.contextItems,
      declarationId: input.declarationId,
    });
  });

  it('runs a workflow with the same execution context material', async () => {
    let receivedEntryInput = '';
    let receivedContext: WorkflowExecutionContext | undefined;
    const engine: WorkflowExecutionEngine = {
      async *stream() {},
      run: async (entryInput, context) => {
        receivedEntryInput = entryInput;
        receivedContext = context;

        return { kind: 'completed', finalOutput: 'done' };
      },
    };

    await expect(createExecuteWorkflowUseCase(engine).run(input)).resolves.toEqual({
      kind: 'completed',
      finalOutput: 'done',
    });
    expect(receivedEntryInput).toBe(input.entryInput);
    expect(receivedContext).toEqual({
      missionId: input.missionId,
      workAreaIds: input.workAreaIds,
      contextItems: input.contextItems,
      declarationId: input.declarationId,
    });
  });

  it('assembles workflow execution request material through an injected collaborator', async () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultWorkflowExecutionRequestMaterialAssembler();
    const requestMaterialAssembler: WorkflowExecutionRequestMaterialAssembly = {
      assemble(executionInput) {
        received.push({
          entryInput: executionInput.entryInput,
          missionId: executionInput.missionId,
        });
        return defaultAssembler.assemble(executionInput);
      },
    };
    const engine: WorkflowExecutionEngine = {
      async *stream(entryInput, context) {
        yield {
          kind: 'text_delta',
          agentId: context.missionId,
          delta: entryInput,
        };
      },
      run: async (entryInput, context) => ({
        kind: 'completed',
        finalOutput: `${context.missionId}:${entryInput}`,
      }),
    };
    const useCase = createExecuteWorkflowUseCase(engine, {
      requestMaterialAssembler,
    });

    await expect(collect(useCase.stream(input))).resolves.toEqual([
      {
        kind: 'text_delta',
        agentId: 'mission-1',
        delta: 'implement runtime workflow',
      },
    ]);
    await expect(useCase.run(input)).resolves.toEqual({
      kind: 'completed',
      finalOutput: 'mission-1:implement runtime workflow',
    });
    expect(received).toEqual([
      {
        entryInput: 'implement runtime workflow',
        missionId: 'mission-1',
      },
      {
        entryInput: 'implement runtime workflow',
        missionId: 'mission-1',
      },
    ]);
  });
});
