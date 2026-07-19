import { describe, expect, it } from 'vitest';
import { TerminalChatClient } from './terminal-chat-client.js';

describe('TerminalChatClient', () => {
  it('redacts large context and command details from pretty output', () => {
    const output: string[] = [];
    const client = TerminalChatClient.from({
      outputMode: 'pretty',
      output: {
        write: line => output.push(line),
      },
    });

    client.emit('orchestrator_run_started', {
      run: {
        id: 'run-1',
        requestRefId: 'req-1',
        userInstruction: 'secret instruction',
        status: 'running',
        contextRefs: [{
          kind: 'workspace_file',
          path: '/repo/memo.md',
          name: 'memo.md',
          content: 'PRIVATE_CONTEXT_SHOULD_NOT_PRINT',
        }],
      },
    });
    client.emit('chat_trace_event', {
      event: {
        type: 'terminal',
        command: 'rg PRIVATE_CONTEXT_SHOULD_NOT_PRINT memo.md',
        status: 'blocked',
        policy: 'disabled',
      },
    });
    client.emit('run_trace_event', {
      event: {
        type: 'instruction_created',
        status: 'success',
        summary: 'content:\nPRIVATE_CONTEXT_SHOULD_NOT_PRINT',
      },
    });
    client.emit('runtime_manifest_snapshot', {
      manifest: {
        id: 'manifest-1',
        runId: 'sub-1',
        providerId: 'codex',
        model: 'gpt-test',
        instructions: 'PRIVATE_CONTEXT_SHOULD_NOT_PRINT',
        loadedContext: [{
          kind: 'workspace_file',
          path: '/repo/memo.md',
          content: 'PRIVATE_CONTEXT_SHOULD_NOT_PRINT',
        }],
        assembly: {
          selectedRuntimePolicyHookNames: ['validateOutputContract'],
          requiredApprovals: ['workspace.edit'],
        },
      },
    });

    const text = output.join('');

    expect(text).toContain('contextRefCount');
    expect(text).toContain('"type":"terminal"');
    expect(text).toContain('"loadedContextCount":1');
    expect(text).not.toContain('PRIVATE_CONTEXT_SHOULD_NOT_PRINT');
    expect(text).not.toContain('secret instruction');
    expect(text).not.toContain('rg PRIVATE_CONTEXT');
  });

  it('keeps JSON output unchanged for machine capture', () => {
    const output: string[] = [];
    const client = TerminalChatClient.from({
      outputMode: 'json',
      output: {
        write: line => output.push(line),
      },
    });

    client.emit('chat_trace_event', {
      event: {
        type: 'terminal',
        command: 'rg exact-command',
        status: 'blocked',
        policy: 'disabled',
      },
    });

    expect(output.join('')).toContain('exact-command');
  });
});
