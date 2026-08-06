import { describe, expect, it } from 'vitest';
import {
  CHAT_PROMPT_CLI_USAGE,
  ChatPromptCliUsageError,
  parseChatPromptCliRequest,
} from './chat-prompt-cli-request.js';

describe('parseChatPromptCliRequest', () => {
  it('documents the current package path in CLI help', () => {
    expect(CHAT_PROMPT_CLI_USAGE).toContain(
      'npm --prefix apps/components/generic-sub-domain/chat-gateway run cli',
    );
    expect(CHAT_PROMPT_CLI_USAGE).not.toContain(
      'npm --prefix apps/components/chat-gateway run cli',
    );
  });

  it('maps workspace prompt settings into a SubmitPromptRequest', () => {
    const config = parseChatPromptCliRequest({
      argv: [
        '--content',
        '문서를 요약해줘',
        '--team',
        'team-1',
        '--user',
        'user-1',
        '--provider',
        'openai',
        '--model',
        'gpt-test',
        '--reasoning-effort',
        'high',
        '--workspace',
        '.',
        '--work-session',
        'work-session-1',
        '--file',
        'memo.md',
        '--target-dir',
        'resources/plan',
        '--attach',
        'package.json',
        '--history',
        'user:이전 질문',
        '--history',
        'assistant:이전 답변',
        '--task',
        'task-1:계획 검토',
        '--json',
      ],
      cwd: '/repo',
      env: {},
    });

    expect(config.outputMode).toBe('json');
    expect(config.request).toMatchObject({
      teamId: 'team-1',
      userId: 'user-1',
      content: '문서를 요약해줘',
      providerId: 'openai',
      model: 'gpt-test',
      reasoningEffort: 'high',
      workspacePath: '/repo',
      workSessionId: 'work-session-1',
      history: [
        { role: 'user', content: '이전 질문' },
        { role: 'assistant', content: '이전 답변' },
      ],
      taskRef: {
        id: 'task-1',
        label: '계획 검토',
        status: 'running',
      },
    });
    expect(config.request.contextRefs).toEqual([
      {
        kind: 'workspace_file',
        path: '/repo/memo.md',
        name: 'memo.md',
      },
      {
        kind: 'workspace_directory',
        path: '/repo/resources/plan',
        name: 'plan',
        role: 'target',
      },
    ]);
    expect(config.request.attachments).toEqual([
      {
        path: '/repo/package.json',
        name: 'package.json',
      },
    ]);
    expect(config.request.requestRef).toMatchObject({
      label: 'CLI prompt',
      excerpt: '문서를 요약해줘',
    });
  });

  it('uses stdin content and environment defaults', () => {
    const config = parseChatPromptCliRequest({
      argv: ['--stdin'],
      stdinText: 'stdin prompt\n',
      cwd: '/repo',
      env: {
        CHAT_TEAM_ID: 'team-env',
        CHAT_USER_ID: 'user-env',
      },
    });

    expect(config.request).toMatchObject({
      teamId: 'team-env',
      userId: 'user-env',
      content: 'stdin prompt',
      reasoningEffort: 'medium',
      history: [],
    });
  });

  it('resolves npm --prefix invocations from the original INIT_CWD and workspace root', () => {
    const config = parseChatPromptCliRequest({
      argv: [
        '--content',
        '계획 문서를 확인해줘',
        '--workspace',
        '.',
        '--file',
        'resources/plan/workspace-ui-design.md',
        '--target-dir',
        'docs/plan/harness/harness-develop-loop/patch/work/2026-07-08-workspace-ui-design',
      ],
      cwd: '/repo/apps/components/chat-gateway',
      env: {
        INIT_CWD: '/repo',
      },
    });

    expect(config.request.workspacePath).toBe('/repo');
    expect(config.request.contextRefs).toEqual([
      {
        kind: 'workspace_file',
        path: '/repo/resources/plan/workspace-ui-design.md',
        name: 'workspace-ui-design.md',
      },
      {
        kind: 'workspace_directory',
        path: '/repo/docs/plan/harness/harness-develop-loop/patch/work/2026-07-08-workspace-ui-design',
        name: '2026-07-08-workspace-ui-design',
        role: 'target',
      },
    ]);
  });

  it('maps harness evidence writer options without changing prompt request context refs', () => {
    const config = parseChatPromptCliRequest({
      argv: [
        '--content',
        '계획 문서를 분류해줘',
        '--workspace',
        '.',
        '--file',
        'resources/plan/workspace-ui-design.md',
        '--evidence-json',
        'tmp/evidence.json',
        '--patch-run-id',
        'run-1',
        '--scenario',
        'workspace_ui_plan',
        '--plan',
        'resources/plan/workspace-ui-design.md',
      ],
      cwd: '/repo',
      env: {},
    });

    expect(config.harnessEvidence).toEqual({
      outputPath: '/repo/tmp/evidence.json',
      runId: 'run-1',
      scenarioId: 'workspace_ui_plan',
      plan: 'resources/plan/workspace-ui-design.md',
    });
    expect(config.request.contextRefs).toEqual([
      {
        kind: 'workspace_file',
        path: '/repo/resources/plan/workspace-ui-design.md',
        name: 'workspace-ui-design.md',
      },
    ]);
  });

  it('requires harness evidence identity when writing evidence JSON', () => {
    expect(() =>
      parseChatPromptCliRequest({
        argv: ['--content', 'hello', '--evidence-json', 'tmp/evidence.json'],
        cwd: '/repo',
      }),
    ).toThrow('--patch-run-id is required when --evidence-json is used.');

    expect(() =>
      parseChatPromptCliRequest({
        argv: [
          '--content',
          'hello',
          '--evidence-json',
          'tmp/evidence.json',
          '--patch-run-id',
          'run-1',
        ],
        cwd: '/repo',
      }),
    ).toThrow('--scenario is required when --evidence-json is used.');

    expect(() =>
      parseChatPromptCliRequest({
        argv: [
          '--content',
          'hello',
          '--evidence-json',
          'tmp/evidence.json',
          '--patch-run-id',
          'run-1',
          '--scenario',
          'scenario-1',
        ],
        cwd: '/repo',
      }),
    ).toThrow('--plan is required when --evidence-json is used.');
  });

  it('rejects invalid reasoning effort', () => {
    expect(() =>
      parseChatPromptCliRequest({
        argv: ['--content', 'hello', '--reasoning-effort', 'max'],
      }),
    ).toThrow(ChatPromptCliUsageError);
  });

  it('keeps public execution-mode selection outside the CLI contract', () => {
    expect(() =>
      parseChatPromptCliRequest({
        argv: ['--content', 'hello', '--execution-mode', 'orchestration'],
      }),
    ).toThrow('Unknown option: --execution-mode');
    expect(CHAT_PROMPT_CLI_USAGE).not.toContain('--execution-mode');
  });
});
