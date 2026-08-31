import { describe, expect, it } from 'vitest';
import {
  budgetItemsFromRuntimeContext,
  chatRuntimeContextRefOf,
  compactChatRuntimeContextRefs,
  loadedContextItemsFromRuntimeContext,
  RuntimeContextBudgetMaterial,
  ChatRuntimeContextRefModel,
  runtimeContextPrimaryContentLength,
  type ChatRuntimeContextRef,
} from './runtime-context.js';

const compacted = '...(컨텍스트 예산 초과로 일부만 포함됨)';

class DefaultProjectionContextRefModel extends ChatRuntimeContextRefModel {
  constructor(ref: ChatRuntimeContextRef) {
    super(ref);
  }

  primaryContentLength(): number {
    return 0;
  }
}

describe('runtime context reference models', () => {
  it('projects budget material without retaining unknown context kinds', () => {
    expect(budgetItemsFromRuntimeContext(undefined, undefined)).toEqual([]);

    const material = RuntimeContextBudgetMaterial.fromRuntimeContext({
      agentInstructions: 'guide',
      contextRefs: [
        { kind: 'workspace_file', path: 'empty.ts', name: 'empty.ts' },
        { kind: 'custom_context', id: 'custom', content: 'ignored' },
      ],
    });

    const items = material.budgetItems();
    expect(items).toEqual([
      { kind: 'agentInstructions', chars: 5 },
      { kind: 'explicitFileRefs', chars: 0 },
    ]);
    (items[0] as { chars: number }).chars = 99;
    expect(material.budgetItems()[0]).toEqual({ kind: 'agentInstructions', chars: 5 });
    expect(
      RuntimeContextBudgetMaterial.fromRuntimeContext({
        agentInstructions: 'x'.repeat(8_001),
      }).budgetReport(),
    ).toMatchObject({ exceededKinds: ['agentInstructions'] });
  });

  it('handles workspace, message, and mission reference alternatives', () => {
    const file = chatRuntimeContextRefOf({
      kind: 'workspace_file' as const,
      path: 'src/a.ts',
      name: 'a.ts',
      content: 'abcdef',
    });
    expect(file.primaryContentLength()).toBe(6);
    expect(file.compact(3)).toMatchObject({
      truncated: true,
      content: expect.stringContaining(compacted),
    });
    expect(file.compact(10)).toEqual(file.snapshot());
    expect(file.toLoadedContextItem()).toEqual({
      kind: 'workspace_file',
      label: 'a.ts',
      path: 'src/a.ts',
      excerpt: 'abcdef',
    });

    const emptyFile = chatRuntimeContextRefOf({
      kind: 'workspace_file' as const,
      path: 'src/empty.ts',
      name: 'empty.ts',
    });
    expect(emptyFile.primaryContentLength()).toBe(0);
    expect(emptyFile.compact(0)).toEqual(emptyFile.snapshot());
    expect(emptyFile.toLoadedContextItem().excerpt).toBeUndefined();

    const directory = chatRuntimeContextRefOf({
      kind: 'workspace_directory' as const,
      path: 'src',
      name: 'src',
      tree: 'a\nb\nc',
    });
    expect(directory.primaryContentLength()).toBe(5);
    expect(directory.compact(2).tree).toContain(compacted);
    expect(directory.compact(10)).toEqual(directory.snapshot());
    expect(directory.toLoadedContextItem()).toMatchObject({ path: 'src', excerpt: 'a\nb\nc' });
    const emptyDirectory = chatRuntimeContextRefOf({
      kind: 'workspace_directory' as const,
      path: 'empty',
      name: 'empty',
    });
    expect(emptyDirectory.primaryContentLength()).toBe(0);
    expect(emptyDirectory.compact(0)).toEqual(emptyDirectory.snapshot());

    const message = chatRuntimeContextRefOf({
      kind: 'chat_message' as const,
      id: 'message-1',
      label: 'User',
      excerpt: 'short',
      content: 'long message',
    });
    expect(message.primaryContentLength()).toBe(12);
    expect(message.compact(4).content).toContain(compacted);
    expect(message.compact(20)).toEqual(message.snapshot());
    expect(message.toLoadedContextItem()).toEqual({
      kind: 'chat_message',
      label: 'User',
      excerpt: 'short',
    });

    const bodyMission = chatRuntimeContextRefOf({
      kind: 'mission_doc' as const,
      id: 'mission-body',
      label: 'Mission',
      excerpt: 'fallback',
      body: 'mission body',
    });
    expect(bodyMission.primaryContentLength()).toBe(12);
    expect(bodyMission.compact(3).body).toContain(compacted);
    expect(bodyMission.compact(30)).toEqual(bodyMission.snapshot());
    expect(bodyMission.toLoadedContextItem().excerpt).toBe('fallback');

    const excerptMission = chatRuntimeContextRefOf({
      kind: 'mission_doc' as const,
      id: 'mission-excerpt',
      label: 'Mission excerpt',
      excerpt: 'excerpt only',
    });
    expect(excerptMission.primaryContentLength()).toBe(12);
    expect(excerptMission.compact(3).excerpt).toContain(compacted);
    expect(excerptMission.compact(30)).toEqual(excerptMission.snapshot());
    const emptyMission = chatRuntimeContextRefOf({
      kind: 'mission_doc' as const,
      id: 'mission-empty',
      label: 'Empty mission',
    });
    expect(emptyMission.primaryContentLength()).toBe(0);
    expect(emptyMission.compact(0)).toEqual(emptyMission.snapshot());
  });

  it('handles diff summaries, patch allocation, and absent diff fields', () => {
    const diff = chatRuntimeContextRefOf({
      kind: 'git_diff' as const,
      id: 'diff-1',
      label: 'Diff',
      summary: 'summary',
      excerpt: 'excerpt',
      files: [
        { path: 'a.ts', patch: 'abcdef', additions: 1, deletions: 2 },
        { path: 'b.ts', additions: 3 },
        { path: 'c.ts', patch: 'tail' },
      ],
    });
    expect(diff.primaryContentLength()).toBeGreaterThan(7);
    expect(diff.compact(3)).toMatchObject({
      summary: expect.stringContaining(compacted),
      files: [],
    });
    const allocated = diff.compact(12);
    expect(allocated.files?.[0]?.patch).toContain(compacted);
    expect(allocated.files?.[1]?.patch).toBeUndefined();
    expect(allocated.files?.[2]?.patch).toBeUndefined();
    expect(diff.toLoadedContextItem()).toMatchObject({ label: 'Diff', excerpt: 'summary' });

    const noSummary = chatRuntimeContextRefOf({
      kind: 'git_diff' as const,
      id: 'diff-2',
      label: 'No summary',
      excerpt: 'fallback excerpt',
      files: [
        { path: 'a.ts', patch: 'ok' },
        { path: 'b.ts', binary: true },
      ],
    });
    expect(noSummary.primaryContentLength()).toBeGreaterThan(0);
    expect(noSummary.compact(20).files?.[0]?.patch).toBe('ok');
    expect(noSummary.toLoadedContextItem().excerpt).toBe('fallback excerpt');

    const empty = chatRuntimeContextRefOf({
      kind: 'git_diff' as const,
      id: 'diff-3',
      label: 'Empty diff',
    });
    expect(empty.primaryContentLength()).toBe(0);
    expect(empty.compact(0)).toMatchObject({ summary: '', files: [] });
    expect(empty.toLoadedContextItem().excerpt).toBeUndefined();
  });

  it('handles recalled and ordinary orchestrator and sub-agent run alternatives', () => {
    const cases: ChatRuntimeContextRef[] = [
      {
        kind: 'orchestrator_run',
        runId: 'orchestrator-final',
        label: 'Final',
        finalAnswer: 'final answer',
        userInstruction: 'instruction',
        excerpt: 'excerpt',
        recalled: true,
      },
      {
        kind: 'orchestrator_run',
        runId: 'orchestrator-instruction',
        label: 'Instruction',
        userInstruction: 'instruction only',
        excerpt: 'excerpt',
      },
      {
        kind: 'orchestrator_run',
        runId: 'orchestrator-excerpt',
        label: 'Excerpt',
        excerpt: 'excerpt only',
        recalled: true,
      },
      { kind: 'orchestrator_run', runId: 'orchestrator-empty', label: 'Empty' },
      {
        kind: 'sub_agent_run',
        runId: 'agent-output',
        label: 'Output',
        outputContent: 'agent output',
        instruction: 'instruction',
        excerpt: 'excerpt',
        recalled: true,
      },
      {
        kind: 'sub_agent_run',
        runId: 'agent-instruction',
        label: 'Instruction',
        instruction: 'agent instruction',
        excerpt: 'excerpt',
      },
      {
        kind: 'sub_agent_run',
        runId: 'agent-excerpt',
        label: 'Excerpt',
        excerpt: 'agent excerpt',
        recalled: true,
      },
      { kind: 'sub_agent_run', runId: 'agent-empty', label: 'Empty' },
    ];
    const models = cases.map(chatRuntimeContextRefOf);

    expect(models.map(model => model.primaryContentLength())).toEqual([
      12, 16, 12, 0, 12, 17, 13, 0,
    ]);
    expect(models[0]!.compact(3)).toMatchObject({
      finalAnswer: expect.stringContaining(compacted),
    });
    expect(models[1]!.compact(3)).toMatchObject({
      userInstruction: expect.stringContaining(compacted),
    });
    expect(models[2]!.compact(30)).toEqual(models[2]!.snapshot());
    expect(models[4]!.compact(3)).toMatchObject({
      outputContent: expect.stringContaining(compacted),
    });
    expect(models[5]!.compact(3)).toMatchObject({
      instruction: expect.stringContaining(compacted),
    });
    expect(models[6]!.compact(30)).toEqual(models[6]!.snapshot());
    expect(models[0]!.toLoadedContextItem()).toMatchObject({
      kind: 'session_recall',
      excerpt: 'final answer',
    });
    expect(models[1]!.toLoadedContextItem()).toMatchObject({
      kind: 'orchestrator_run',
      excerpt: 'excerpt',
    });
    expect(models[2]!.toLoadedContextItem().excerpt).toBe('excerpt only');
    expect(models[4]!.toLoadedContextItem()).toMatchObject({
      kind: 'session_recall',
      excerpt: 'agent output',
    });
    expect(models[5]!.toLoadedContextItem()).toMatchObject({
      kind: 'sub_agent_run',
      excerpt: 'excerpt',
    });
    expect(models[6]!.toLoadedContextItem().excerpt).toBe('agent excerpt');
  });

  it('handles generic references and loaded-context optional projections', () => {
    const content = chatRuntimeContextRefOf({
      kind: 'custom',
      id: 'custom-id',
      label: 'Custom label',
      path: 'custom/path',
      excerpt: 'fallback',
      content: 'custom content',
    });
    expect(content.primaryContentLength()).toBe(14);
    expect(content.compact(3).content).toContain(compacted);
    expect(content.compact(30)).toEqual(content.snapshot());
    expect(content.toLoadedContextItem()).toEqual({
      kind: 'custom',
      label: 'Custom label',
      path: 'custom/path',
      excerpt: 'fallback',
    });

    const excerpt = chatRuntimeContextRefOf({ kind: 'excerpt', path: 'path', excerpt: 'excerpt' });
    expect(excerpt.primaryContentLength()).toBe(7);
    expect(excerpt.compact(3).excerpt).toContain(compacted);
    expect(excerpt.compact(30)).toEqual(excerpt.snapshot());
    expect(excerpt.toLoadedContextItem().label).toBe('path');

    const byId = chatRuntimeContextRefOf({ kind: 'id-only', id: 'id' });
    const byKind = chatRuntimeContextRefOf({ kind: 'kind-only' });
    expect(byId.primaryContentLength()).toBe(0);
    expect(byId.compact(0)).toEqual(byId.snapshot());
    expect(byId.toLoadedContextItem().label).toBe('id');
    expect(byKind.toLoadedContextItem()).toMatchObject({ label: 'kind-only', excerpt: undefined });

    expect(
      loadedContextItemsFromRuntimeContext({
        workspacePath: 'workspace',
        agent: { id: 'agent-id', instructions: '  multi\n line  instruction  ' },
        contextRefs: [content.snapshot()],
      }),
    ).toEqual([
      { kind: 'workspace_root', label: '연결된 워크스페이스 루트', path: 'workspace' },
      { kind: 'agent_instruction', label: 'agent-id 지침', excerpt: 'multi line instruction' },
      content.toLoadedContextItem(),
    ]);
    expect(loadedContextItemsFromRuntimeContext({ agent: { id: 'idle' } })).toEqual([]);
    expect(loadedContextItemsFromRuntimeContext({})).toEqual([]);

    expect(
      new DefaultProjectionContextRefModel({
        kind: 'default',
        label: 'Explicit',
      }).toLoadedContextItem(),
    ).toEqual({ kind: 'default', label: 'Explicit' });
    expect(
      new DefaultProjectionContextRefModel({ kind: 'default', label: '' }).toLoadedContextItem(),
    ).toEqual({ kind: 'default', label: 'default' });
    expect(new DefaultProjectionContextRefModel({ kind: 'default' }).toLoadedContextItem()).toEqual(
      { kind: 'default', label: 'default' },
    );
  });

  it('compacts only over-budget known refs and preserves unknown refs', () => {
    const short = {
      kind: 'chat_message' as const,
      id: 'short',
      label: 'Short',
      excerpt: '',
      content: 'ok',
    };
    expect(compactChatRuntimeContextRefs([short])).toEqual({ refs: [short], compactedKinds: [] });

    const first = {
      kind: 'chat_message' as const,
      id: 'first',
      label: 'First',
      excerpt: '',
      content: 'a'.repeat(10_000),
    };
    const second = {
      kind: 'chat_message' as const,
      id: 'second',
      label: 'Second',
      excerpt: '',
      content: 'b'.repeat(10_000),
    };
    const unknown = { kind: 'custom', id: 'unknown', content: 'c'.repeat(20_000) };
    const result = compactChatRuntimeContextRefs([first, unknown, second]);
    expect(result.compactedKinds).toEqual(['previousReplies']);
    expect(result.refs[0]!.content).toContain(compacted);
    expect(result.refs[1]).toEqual(unknown);
    expect(result.refs[2]!.content).toContain(compacted);
    expect(runtimeContextPrimaryContentLength(result.refs[1]!)).toBe(20_000);
  });
});
