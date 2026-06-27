import type { WorkspaceEditPlan } from '../types.js';

export const MAX_PATCH_CHARS = 8_000;

export const WORKSPACE_EDIT_PLAN_SCHEMA = {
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
    verification: {
      type: 'array',
      items: { type: 'string' },
    },
  },
};

export function isWorkspaceEditRequest(text: string): boolean {
  return /(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스).*(?:작성|생성|만들|구현|개발|추가|저장)|(?:작성|생성|만들|구현|개발|추가|저장).*(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스)/i.test(text);
}

export function synthesizeApprovalPatch(
  path: string,
  action: WorkspaceEditPlan['files'][number]['action'],
  content: string,
): string {
  const header = action === 'create'
    ? `--- /dev/null\n+++ b/${path}`
    : `--- a/${path}\n+++ b/${path}`;
  const slice = content.length > MAX_PATCH_CHARS ? `${content.slice(0, MAX_PATCH_CHARS)}\n… (생략됨)` : content;
  const body = slice.split('\n').map(line => `+${line}`).join('\n');
  return `${header}\n${body}`;
}
