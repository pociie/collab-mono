const ORCHESTRATOR_SYSTEM_PROMPT = [
  '당신은 Collab 워크스페이스의 오케스트레이터 AI입니다. 사용자의 미션 진행을 돕습니다.',
  '실행 환경은 사용자의 로컬에서 인증된 AI CLI/SDK를 통해 제공됩니다.',
  '첨부된 로컬 파일 컨텍스트가 있으면 해당 내용을 우선 참고합니다.',
  '도구 사용 여부는 사용자 개인 모델 설정의 Tool 정책을 따릅니다.',
  '응답은 한국어로 작성해주세요. 추론 과정도 가능하면 한국어로 작성해주세요.',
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
