export class PromptRunFailureMessage {
  private constructor(private readonly message: string) {}

  static fromError(error: unknown): PromptRunFailureMessage {
    const raw = error instanceof Error ? error.message : String(error);
    const message = stripTerminalControls(raw);
    if (/ollama/i.test(message) && /pull model manifest|file does not exist/i.test(message)) {
      return new PromptRunFailureMessage(
        '선택한 Ollama 모델을 현재 CLI에서 찾을 수 없습니다. Preset에서 로컬 Ollama Library 모델을 다시 선택해 주세요.',
      );
    }
    if (/ollama/i.test(message) && /unknown flag.*think/i.test(message)) {
      return new PromptRunFailureMessage(
        '현재 설치된 Ollama CLI가 추론 옵션을 지원하지 않습니다. Ollama를 업데이트하거나 다른 모델을 선택해 주세요.',
      );
    }
    return new PromptRunFailureMessage(message || '응답 생성 실패');
  }

  text(): string {
    return this.message;
  }
}

export function stripTerminalControls(text: string): string {
  return text
    .replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\u001b[@-Z\\-_]/g, '')
    .replace(/\r/g, '\n')
    .replace(/\u0008+/g, '')
    .replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function friendlyAIErrorMessage(error: unknown): string {
  return PromptRunFailureMessage.fromError(error).text();
}
