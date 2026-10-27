import { createHash } from 'node:crypto';
import { Agent } from '@mastra/core/agent';
import { RequestContext } from '@mastra/core/request-context';
import { InternalSpans } from '@mastra/core/observability';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import type { BoundedModelStepExecutionEngine } from '../../../application/ports/outbound/bounded-model-step-execution-engine.js';

const effectStatusSchema = z.enum(['settled', 'unsettled', 'unknown']);
const workflowInputSchema = z.object({
  loopRef: z.string().min(1),
  agentRef: z.string().min(1),
  configurationRef: z.string().min(1),
  configurationDigest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  stepCount: z.number().int().min(1).max(3),
});
const delegatedStepReceiptSchema = z.object({
  candidateRef: z.string().min(1),
  candidateDigest: z
    .string()
    .regex(/^sha256:[0-9a-f]{64}$/)
    .optional(),
  effectStatus: effectStatusSchema,
});
const workflowOutputSchema = delegatedStepReceiptSchema.extend({
  agentRef: z.string().min(1),
});
const requestContextSchema = z.object({
  mechanism: z.literal('mastra'),
  loopRef: z.string().min(1),
  agentRef: z.string().min(1),
  configurationRef: z.string().min(1),
  configurationDigest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  stepCount: z.number().int().min(1).max(3),
});

type DelegatedStepReceipt = z.infer<typeof delegatedStepReceiptSchema>;

interface DynamicMastraAgent {
  generate(
    prompt: string,
    options: {
      readonly requestContext: RequestContext<z.infer<typeof requestContextSchema>>;
      readonly maxSteps: number;
      readonly toolChoice: 'none';
    },
  ): Promise<{ readonly text: string }>;
}

interface DynamicMastraAgentFactoryInput {
  readonly id: string;
  readonly name: string;
  readonly instructions: string;
  readonly model: object;
}

export interface DynamicMastraAgentFactory {
  create(input: DynamicMastraAgentFactoryInput): DynamicMastraAgent;
}

const defaultDynamicMastraAgentFactory: DynamicMastraAgentFactory = {
  create: input => {
    const agent = new Agent({
      id: input.id,
      name: input.name,
      instructions: input.instructions,
      model: input.model as ConstructorParameters<typeof Agent>[0]['model'],
      tools: {},
    });
    return {
      generate: async (prompt, options) => {
        const response = await agent.generate(prompt, options);
        return { text: response.text };
      },
    };
  },
};

export class MastraBoundedModelStepExecutionEngine implements BoundedModelStepExecutionEngine {
  readonly mechanism = 'mastra' as const;

  constructor(
    private readonly dynamicAgentFactory: DynamicMastraAgentFactory = defaultDynamicMastraAgentFactory,
  ) {}

  async execute<T>(input: {
    readonly context: Parameters<BoundedModelStepExecutionEngine['execute']>[0]['context'];
    readonly delegate: () => Promise<T>;
  }): Promise<T> {
    let delegatedResult: T | undefined;
    let delegatedFailure: unknown;
    let delegatedFailureObserved = false;
    const configurationDigest = digestConfiguration(input.context.agentConfiguration);
    const agentRef = dynamicAgentRef({
      loopRef: input.context.loopRef,
      configurationDigest,
      stepCount: input.context.stepCount,
    });
    const workflowInput = workflowInputSchema.parse({
      loopRef: input.context.loopRef,
      agentRef,
      configurationRef: input.context.agentConfiguration.configurationRef,
      configurationDigest,
      stepCount: input.context.stepCount,
    });
    const delegateStep = createStep({
      id: 'delegate-model-step',
      inputSchema: workflowInputSchema,
      outputSchema: workflowOutputSchema,
      requestContextSchema,
      execute: async ({ inputData, requestContext }) => {
        assertContext(requestContext, inputData);
        const delegatedModel = createDelegatedLanguageModel(async () => {
          try {
            delegatedResult = await input.delegate();
            return delegatedResult;
          } catch (error) {
            delegatedFailure = error;
            delegatedFailureObserved = true;
            throw error;
          }
        });
        const agent = this.dynamicAgentFactory.create({
          id: inputData.agentRef,
          name: `Bounded model step ${inputData.stepCount}`,
          instructions: [
            'Execute exactly one application-authorized model step through the delegated model.',
            'Do not select tools, add effects, or expand the application-owned execution scope.',
            'Return only the delegated model acknowledgement.',
          ].join(' '),
          model: delegatedModel.model,
        });
        const response = await agent.generate(
          `Execute authorized step ${inputData.stepCount} for ${inputData.loopRef}.`,
          {
            requestContext,
            maxSteps: 1,
            toolChoice: 'none',
          },
        );
        const delegated = await delegatedModel.result();
        if (response.text.trim() !== delegated.acknowledgement) {
          throw new Error(
            'Mastra dynamic agent acknowledgement does not match delegated execution',
          );
        }
        return workflowOutputSchema.parse({
          ...receiptFrom(delegated.result),
          agentRef: inputData.agentRef,
        });
      },
    });
    const workflow = createWorkflow({
      id: 'collab-bounded-model-step',
      description:
        'Create one request-scoped, tool-less Mastra agent for an application-authorized model step.',
      inputSchema: workflowInputSchema,
      outputSchema: workflowOutputSchema,
      requestContextSchema,
      options: {
        shouldPersistSnapshot: () => false,
        validateInputs: true,
        tracingPolicy: { internal: InternalSpans.ALL },
      },
    })
      .then(delegateStep)
      .commit();
    const run = await workflow.createRun({
      disableScorers: true,
      shouldPersistSnapshot: () => false,
      tracingPolicy: { internal: InternalSpans.ALL },
    });
    const requestContext = new RequestContext<z.infer<typeof requestContextSchema>>([
      ['mechanism', 'mastra'],
      ['loopRef', workflowInput.loopRef],
      ['agentRef', workflowInput.agentRef],
      ['configurationRef', workflowInput.configurationRef],
      ['configurationDigest', workflowInput.configurationDigest],
      ['stepCount', workflowInput.stepCount],
    ]);
    try {
      const result = await run.start({ inputData: workflowInput, requestContext });
      if (result.status !== 'success') {
        if (delegatedFailureObserved) throw delegatedFailure;
        throw new Error(`Mastra model-step workflow did not succeed: ${result.status}`);
      }
      const receipt = workflowOutputSchema.parse(result.result);
      if (
        receipt.agentRef !== agentRef ||
        delegatedResult === undefined ||
        !receiptsMatch(receipt, receiptFrom(delegatedResult))
      ) {
        throw new Error('Mastra model-step workflow receipt does not match delegated execution');
      }
      return delegatedResult;
    } catch (error) {
      if (delegatedFailureObserved) throw delegatedFailure;
      throw error;
    }
  }
}

function createDelegatedLanguageModel<T>(delegate: () => Promise<T>): {
  readonly model: object;
  readonly result: () => Promise<{
    readonly acknowledgement: string;
    readonly result: T;
  }>;
} {
  let invocation:
    | Promise<{
        readonly acknowledgement: string;
        readonly result: T;
      }>
    | undefined;
  const invoke = (): Promise<{ readonly acknowledgement: string; readonly result: T }> => {
    invocation ??= delegate().then(result => {
      const receipt = receiptFrom(result);
      return {
        acknowledgement: delegatedAcknowledgement(receipt),
        result,
      };
    });
    return invocation;
  };
  const usage = {
    inputTokens: undefined,
    outputTokens: undefined,
    totalTokens: undefined,
  };
  return {
    model: {
      specificationVersion: 'v2' as const,
      provider: 'collab-runtime-driver',
      modelId: 'application-authorized-delegate',
      supportedUrls: {},
      doGenerate: async () => {
        const delegated = await invoke();
        return {
          content: [{ type: 'text' as const, text: delegated.acknowledgement }],
          finishReason: 'stop' as const,
          usage,
          warnings: [],
        };
      },
      doStream: async () => ({
        stream: new ReadableStream({
          async start(controller) {
            try {
              const delegated = await invoke();
              const textId = 'delegated-model-step';
              controller.enqueue({ type: 'stream-start', warnings: [] });
              controller.enqueue({ type: 'text-start', id: textId });
              controller.enqueue({
                type: 'text-delta',
                id: textId,
                delta: delegated.acknowledgement,
              });
              controller.enqueue({ type: 'text-end', id: textId });
              controller.enqueue({ type: 'finish', finishReason: 'stop', usage });
              controller.close();
            } catch (error) {
              controller.error(error);
            }
          },
        }),
      }),
    },
    result: async () => {
      if (!invocation) {
        throw new Error('Mastra dynamic agent did not invoke the delegated model');
      }
      return await invocation;
    },
  };
}

function dynamicAgentRef(input: {
  readonly loopRef: string;
  readonly configurationDigest: string;
  readonly stepCount: number;
}): string {
  const digest = createHash('sha256')
    .update(`${input.loopRef}:${input.configurationDigest}:${input.stepCount}`)
    .digest('hex')
    .slice(0, 24);
  return `bounded-model-agent-${digest}`;
}

function delegatedAcknowledgement(receipt: DelegatedStepReceipt): string {
  const digest = createHash('sha256').update(JSON.stringify(receipt)).digest('hex');
  return `delegated-model-step:${digest}`;
}

function digestConfiguration(
  value: Parameters<BoundedModelStepExecutionEngine['execute']>[0]['context']['agentConfiguration'],
): string {
  const canonical = JSON.stringify({
    allowedCapabilityIds: value.allowedCapabilityIds,
    allowedEffectIds: value.allowedEffectIds,
    allowedModelIds: value.allowedModelIds,
    configurationRef: value.configurationRef,
    instructionRefs: value.instructionRefs,
    maxTurns: value.maxTurns,
    retention: value.retention,
    scopeRefs: value.scopeRefs,
  });
  return `sha256:${createHash('sha256').update(canonical).digest('hex')}`;
}

function receiptFrom(value: unknown): DelegatedStepReceipt {
  if (typeof value !== 'object' || value === null) {
    throw new Error('delegated model step must return a receipt-bearing object');
  }
  const candidate = value as Record<string, unknown>;
  return delegatedStepReceiptSchema.parse({
    candidateRef: candidate.candidateRef,
    ...(candidate.candidateDigest === undefined
      ? {}
      : { candidateDigest: candidate.candidateDigest }),
    effectStatus: candidate.effectStatus,
  });
}

function assertContext(
  requestContext: RequestContext<z.infer<typeof requestContextSchema>>,
  expected: z.infer<typeof workflowInputSchema>,
): void {
  const observed = requestContextSchema.parse({
    mechanism: requestContext.get('mechanism'),
    loopRef: requestContext.get('loopRef'),
    agentRef: requestContext.get('agentRef'),
    configurationRef: requestContext.get('configurationRef'),
    configurationDigest: requestContext.get('configurationDigest'),
    stepCount: requestContext.get('stepCount'),
  });
  if (
    observed.loopRef !== expected.loopRef ||
    observed.agentRef !== expected.agentRef ||
    observed.configurationRef !== expected.configurationRef ||
    observed.configurationDigest !== expected.configurationDigest ||
    observed.stepCount !== expected.stepCount
  ) {
    throw new Error('Mastra request context does not match model-step input');
  }
}

function receiptsMatch(left: DelegatedStepReceipt, right: DelegatedStepReceipt): boolean {
  return (
    left.candidateRef === right.candidateRef &&
    left.candidateDigest === right.candidateDigest &&
    left.effectStatus === right.effectStatus
  );
}
