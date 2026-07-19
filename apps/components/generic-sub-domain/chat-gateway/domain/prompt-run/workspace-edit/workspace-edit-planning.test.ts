import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditPlanning,
} from '../index.js';

describe('WorkspaceEditPlanning', () => {
  it('describes the structured output schema for workspace edit planning', () => {
    expect(WorkspaceEditPlanning.structuredOutputSchema()).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'files'],
      properties: {
        summary: { type: 'string' },
        files: {
          type: 'array',
          maxItems: 24,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['path', 'action', 'content'],
            properties: {
              path: { type: 'string' },
              action: { type: 'string', enum: ['create', 'update'] },
              content: { type: 'string' },
            },
          },
        },
      },
    });
  });

  it('renders workspace edit planning instructions from workspace evidence', () => {
    const instruction = WorkspaceEditPlanning.instructionFor({
      content: 'README를 업데이트해줘',
      workspacePath: '/workspace',
      history: [
        { role: 'user', content: '이전 요청' },
        { role: 'assistant', content: '이전 응답' },
      ],
      renderedContext: '[Context]\nREADME.md',
      attachments: [{
        path: 'notes.md',
        name: 'notes.md',
        content: 'Use concise docs',
      }],
    });

    expect(instruction).toContain('워크스페이스 루트: /workspace');
    expect(instruction).toContain('사용자 요청을 실제 파일 생성/수정 계획으로 변환하세요.');
    expect(instruction).toContain('[최근 대화]');
    expect(instruction).toContain('assistant:\n이전 응답');
    expect(instruction).toContain('[Context]\nREADME.md');
    expect(instruction).toContain('[첨부 1] notes.md');
    expect(instruction).toContain('[사용자 요청]\nREADME를 업데이트해줘');
  });

  it('describes a claimed agent workspace edit planning run', () => {
    const description = WorkspaceEditPlanning.from({
      agent: {
        agent: {
          id: 'writer',
          name: 'Writer',
        },
      },
    }).description();

    expect(description).toEqual({
      label: 'Writer',
      purpose: 'Writer가 요청을 파일 생성/수정 계획으로 변환합니다.',
    });
  });

  it('uses fallback planning language when no agent is claimed', () => {
    const description = WorkspaceEditPlanning.from({}).description();

    expect(description).toEqual({
      label: '워크스페이스 파일 작성',
      purpose: '사용자 요청을 파일 생성/수정 계획으로 변환하고 런타임이 적용할 산출물을 준비합니다.',
    });
  });

  it('uses an agent id when the display name is absent', () => {
    const description = WorkspaceEditPlanning.from({
      agent: {
        agent: {
          id: 'writer',
        },
      },
    }).description();

    expect(description).toEqual({
      label: '워크스페이스 파일 작성',
      purpose: 'writer가 요청을 파일 생성/수정 계획으로 변환합니다.',
    });
  });
});
