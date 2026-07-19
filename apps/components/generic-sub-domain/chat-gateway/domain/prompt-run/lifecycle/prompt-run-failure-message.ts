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
