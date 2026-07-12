import { describe, expect, it } from 'vitest';
import { CodexCliModelAdapter } from '../adapters/outbound/model-execution/cli/codex-cli-model-adapter.js';
import type {
  CliCommand,
  CliCommandResult,
  CliCommandRunner,
} from '../adapters/outbound/model-execution/cli-command-runner.js';

class StreamingRunner implements CliCommandRunner {
  constructor(private readonly chunks: readonly string[]) {}

  async run(_command: CliCommand): Promise<CliCommandResult> {
    return { stdout: '', stderr: '' };
  }

  async *stream(_command: CliCommand) {
    for (const chunk of this.chunks) {
      yield { kind: 'stdout' as const, chunk };
    }
  }
}

async function collect<T>(events: AsyncIterable<T>): Promise<T[]> {
  const collected: T[] = [];
  for await (const event of events) collected.push(event);
  return collected;
}

describe('CodexCliModelAdapter', () => {
  it('streams agent messages from current Codex JSON item.completed events', async () => {
    const adapter = new CodexCliModelAdapter();

    const events = await collect(adapter.streamText({
      model: 'gpt-5.5',
      prompt: 'say hello',
      chatInput: { messages: [{ role: 'user', content: 'say hello' }] },
      sandbox: { workspaceRoot: process.cwd() } as never,
      runner: new StreamingRunner([
        '{"type":"thread.started","thread_id":"thread-1"}\n',
        '{"type":"turn.started"}\n',
        '{"type":"item.completed","item":{"id":"item_0","type":"agent_message","text":"websocket-ok"}}\n',
        '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}\n',
      ]),
    }));

    expect(events).toContainEqual({ type: 'text_delta', text: 'websocket-ok' });
    expect(events.at(-1)).toEqual({ type: 'completed', text: 'websocket-ok' });
  });

  it('keeps compatibility with legacy item/content events', async () => {
    const adapter = new CodexCliModelAdapter();

    const events = await collect(adapter.streamText({
      model: 'gpt-5.5',
      prompt: 'say hello',
      chatInput: { messages: [{ role: 'user', content: 'say hello' }] },
      sandbox: { workspaceRoot: process.cwd() } as never,
      runner: new StreamingRunner([
        '{"type":"item","item":{"type":"agent_message","content":"legacy-ok"}}\n',
        '{"type":"turn_completed"}\n',
      ]),
    }));

    expect(events).toContainEqual({ type: 'text_delta', text: 'legacy-ok' });
    expect(events.at(-1)).toEqual({ type: 'completed', text: 'legacy-ok' });
  });
});
