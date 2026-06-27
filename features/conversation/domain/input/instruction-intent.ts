export type InstructionIntent =
  | { kind: 'status_requested' }
  | { kind: 'workspace_change_requested' }
  | { kind: 'reply_requested' };

export function classifyInstructionIntent(content: string): InstructionIntent {
  if (isStatusInquiry(content)) return { kind: 'status_requested' };
  if (isWorkspaceChangeInstruction(content)) return { kind: 'workspace_change_requested' };
  return { kind: 'reply_requested' };
}

export function isStatusInquiry(content: string): boolean {
  return /(?:현재|지금).*(?:작업|진행|상태)|(?:작업|진행).*(?:뭐|무엇|어떤|상태)|status/i.test(content);
}

export function isWorkspaceChangeInstruction(content: string): boolean {
  return /(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스).*(?:작성|생성|만들|구현|개발|추가|저장)|(?:작성|생성|만들|구현|개발|추가|저장).*(?:파일|코드|문서|예제|README|readme|소프트웨어|프로젝트|워크스페이스)/i.test(content);
}
