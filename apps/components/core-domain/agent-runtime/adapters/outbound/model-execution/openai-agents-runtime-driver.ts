import {
  Agent,
  OpenAIProvider,
  RunAgentUpdatedStreamEvent,
  RunItemStreamEvent,
  Runner,
  type ModelResponse,
} from '@openai/agents';
import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverCapabilities,
  AgentRuntimeDriverEvent,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
} from '../../../application/ports/outbound/agent-runtime-driver.js';
import { runtimeFilesystemSandboxInstructions } from '../../../application/runtime-filesystem-sandbox.js';
import { runtimeToolProjectionInstructions } from '../../../application/runtime-tool-projection.js';
import { runtimeOutputContractOf } from '../../../domain/runtime-session/index.js';
import type { RuntimeToolProjection } from '../../../application/runtime-tool-projection.js';
import {
  DefaultRuntimeDriverInitialEventProjector,
  DefaultRuntimeDriverResultCollector,
  DefaultRuntimeDriverToolProjector,
  RuntimeDriverOutputProjector,
  type RuntimeDriverInitialEventProjector,
  type RuntimeDriverResultCollector,
  type RuntimeDriverToolProjector,
} from '../../../application/runtime-driver-session.js';
import { nextRuntimeDriverEventOrCancelled } from '../../../application/runtime-driver-event-admission.js';
import { requireProviderHostReady } from '../../../application/model-execution/provider-host-enforcement.js';
import {
  StrictProviderHostMechanismAttestation,
  type ProviderHostMechanismAttestation,
} from './provider-host-mechanism-attestation.js';
import type { NormalizedModelExecutionUsage } from '../../../application/ports/outbound/model-cost-routing-ports.js';
import { OpenAiModelUsageNormalizer } from '../framework/openai-agents/openai-model-usage-normalizer.js';

export interface OpenAIAgentsRuntimeDriverOptions {
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly initialEventProjector?: RuntimeDriverInitialEventProjector;
  readonly toolProjector?: RuntimeDriverToolProjector;
  readonly outputProjector?: RuntimeDriverOutputProjector;
  readonly resultCollector?: RuntimeDriverResultCollector;
  readonly providerHostAttestation?: ProviderHostMechanismAttestation;
}

const OPENAI_AGENTS_CAPABILITIES: AgentRuntimeDriverCapabilities = {
  nativeHandoff: true,
  nativeMcp: true,
  nativeGuardrails: true,
  dynamicWorkflow: true,
  structuredOutput: true,
  streaming: true,
};

export interface OpenAIAgentsTerminalEvidence {
  readonly contractVersion: 'openai-agents-terminal-evidence/v1';
  readonly outcome: 'succeeded' | 'failed';
  readonly paidAttempt: boolean;
  readonly normalizedUsage?: NormalizedModelExecutionUsage;
}

const openAiUsageNormalizer = new OpenAiModelUsageNormalizer();
const terminalEvidenceByExecution = new WeakMap<
  AgentRuntimeDriverExecutionInput,
  OpenAIAgentsTerminalEvidence[]
>();
const activeTerminalEvidenceExecutions = new WeakSet<AgentRuntimeDriverExecutionInput>();

export function takeOpenAIAgentsTerminalEvidence(
  input: AgentRuntimeDriverExecutionInput,
): OpenAIAgentsTerminalEvidence | undefined {
  const queued = terminalEvidenceByExecution.get(input);
  const evidence = queued?.shift();
  if (!queued?.length) terminalEvidenceByExecution.delete(input);
  return evidence;
}

function beginTerminalEvidence(input: AgentRuntimeDriverExecutionInput): void {
  if (activeTerminalEvidenceExecutions.has(input)) {
    throw new Error('OpenAI Agents terminal evidence execution input is already active.');
  }
  activeTerminalEvidenceExecutions.add(input);
}

function finishTerminalEvidence(input: AgentRuntimeDriverExecutionInput): void {
  activeTerminalEvidenceExecutions.delete(input);
}

function publishTerminalEvidence(input: {
  readonly execution: AgentRuntimeDriverExecutionInput;
  readonly rawResponses: readonly ModelResponse[];
  readonly outcome: OpenAIAgentsTerminalEvidence['outcome'];
  readonly latencyMs: number;
}): void {
  const normalizedUsage = aggregateOpenAiUsage(
    input.execution.selection.model,
    input.rawResponses,
    input.latencyMs,
  );
  const evidence = Object.freeze({
    contractVersion: 'openai-agents-terminal-evidence/v1' as const,
    outcome: input.outcome,
    paidAttempt: input.rawResponses.length > 0,
    ...(normalizedUsage === undefined ? {} : { normalizedUsage }),
  });
  const queued = terminalEvidenceByExecution.get(input.execution);
  if (queued) queued.push(evidence);
  else terminalEvidenceByExecution.set(input.execution, [evidence]);
}

function aggregateOpenAiUsage(
  requestedModelId: string,
  rawResponses: readonly ModelResponse[],
  latencyMs: number,
): NormalizedModelExecutionUsage | undefined {
  if (rawResponses.length === 0) return undefined;
  const normalized = rawResponses.map(response =>
    openAiUsageNormalizer.normalize({
      providerId: 'openai',
      requestedModelId,
      endpoint: 'responses',
      providerResponse: response.providerData,
      latencyMs,
    }),
  );
  const returnedModelIds = normalized.flatMap(value =>
    value.returnedModelId === undefined ? [] : [value.returnedModelId],
  );
  const returnedModelId =
    returnedModelIds.length === normalized.length && new Set(returnedModelIds).size === 1
      ? returnedModelIds[0]
      : undefined;
  const usage = Object.freeze({
    ...aggregateUsageField(normalized, 'inputTokens'),
    ...aggregateUsageField(normalized, 'cachedInputTokens'),
    ...aggregateUsageField(normalized, 'cacheWriteTokens'),
    ...aggregateUsageField(normalized, 'outputTokens'),
    ...aggregateUsageField(normalized, 'toolCost'),
    ...aggregateUsageField(normalized, 'containerCost'),
    ...aggregateUsageField(normalized, 'otherMeteredCost'),
    ...(normalized.some(value => Object.keys(value.usage).length > 0)
      ? { classificationHint: 'inferred' as const }
      : {}),
  });
  const reasoningTokens = aggregateNumbers(normalized.map(value => value.reasoningTokens));
  const serviceClasses = normalized.flatMap(value =>
    value.serviceClass === undefined ? [] : [value.serviceClass],
  );
  const serviceClass =
    serviceClasses.length === normalized.length && new Set(serviceClasses).size === 1
      ? serviceClasses[0]
      : undefined;
  const unknownFields = new Set(normalized.flatMap(value => value.unknownFields));
  if (returnedModelId === undefined) unknownFields.add('returnedModelId');
  return Object.freeze({
    requestedModelId,
    ...(returnedModelId === undefined ? {} : { returnedModelId }),
    ...(serviceClass === undefined ? {} : { serviceClass }),
    ...(reasoningTokens === undefined ? {} : { reasoningTokens }),
    usage,
    latencyMs,
    unknownFields: Object.freeze([...unknownFields].sort()),
  });
}

type AggregatedUsageKey = Exclude<
  keyof NormalizedModelExecutionUsage['usage'],
  'classificationHint'
>;

function aggregateUsageField(
  normalized: readonly NormalizedModelExecutionUsage[],
  key: AggregatedUsageKey,
): Partial<Record<AggregatedUsageKey, number>> {
  const total = aggregateNumbers(normalized.map(value => value.usage[key]));
  return total === undefined ? {} : { [key]: total };
}

function aggregateNumbers(values: readonly (number | undefined)[]): number | undefined {
  if (values.some(value => value === undefined)) return undefined;
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function rawResponsesFromError(error: unknown): readonly ModelResponse[] {
  if (!error || typeof error !== 'object') return [];
  const state = (error as { readonly state?: unknown }).state;
  if (!state || typeof state !== 'object') return [];
  const responses = (state as { readonly _modelResponses?: unknown })._modelResponses;
  return Array.isArray(responses) ? (responses as ModelResponse[]) : [];
}

function terminalResponseFromRawEvent(event: unknown): Record<string, unknown> | undefined {
  if (!event || typeof event !== 'object') return undefined;
  const value = event as { readonly type?: unknown; readonly response?: unknown };
  if (
    value.type !== 'response.completed' &&
    value.type !== 'response.failed' &&
    value.type !== 'response.incomplete' &&
    value.type !== 'response.error'
  ) {
    return undefined;
  }
  return value.response && typeof value.response === 'object' && !Array.isArray(value.response)
    ? (value.response as Record<string, unknown>)
    : undefined;
}

function withStreamProviderData(
  rawResponses: readonly ModelResponse[],
  terminalResponses: readonly Record<string, unknown>[],
): readonly ModelResponse[] {
  return rawResponses.map((response, index) => {
    const matching = terminalResponses.find(value => value['id'] === response.responseId);
    const providerData = matching ?? terminalResponses[index] ?? response.providerData;
    return providerData === response.providerData ? response : { ...response, providerData };
  });
}

function runtimeInstructions(
  input: AgentRuntimeDriverExecutionInput,
  toolProjection: RuntimeToolProjection,
): string {
  return [
    input.system,
    input.manifest.instructions,
    runtimeFilesystemSandboxInstructions(input.runtimeSandbox),
    runtimeToolProjectionInstructions(toolProjection),
    input.handoffPackage
      ? `Handoff package:\n${JSON.stringify(input.handoffPackage.summary, null, 2)}`
      : undefined,
    input.dynamicWorkflow
      ? `Dynamic workflow:\n${JSON.stringify(input.dynamicWorkflow.validation, null, 2)}`
      : undefined,
  ]
    .filter(Boolean)
    .join('\n\n');
}

function runtimePrompt(input: AgentRuntimeDriverExecutionInput): string {
  const history = input.history
    .map(message => `${message.role.toUpperCase()}: ${message.content}`)
    .join('\n\n');
  return [history, `USER: ${input.instruction}`].filter(Boolean).join('\n\n');
}

function structuredPrompt(input: AgentRuntimeDriverExecutionInput): string {
  return runtimeOutputContractOf(input.outputContract).promptFor(runtimePrompt(input));
}

function parseJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
    if (fenced) return JSON.parse(fenced.trim());
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error('OpenAI Agents SDK runtime output did not contain a JSON object.');
  }
}

function textDeltaFromRawEvent(event: unknown): string | undefined {
  const raw = event as {
    type?: string;
    delta?: { type?: string; text?: string; thinking?: string };
  };
  if (raw.type === 'content_block_delta' && raw.delta?.text) return raw.delta.text;
  if (raw.type === 'response.output_text.delta') return (raw as { delta?: string }).delta;
  return undefined;
}

function reasoningDeltaFromRawEvent(event: unknown): string | undefined {
  const raw = event as {
    type?: string;
    delta?: { type?: string; thinking?: string };
  };
  if (raw.type === 'content_block_delta' && raw.delta?.type === 'thinking_delta')
    return raw.delta.thinking;
  if (raw.type === 'response.reasoning_summary_text.delta')
    return (raw as { delta?: string }).delta;
  return undefined;
}

type OpenAIAgentsOwnedStreamEvent = RunAgentUpdatedStreamEvent | RunItemStreamEvent;

function runItemToolName(event: RunItemStreamEvent): string {
  const item = event.item as {
    readonly rawItem?: { readonly name?: unknown };
  };
  return typeof item.rawItem?.name === 'string' ? item.rawItem.name : 'unknown';
}

export function projectOpenAIAgentsOwnedStreamEvent(
  event: OpenAIAgentsOwnedStreamEvent,
): AgentRuntimeDriverEvent | undefined {
  if (event instanceof RunAgentUpdatedStreamEvent) {
    const agentName = event.agent.name;
    return {
      type: 'model_trace',
      label: `agent:${agentName}`,
      detail: {
        providerEventType: event.type,
        agentName,
      },
    };
  }
  if (!(event instanceof RunItemStreamEvent)) return undefined;
  if (event.name === 'tool_called') {
    const toolName = runItemToolName(event);
    return {
      type: 'tool_call',
      toolName,
      status: 'running',
      detail: {
        providerEventType: event.type,
        eventName: event.name,
        itemType: event.item.type,
        toolName,
      },
    };
  }
  if (event.name === 'handoff_occurred') {
    return {
      type: 'model_trace',
      label: 'handoff_occurred',
      detail: {
        providerEventType: event.type,
        eventName: event.name,
        itemType: event.item.type,
      },
    };
  }
  return undefined;
}

export class OpenAIAgentsRuntimeDriver implements AgentRuntimeDriver {
  readonly surface = 'openai_agents_sdk' as const;
  readonly capabilities = OPENAI_AGENTS_CAPABILITIES;
  private readonly initialEventProjector: RuntimeDriverInitialEventProjector;
  private readonly toolProjector: RuntimeDriverToolProjector;
  private readonly outputProjector: RuntimeDriverOutputProjector;
  private readonly resultCollector: RuntimeDriverResultCollector;
  private readonly providerHostAttestation: ProviderHostMechanismAttestation;

  constructor(private readonly options: OpenAIAgentsRuntimeDriverOptions = {}) {
    this.outputProjector = options.outputProjector ?? new RuntimeDriverOutputProjector();
    this.toolProjector = options.toolProjector ?? new DefaultRuntimeDriverToolProjector();
    this.initialEventProjector =
      options.initialEventProjector ?? new DefaultRuntimeDriverInitialEventProjector();
    this.resultCollector =
      options.resultCollector ?? new DefaultRuntimeDriverResultCollector(this.outputProjector);
    this.providerHostAttestation =
      options.providerHostAttestation ?? new StrictProviderHostMechanismAttestation();
  }

  async *stream(input: AgentRuntimeDriverExecutionInput): AsyncIterable<AgentRuntimeDriverEvent> {
    if (input.cancellationSignal?.aborted) return;
    const toolProjection = this.toolProjector.project({
      execution: input,
      surface: this.surface,
    });
    const outputContract = runtimeOutputContractOf(input.outputContract);
    for (const event of this.initialEventProjector.project({
      execution: input,
      surface: this.surface,
      toolProjection,
    })) {
      if (input.cancellationSignal?.aborted) return;
      yield event;
    }
    if (input.cancellationSignal?.aborted) return;
    yield {
      type: 'model_started',
      providerId: input.selection.modelProviderId,
      model: input.selection.model,
    };
    beginTerminalEvidence(input);
    const startedAt = Date.now();
    let latestRawResponses: readonly ModelResponse[] = [];
    let terminalEvidencePublished = false;
    const publishEvidence = (
      evidence: Omit<Parameters<typeof publishTerminalEvidence>[0], 'execution'>,
    ) => {
      terminalEvidencePublished = true;
      publishTerminalEvidence({ execution: input, ...evidence });
    };
    try {
      requireProviderHostReady(
        this.providerHostAttestation.attestOpenAIAgents(),
        'openai_agents_sdk',
      );
      const agent = new Agent({
        name: input.selection.framework ?? 'OpenAI Agent',
        instructions: runtimeInstructions(input, toolProjection),
        handoffDescription: 'Collab runtime agent',
        model: input.selection.model,
        tools: [],
        mcpServers: [],
      });
      const provider = new OpenAIProvider({
        apiKey: this.options.apiKey,
        baseURL: this.options.baseUrl,
        organization: this.options.organization,
      });
      const runner = new Runner({
        modelProvider: provider,
        tracingDisabled: true,
      });

      const outputRequirement = outputContract.requirement();
      if (outputRequirement.requiresStructuredGeneration()) {
        let rawResponses: readonly ModelResponse[] = [];
        try {
          const result = await runner.run(agent, structuredPrompt(input), {
            stream: false,
            signal: input.cancellationSignal,
            context: {
              requestRefId: input.requestRefId,
              runId: input.runId,
              manifestId: input.manifest.id,
              runtimeToolProjection: toolProjection,
            },
          });
          rawResponses = result.rawResponses;
          latestRawResponses = rawResponses;
          if (input.cancellationSignal?.aborted) {
            publishEvidence({
              rawResponses,
              outcome: 'failed',
              latencyMs: Date.now() - startedAt,
            });
            return;
          }
          const rawOutput = result.finalOutput;
          const rawText =
            typeof rawOutput === 'string' ? rawOutput : JSON.stringify(rawOutput ?? '');
          const output = outputContract.outputFromStructuredValue(parseJsonObject(rawText));
          publishEvidence({
            rawResponses,
            outcome: 'succeeded',
            latencyMs: Date.now() - startedAt,
          });
          yield { type: 'output_created', output };
          return;
        } catch (error) {
          publishEvidence({
            rawResponses: rawResponses.length ? rawResponses : rawResponsesFromError(error),
            outcome: 'failed',
            latencyMs: Date.now() - startedAt,
          });
          throw error;
        }
      }

      const stream = await runner.run(agent, runtimePrompt(input), {
        stream: true,
        signal: input.cancellationSignal,
        context: {
          requestRefId: input.requestRefId,
          runId: input.runId,
          manifestId: input.manifest.id,
          runtimeToolProjection: toolProjection,
        },
      });
      const terminalResponses: Record<string, unknown>[] = [];
      const captureStreamResponses = () => {
        latestRawResponses = withStreamProviderData(stream.rawResponses, terminalResponses);
        return latestRawResponses;
      };
      try {
        let accumulated = '';
        const iterator = stream[Symbol.asyncIterator]();
        while (true) {
          const next = await nextRuntimeDriverEventOrCancelled(iterator, input.cancellationSignal);
          if (!next || next.done) break;
          if (input.cancellationSignal?.aborted) break;
          const event = next.value;
          if (
            event.type === 'agent_updated_stream_event' ||
            event.type === 'run_item_stream_event'
          ) {
            const projected = projectOpenAIAgentsOwnedStreamEvent(event);
            if (projected) yield projected;
          } else if (event.type === 'raw_model_stream_event') {
            const terminalResponse = terminalResponseFromRawEvent(event.data);
            if (terminalResponse) terminalResponses.push(terminalResponse);
            captureStreamResponses();
            const text = textDeltaFromRawEvent(event.data);
            if (text) {
              accumulated += text;
              yield { type: 'text_delta', text };
            }
            const reasoning = reasoningDeltaFromRawEvent(event.data);
            if (reasoning) yield { type: 'reasoning_delta', text: reasoning };
          }
        }

        if (input.cancellationSignal?.aborted) {
          publishEvidence({
            rawResponses: captureStreamResponses(),
            outcome: 'failed',
            latencyMs: Date.now() - startedAt,
          });
          return;
        }
        const finalOutput = await stream.finalOutput;
        if (input.cancellationSignal?.aborted) {
          publishEvidence({
            rawResponses: captureStreamResponses(),
            outcome: 'failed',
            latencyMs: Date.now() - startedAt,
          });
          return;
        }
        const text =
          typeof finalOutput === 'string'
            ? finalOutput
            : accumulated || JSON.stringify(finalOutput ?? '');
        publishEvidence({
          rawResponses: captureStreamResponses(),
          outcome: 'succeeded',
          latencyMs: Date.now() - startedAt,
        });
        yield {
          type: 'output_created',
          output: this.outputProjector.fromText(input, text),
        };
      } catch (error) {
        const streamed = captureStreamResponses();
        publishEvidence({
          rawResponses: streamed.length ? streamed : rawResponsesFromError(error),
          outcome: 'failed',
          latencyMs: Date.now() - startedAt,
        });
        throw error;
      }
    } catch (error) {
      if (!terminalEvidencePublished) {
        publishEvidence({
          rawResponses: rawResponsesFromError(error),
          outcome: 'failed',
          latencyMs: Date.now() - startedAt,
        });
      }
      throw error;
    } finally {
      if (!terminalEvidencePublished) {
        publishEvidence({
          rawResponses: latestRawResponses,
          outcome: 'failed',
          latencyMs: Date.now() - startedAt,
        });
      }
      finishTerminalEvidence(input);
    }
  }

  async run(input: AgentRuntimeDriverExecutionInput): Promise<AgentRuntimeDriverResult> {
    return this.resultCollector.collect({
      runId: input.runId,
      surface: this.surface,
      events: this.stream(input),
    });
  }
}
