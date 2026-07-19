import type {
  ChatPromptClientConnectionPort,
} from '../../../application/ports/client/chat-client-port.js';
import type {
  ChatPromptCliOutputMode,
} from './chat-prompt-cli-request.js';

export interface TerminalChatClientOutput {
  write(line: string): void;
}

export interface TerminalChatClientInput {
  readonly id?: string;
  readonly outputMode: ChatPromptCliOutputMode;
  readonly output: TerminalChatClientOutput;
  readonly onEmit?: (event: { readonly event: string; readonly payload: unknown }) => void;
}

export class TerminalChatClient implements ChatPromptClientConnectionPort {
  readonly id: string;

  private constructor(private readonly input: TerminalChatClientInput & { readonly id: string }) {
    this.id = input.id;
  }

  static from(input: TerminalChatClientInput): TerminalChatClient {
    return new TerminalChatClient({
      id: input.id ?? `cli-${Date.now().toString(36)}`,
      outputMode: input.outputMode,
      output: input.output,
      onEmit: input.onEmit,
    });
  }

  emit(event: string, payload: unknown): void {
    this.input.onEmit?.({ event, payload });
    if (this.input.outputMode === 'json') {
      this.input.output.write(`${JSON.stringify({ event, payload })}\n`);
      return;
    }

    this.input.output.write(formatPrettyEvent(event, payload));
  }
}

function formatPrettyEvent(event: string, payload: unknown): string {
  if (event === 'reply_delta') {
    const text = payloadText(payload, 'delta');
    return text ? text : `[${event}] ${JSON.stringify(payload)}\n`;
  }
  if (event === 'reasoning_delta') {
    const text = payloadText(payload, 'delta');
    return text ? `\n[reasoning] ${text}\n` : `[${event}] ${JSON.stringify(payload)}\n`;
  }
  if (event === 'reply_completed') {
    return '\n[completed]\n';
  }
  if (event === 'reply_error') {
    return `\n[error] ${JSON.stringify(payload)}\n`;
  }
  if (event === 'reply_started') {
    return `[started] ${JSON.stringify(payload)}\n`;
  }
  return `[${event}] ${JSON.stringify(summarizePrettyPayload(payload))}\n`;
}

function payloadText(payload: unknown, key: string): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : undefined;
}

function summarizePrettyPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return payload;
  const record = payload as Record<string, unknown>;
  const event = objectValue(record['event']);
  if (event) {
    return {
      event: summarizeEventObject(event),
      requestRef: summarizeRequestRef(record['requestRef']),
    };
  }
  if (record['run']) {
    return { run: summarizeRun(record['run']) };
  }
  if (record['manifest']) {
    return { manifest: summarizeManifest(record['manifest']) };
  }
  return redactRecord(record);
}

function summarizeEventObject(event: Record<string, unknown>): Record<string, unknown> {
  const type = event['type'];
  if (type === 'route_workflow_expectation') {
    return {
      type,
      routeKind: event['routeKind'],
      topology: event['topology'],
      summary: event['summary'],
    };
  }
  if (type === 'terminal') {
    return {
      type,
      status: event['status'],
      policy: event['policy'],
    };
  }
  return redactRecord({
    ...event,
    summary: safeSummary(type, event['summary']),
  });
}

function safeSummary(type: unknown, summary: unknown): unknown {
  if (type === 'instruction_created') return '[redacted]';
  if (typeof summary !== 'string') return summary;
  if (summary.length > 300) return '[redacted]';
  if (summary.includes('\ncontent:')) return '[redacted]';
  return summary;
}

function summarizeRequestRef(value: unknown): unknown {
  const ref = objectValue(value);
  if (!ref) return undefined;
  return {
    id: ref['id'],
    label: ref['label'],
    excerpt: ref['excerpt'],
  };
}

function summarizeRun(value: unknown): unknown {
  const run = objectValue(value);
  if (!run) return undefined;
  return {
    id: run['id'],
    requestRefId: run['requestRefId'],
    status: run['status'],
    label: run['label'],
    flowId: run['flowId'],
    contextRefCount: Array.isArray(run['contextRefs']) ? run['contextRefs'].length : undefined,
    subAgentRunCount: Array.isArray(run['subAgentRunIds']) ? run['subAgentRunIds'].length : undefined,
  };
}

function summarizeManifest(value: unknown): unknown {
  const manifest = objectValue(value);
  if (!manifest) return undefined;
  const loadedContext = Array.isArray(manifest['loadedContext']) ? manifest['loadedContext'] : [];
  const assembly = objectValue(manifest['assembly']);
  return {
    id: manifest['id'],
    runId: manifest['runId'],
    providerId: manifest['providerId'],
    model: manifest['model'],
    workspacePath: manifest['workspacePath'],
    loadedContextCount: loadedContext.length,
    loadedContextKinds: loadedContext
      .map(item => objectValue(item)?.['kind'])
      .filter(kind => typeof kind === 'string'),
    selectedSkillCount: arrayLength(manifest['skills']),
    selectedMcpCount: arrayLength(manifest['mcps']),
    selectedAssistantHookCount: arrayLength(manifest['assistantHooks']),
    selectedRuntimePolicyHookCount: arrayLength(assembly?.['selectedRuntimePolicyHookNames']),
    requiredApprovalCount: arrayLength(assembly?.['requiredApprovals']),
  };
}

function redactRecord(record: Record<string, unknown>): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (shouldRedactKey(key)) {
      redacted[key] = '[redacted]';
    } else if (Array.isArray(value)) {
      redacted[key] = value.map(item => summarizeArrayItem(item));
    } else if (value && typeof value === 'object') {
      redacted[key] = redactRecord(value as Record<string, unknown>);
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

function summarizeArrayItem(value: unknown): unknown {
  const record = objectValue(value);
  if (!record) return value;
  if ('kind' in record || 'path' in record || 'name' in record) {
    return {
      kind: record['kind'],
      path: record['path'],
      name: record['name'],
    };
  }
  return redactRecord(record);
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function arrayLength(value: unknown): number | undefined {
  return Array.isArray(value) ? value.length : undefined;
}

function shouldRedactKey(key: string): boolean {
  return [
    'content',
    'command',
    'detail',
    'instructions',
    'toolPolicy',
    'loadedContext',
    'reasoningStream',
    'finalAnswer',
    'userInstruction',
  ].includes(key);
}
