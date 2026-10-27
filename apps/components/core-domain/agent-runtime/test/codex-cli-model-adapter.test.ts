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

class FailingStreamingRunner implements CliCommandRunner {
  async run(_command: CliCommand): Promise<CliCommandResult> {
    return { stdout: '', stderr: '' };
  }

  async *stream(_command: CliCommand) {
    yield {
      kind: 'stdout' as const,
      chunk: '{"type":"error","message":"The selected model is not supported. model_not_found"}\n',
    };
    throw new Error('codex_model failed with exit code 1');
  }
}

async function collect<T>(events: AsyncIterable<T>): Promise<T[]> {
  const collected: T[] = [];
  for await (const event of events) collected.push(event);
  return collected;
}

const sandbox = {
  workspaceRoot: '/workspace',
  readRoots: ['/workspace'],
  mounts: [
    {
      id: 'codex-home',
      kind: 'approved_root',
      root: '/workspace/.codex',
      access: 'read_only',
      description: 'Pinned Codex authentication root.',
    },
  ],
  execution: { cwd: '/workspace/runtime' },
} as never;

describe('CodexCliModelAdapter', () => {
  it('preserves an explicit absolute Codex executable override', () => {
    const previousExecutable = process.env['COLLAB_CODEX_CLI'];
    process.env['COLLAB_CODEX_CLI'] = '/runtime/bin/codex';
    try {
      const command = new CodexCliModelAdapter().commandForText({
        model: 'gpt-5.5',
        prompt: 'say hello',
        chatInput: {
          messages: [{ role: 'user', content: 'say hello' }],
          reasoningEffort: 'high',
        },
        sandbox,
      });
      expect(command.executable).toBe('/runtime/bin/codex');
      expect(command.args).toEqual(
        expect.arrayContaining([
          'model_reasoning_summary="auto"',
          'hide_agent_reasoning=false',
          'model_reasoning_effort="high"',
        ]),
      );
    } finally {
      if (previousExecutable === undefined) delete process.env['COLLAB_CODEX_CLI'];
      else process.env['COLLAB_CODEX_CLI'] = previousExecutable;
    }
  });

  it('builds only the pinned read-only ephemeral profile and uses execution cwd', () => {
    const adapter = new CodexCliModelAdapter();
    const input = {
      model: 'gpt-5.5',
      prompt: 'say hello',
      chatInput: { messages: [{ role: 'user' as const, content: 'say hello' }] },
      sandbox,
    };

    const text = adapter.commandForText(input);
    const structured = adapter.commandForStructured({
      model: input.model,
      prompt: input.prompt,
      request: { system: '', user: input.prompt, schema: {} },
      sandbox,
    });

    expect(text).toMatchObject({
      profile: 'codex_model',
      policyVersion: 'g2-a1-v1',
      cwd: '/workspace/runtime',
      env: { CODEX_HOME: '/workspace/.codex' },
      stdin: 'say hello',
    });
    expect(text.args.slice(0, 14)).toEqual([
      'exec',
      '--json',
      '--model',
      'gpt-5.5',
      '--sandbox',
      'read-only',
      '--ephemeral',
      '--ignore-user-config',
      '--ignore-rules',
      '--skip-git-repo-check',
      '--strict-config',
      '--color',
      'never',
      '--disable',
    ]);
    expect(text.args.at(-1)).toBe('-');
    expect(text.args).toEqual(
      expect.arrayContaining([
        'web_search="disabled"',
        'model_reasoning_summary="auto"',
        'hide_agent_reasoning=false',
      ]),
    );
    expect(text.args).not.toContain('web_search_cached');
    expect(text.args).not.toContain('web_search_request');
    expect(structured.args[0]).toBe('exec');
    expect(structured.args).not.toContain('--json');
    expect(structured.args.at(-1)).toBe('-');
    expect(structured.cwd).toBe('/workspace/runtime');
  });

  it('streams agent messages from current Codex JSON item.completed events', async () => {
    const adapter = new CodexCliModelAdapter();

    const events = await collect(
      adapter.streamText({
        model: 'gpt-5.5',
        prompt: 'say hello',
        chatInput: { messages: [{ role: 'user', content: 'say hello' }] },
        sandbox,
        runner: new StreamingRunner([
          '{"type":"thread.started","thread_id":"thread-1"}\n',
          '{"type":"turn.started"}\n',
          '{"type":"item.completed","item":{"id":"item_0","type":"agent_message","text":"websocket-ok"}}\n',
          '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}\n',
        ]),
      }),
    );

    expect(events).toContainEqual({ type: 'text_delta', text: 'websocket-ok' });
    expect(events.at(-1)).toEqual({ type: 'completed', text: 'websocket-ok' });
  });

  it('streams Codex reasoning summary items without mixing them into the answer', async () => {
    const adapter = new CodexCliModelAdapter();

    const events = await collect(
      adapter.streamText({
        model: 'gpt-5.5',
        prompt: 'say hello',
        chatInput: { messages: [{ role: 'user', content: 'say hello' }] },
        sandbox,
        runner: new StreamingRunner([
          '{"type":"item.completed","item":{"type":"reasoning","text":"first summary"}}\n',
          '{"type":"item.completed","item":{"type":"reasoning","summary":"second summary"}}\n',
          '{"type":"item.completed","item":{"type":"agent_message","text":"public answer"}}\n',
          '{"type":"turn.completed"}\n',
        ]),
      }),
    );

    expect(events).toEqual(
      expect.arrayContaining([
        { type: 'reasoning_summary_delta', text: 'first summary' },
        { type: 'reasoning_summary_delta', text: 'second summary' },
      ]),
    );
    expect(events).toContainEqual({ type: 'text_delta', text: 'public answer' });
    expect(events.at(-1)).toEqual({ type: 'completed', text: 'public answer' });
  });

  it('preserves a bounded reason when Codex reports an error through JSON stdout', async () => {
    const adapter = new CodexCliModelAdapter();

    await expect(
      collect(
        adapter.streamText({
          model: 'unsupported-model',
          prompt: 'say hello',
          chatInput: { messages: [{ role: 'user', content: 'say hello' }] },
          sandbox,
          runner: new FailingStreamingRunner(),
        }),
      ),
    ).rejects.toThrow('codex_model failed: selected model is not supported');
  });

  it('keeps compatibility with legacy item/content events', async () => {
    const adapter = new CodexCliModelAdapter();

    const events = await collect(
      adapter.streamText({
        model: 'gpt-5.5',
        prompt: 'say hello',
        chatInput: { messages: [{ role: 'user', content: 'say hello' }] },
        sandbox,
        runner: new StreamingRunner([
          '{"type":"item","item":{"type":"agent_message","content":"legacy-ok"}}\n',
          '{"type":"turn_completed"}\n',
        ]),
      }),
    );

    expect(events).toContainEqual({ type: 'text_delta', text: 'legacy-ok' });
    expect(events.at(-1)).toEqual({ type: 'completed', text: 'legacy-ok' });
  });
});
