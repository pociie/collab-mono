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
    if (/codex_model/i.test(message) && /unknown feature flag/i.test(message)) {
      return new PromptRunFailureMessage(
        '현재 선택된 Codex CLI가 런타임 기능 프로필과 호환되지 않습니다. Codex CLI 연결 상태를 새로고침하거나 CLI를 업데이트해 주세요.',
      );
    }
    if (/codex_model/i.test(message) && /selected model is not supported/i.test(message)) {
      return new PromptRunFailureMessage(
        '선택한 Codex 모델을 현재 CLI 계정에서 실행할 수 없습니다. 새로고침된 모델 목록에서 다른 모델을 선택해 주세요.',
      );
    }
    if (/codex_model failed with exit code/i.test(message)) {
      return new PromptRunFailureMessage(
        'Codex CLI 실행이 시작되지 않았습니다. Preset에서 Codex 연결과 선택 모델을 확인한 뒤 다시 실행해 주세요.',
      );
    }
    if (/did not return a settlement receipt/i.test(message)) {
      return new PromptRunFailureMessage(
        'Goal Agent 응답에 완료 영수증이 없어 산출물을 확정하지 못했습니다. Goal 결과와 검증 증거를 포함해 다시 실행해 주세요.',
      );
    }
    if (/returned an invalid settlement receipt/i.test(message)) {
      return new PromptRunFailureMessage(
        'Goal Agent가 읽을 수 없는 완료 영수증을 반환해 산출물을 확정하지 못했습니다.',
      );
    }
    if (
      /did not report validated completion|dynamic workflow did not settle every goal agent/i.test(
        message,
      )
    ) {
      return new PromptRunFailureMessage(
        '일부 Goal이 검증된 완료 상태에 도달하지 못했습니다. Goal별 실행 상태와 검증 증거를 확인해 주세요.',
      );
    }
    return new PromptRunFailureMessage('응답 생성 실패');
  }

  text(): string {
    return this.message;
  }
}

export function stripTerminalControls(text: string): string {
  return text
    .replace(oscSequencePattern, '')
    .replace(csiSequencePattern, '')
    .replace(escapeSequencePattern, '')
    .replace(/\r/g, '\n')
    .replace(backspacePattern, '')
    .replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function friendlyAIErrorMessage(error: unknown): string {
  return PromptRunFailureMessage.fromError(error).text();
}

const escapeCharacter = String.fromCharCode(0x1b);
const bellCharacter = String.fromCharCode(0x07);
const backspaceCharacter = String.fromCharCode(0x08);
const escapedEscapeCharacter = escapeRegExp(escapeCharacter);
const escapedBellCharacter = escapeRegExp(bellCharacter);
const escapedBackspaceCharacter = escapeRegExp(backspaceCharacter);

const oscSequencePattern = new RegExp(
  `${escapedEscapeCharacter}\\][^${escapedBellCharacter}]*(?:${escapedBellCharacter}|${escapedEscapeCharacter}\\\\)`,
  'g',
);
const csiSequencePattern = new RegExp(`${escapedEscapeCharacter}\\[[0-?]*[ -/]*[@-~]`, 'g');
const escapeSequencePattern = new RegExp(`${escapedEscapeCharacter}[@-Z\\\\-_]`, 'g');
const backspacePattern = new RegExp(`${escapedBackspaceCharacter}+`, 'g');

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
