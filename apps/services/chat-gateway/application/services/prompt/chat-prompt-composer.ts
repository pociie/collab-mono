import type {
  ChatContextRefDto,
  OrchestratorRunDto,
  SubAgentRunDto,
} from '../types.js';

const ORCHESTRATOR_SYSTEM_PROMPT = [
  '당신은 Collab 워크스페이스의 오케스트레이터 AI입니다. 사용자의 미션 진행을 돕습니다.',
  '실행 환경은 사용자의 로컬에서 인증된 AI CLI/SDK를 통해 제공됩니다.',
  '첨부된 로컬 파일 컨텍스트가 있으면 해당 내용을 우선 참고합니다.',
  '도구 사용 여부는 사용자 개인 모델 설정의 Tool 정책을 따릅니다.',
  '응답은 한국어로 작성해주세요. 추론 과정도 가능하면 한국어로 작성해주세요.',
].join('\n');

export type PromptRunLookup = {
  orchestratorRunById?: (runId: string) => OrchestratorRunDto | undefined;
  subAgentRunById?: (runId: string) => SubAgentRunDto | undefined;
};

export function chatSystemPrompt(workspacePath: string | undefined): string {
  const path = workspacePath?.trim();
  if (!path) return ORCHESTRATOR_SYSTEM_PROMPT;
  return [
    ORCHESTRATOR_SYSTEM_PROMPT,
    '',
    `현재 사용자가 연결한 로컬 워크스페이스 루트는 ${path} 입니다.`,
    '파일 탐색이나 문서 확인이 필요하면 이 워크스페이스 루트 안에서 CLI 내장 도구를 사용해 확인하세요.',
  ].join('\n');
}

export function contextRefsPrompt(
  contextRefs: readonly ChatContextRefDto[] | undefined,
  lookup: PromptRunLookup = {},
): string {
  if (!contextRefs || contextRefs.length === 0) return '';
  const blocks = contextRefs.map((ref, index) => {
    if (ref.kind === 'chat_message') {
      return [
        `[참조 컨텍스트 ${index + 1}: 이전 AI 답변]`,
        `id: ${ref.id}`,
        `label: ${ref.label}`,
        `excerpt: ${ref.excerpt}`,
        ref.content,
      ].join('\n');
    }
    if (ref.kind === 'workspace_file') {
      return [
        `[참조 컨텍스트 ${index + 1}: 워크스페이스 파일]`,
        `path: ${ref.path}`,
        `name: ${ref.name}`,
        ref.content ? `content:\n${ref.content}` : '(파일 내용을 읽지 못했습니다)',
        ref.truncated ? `(파일이 길어 일부만 포함되었습니다)` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'workspace_directory') {
      const contextFilesBlock = (ref.contextFiles ?? []).length > 0
        ? [
            '주변 프로젝트 지침 파일:',
            ...(ref.contextFiles ?? []).map(file =>
              `--- ${file.name} (${file.path})${file.truncated ? ' · 일부만 포함' : ''} ---\n${file.content}`,
            ),
          ].join('\n')
        : '';
      return [
        `[참조 컨텍스트 ${index + 1}: 워크스페이스 디렉터리]`,
        `path: ${ref.path}`,
        `name: ${ref.name}`,
        `role: ${ref.role ?? 'context'}`,
        ref.role === 'target'
          ? '이 디렉터리는 사용자가 파일 생성/수정 대상으로 지정한 위치입니다.'
          : '',
        ref.tree ? `directory tree:\n${ref.tree}` : '',
        ref.fileCount !== undefined ? `fileCount: ${ref.fileCount}` : '',
        contextFilesBlock,
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'orchestrator_run') {
      const run = lookup.orchestratorRunById?.(ref.runId);
      const instruction = run?.userInstruction ?? ref.userInstruction;
      const finalAnswer = run?.finalAnswer ?? ref.finalAnswer;
      return [
        `[참조 컨텍스트 ${index + 1}: Orchestrator Run${ref.recalled ? ' · 세션 recall' : ''}]`,
        `runId: ${ref.runId}`,
        `label: ${ref.label}`,
        ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
        instruction ? `instruction:\n${instruction}` : '',
        finalAnswer ? `finalAnswer:\n${finalAnswer}` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'sub_agent_run') {
      const run = lookup.subAgentRunById?.(ref.runId);
      const instruction = run?.instruction ?? ref.instruction;
      const output = run?.output?.content ?? ref.outputContent;
      return [
        `[참조 컨텍스트 ${index + 1}: Sub-agent Run${ref.recalled ? ' · 세션 recall' : ''}]`,
        `runId: ${ref.runId}`,
        `label: ${ref.label}`,
        ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
        instruction ? `instruction:\n${instruction}` : '',
        output ? `output:\n${output}` : '',
        run?.output?.data ? `data:\n${JSON.stringify(run.output.data, null, 2)}` : '',
      ].filter(Boolean).join('\n');
    }
    if (ref.kind === 'git_diff') {
      const fileBlocks = (ref.files ?? []).map(file => [
        `--- ${file.path}${file.status ? ` (${file.status})` : ''} ---`,
        file.binary
          ? '(binary file)'
          : file.patch ?? `+${file.additions ?? 0} -${file.deletions ?? 0}`,
      ].join('\n'));
      return [
        `[참조 컨텍스트 ${index + 1}: Git Diff]`,
        `id: ${ref.id}`,
        `label: ${ref.label}`,
        ref.summary ? `summary: ${ref.summary}` : ref.excerpt ? `summary: ${ref.excerpt}` : '',
        fileBlocks.length > 0 ? `files:\n${fileBlocks.join('\n\n')}` : '(변경된 파일이 없거나 diff를 읽지 못했습니다)',
      ].filter(Boolean).join('\n');
    }
    return [
      `[참조 컨텍스트 ${index + 1}: 미션 문서]`,
      `id: ${ref.id}`,
      `label: ${ref.label}`,
      ref.excerpt ? `excerpt: ${ref.excerpt}` : '',
      ref.body ? `body 요약:\n${ref.body}` : '',
    ].filter(Boolean).join('\n');
  });

  return [
    '아래는 사용자가 @ 멘션으로 명시한 구조화 컨텍스트입니다. 일반 대화 기록보다 우선해서 참고하세요.',
    blocks.join('\n\n'),
  ].join('\n\n');
}

export function withContextRefs(
  content: string,
  contextRefs: readonly ChatContextRefDto[] | undefined,
  lookup: PromptRunLookup = {},
): string {
  const context = contextRefsPrompt(contextRefs, lookup);
  return context ? `${content}\n\n${context}` : content;
}

export function workspaceEditPrompt(input: {
  content: string;
  workspacePath: string;
  history: readonly { role: 'user' | 'assistant'; content: string }[];
  contextRefs?: readonly ChatContextRefDto[];
  attachments?: readonly { path: string; name: string; content?: string }[];
  lookup?: PromptRunLookup;
}): string {
  const history = input.history.slice(-8)
    .map(message => `${message.role === 'assistant' ? 'assistant' : 'user'}:\n${message.content}`)
    .join('\n\n');
  const attachments = (input.attachments ?? []).map((attachment, index) => [
    `[첨부 ${index + 1}] ${attachment.name}`,
    `path: ${attachment.path}`,
    attachment.content ? `content:\n${attachment.content}` : '',
  ].filter(Boolean).join('\n')).join('\n\n');

  return [
    `워크스페이스 루트: ${input.workspacePath}`,
    '',
    '사용자 요청을 실제 파일 생성/수정 계획으로 변환하세요.',
    '반드시 워크스페이스 루트 기준 상대 경로를 사용하세요.',
    'README와 예제 코드는 사용자가 바로 실행하거나 읽을 수 있도록 완성된 내용으로 작성하세요.',
    '설명만 하지 말고 생성해야 할 모든 파일의 전체 content를 files 배열에 포함하세요.',
    '',
    history ? `[최근 대화]\n${history}` : '',
    contextRefsPrompt(input.contextRefs, input.lookup),
    attachments ? `[첨부 파일]\n${attachments}` : '',
    `[사용자 요청]\n${input.content}`,
  ].filter(Boolean).join('\n\n');
}

export function statusReportPrompt(publicStatusView: unknown): string {
  return [
    '아래 PublicStatusView만 근거로 현재 Collab 작업 상태를 설명하세요.',
    '대화 로그를 보고 추측하지 마세요. snapshot에 없는 작업은 확인되지 않는다고 말하세요.',
    '사용자에게 raw id, JSON 필드명, 내부 trace detail을 길게 노출하지 마세요.',
    '진행 중인 작업, 확인 대기 중인 승인, 최근 완료/실패를 짧고 명확하게 한국어로 답하세요.',
    '',
    JSON.stringify(publicStatusView, null, 2),
  ].join('\n');
}
