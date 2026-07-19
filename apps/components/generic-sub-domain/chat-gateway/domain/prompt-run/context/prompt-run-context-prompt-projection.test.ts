import { describe, expect, it } from 'vitest';
import {
  PromptRunContextPromptProjection,
  PromptRunContextPromptRefProjection,
} from './prompt-run-context-prompt-projection.js';

describe('PromptRunContextPromptProjection', () => {
  it('does not render prompt context when no refs are provided', () => {
    expect(PromptRunContextPromptProjection.render({ refs: undefined })).toBe('');
    expect(PromptRunContextPromptProjection.render({ refs: [] })).toBe('');
  });

  it('renders workspace context refs as prompt blocks', () => {
    const prompt = PromptRunContextPromptProjection.render({
      refs: [{
        kind: 'workspace_directory',
        path: 'src',
        name: 'src',
        role: 'target',
        tree: 'src/App.tsx',
        fileCount: 1,
        contextFiles: [{
          name: 'README.md',
          path: 'src/README.md',
          content: 'Use local styles.',
          truncated: false,
        }],
      }, {
        kind: 'workspace_file',
        path: 'src/App.tsx',
        name: 'App.tsx',
        content: 'export function App() {}',
        truncated: true,
      }],
    });

    expect(prompt).toContain('구조화 컨텍스트');
    expect(prompt).toContain('[참조 컨텍스트 1: 워크스페이스 디렉터리]');
    expect(prompt).toContain('이 디렉터리는 사용자가 파일 생성/수정 대상으로 지정한 위치입니다.');
    expect(prompt).toContain('--- README.md (src/README.md) ---');
    expect(prompt).toContain('[참조 컨텍스트 2: 워크스페이스 파일]');
    expect(prompt).toContain('(파일이 길어 일부만 포함되었습니다)');
  });

  it('uses prompt run lookup data for recalled run refs', () => {
    const block = PromptRunContextPromptRefProjection.from({
      index: 0,
      ref: {
        kind: 'sub_agent_run',
        runId: 'sub-1',
        label: 'Reviewer',
        recalled: true,
        instruction: 'fallback instruction',
        outputContent: 'fallback output',
      },
      lookup: {
        subAgentRunById: () => ({
          instruction: 'lookup instruction',
          output: {
            content: 'lookup output',
            data: { score: 1 },
          },
        }),
      },
    }).block();

    expect(block).toContain('[참조 컨텍스트 1: Sub-agent Run · 세션 recall]');
    expect(block).toContain('instruction:\nlookup instruction');
    expect(block).toContain('output:\nlookup output');
    expect(block).toContain('"score": 1');
  });

  it('renders git diff and mission document refs without application branching', () => {
    const prompt = PromptRunContextPromptProjection.render({
      refs: [{
        kind: 'git_diff',
        id: 'diff-1',
        label: 'Current diff',
        summary: 'Changed App.tsx',
        files: [{
          path: 'src/App.tsx',
          status: 'modified',
          patch: '@@ patch',
        }],
      }, {
        kind: 'mission_doc',
        id: 'mission-1',
        label: 'Mission',
        excerpt: 'Build app',
        body: 'Detailed mission body',
      }],
    });

    expect(prompt).toContain('[참조 컨텍스트 1: Git Diff]');
    expect(prompt).toContain('--- src/App.tsx (modified) ---');
    expect(prompt).toContain('@@ patch');
    expect(prompt).toContain('[참조 컨텍스트 2: 미션 문서]');
    expect(prompt).toContain('body 요약:\nDetailed mission body');
  });
});
