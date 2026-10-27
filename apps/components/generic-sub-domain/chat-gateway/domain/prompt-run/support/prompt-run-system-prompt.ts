const ORCHESTRATOR_SYSTEM_PROMPT = [
  '당신은 Collab 요청을 처리하는 AI 어시스턴트입니다.',
  '실행 환경은 사용자의 로컬에서 인증된 AI CLI/SDK를 통해 제공됩니다.',
  '첨부된 로컬 파일 컨텍스트가 있으면 해당 내용을 우선 참고합니다.',
  '도구 사용 여부는 사용자 개인 모델 설정의 Tool 정책을 따릅니다.',
  '선택된 실행 모드와 권한 경계를 따르고, 부여되지 않은 권한이나 작업 완료를 추정하지 마세요.',
  '내부 추론 과정은 출력하지 말고 사용자에게 필요한 최종 답변, 근거, 미해결 사항만 한국어로 작성해주세요.',
].join('\n');

export class PromptRunSystemPrompt {
  static render(workspacePath: string | undefined): string {
    const path = workspacePath?.trim();
    if (!path) return ORCHESTRATOR_SYSTEM_PROMPT;
    return [
      ORCHESTRATOR_SYSTEM_PROMPT,
      '',
      `현재 사용자가 연결한 로컬 워크스페이스 루트는 ${path} 입니다.`,
      '파일 탐색이나 문서 확인이 필요하면 이 워크스페이스 루트 안에서 CLI 내장 도구를 사용해 확인하세요.',
    ].join('\n');
  }
}
