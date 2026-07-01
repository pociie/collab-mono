import { describe, expect, it } from 'vitest';
import {
  friendlyAIErrorMessage,
  PromptRunFailureMessage,
  stripTerminalControls,
} from './prompt-run-failure-message.js';

describe('PromptRunFailureMessage', () => {
  it('strips terminal controls and spinner glyphs from raw errors', () => {
    expect(stripTerminalControls('\u001b[31m⠋ failure\r\n\n\n')).toBe('failure');
    expect(PromptRunFailureMessage.fromError(new Error('\u001b[31mboom')).text()).toBe('boom');
  });

  it('maps common Ollama errors to user-facing guidance', () => {
    expect(friendlyAIErrorMessage(
      new Error('ollama: pull model manifest: file does not exist'),
    )).toBe(
      '선택한 Ollama 모델을 현재 CLI에서 찾을 수 없습니다. Preset에서 로컬 Ollama Library 모델을 다시 선택해 주세요.',
    );
    expect(friendlyAIErrorMessage(
      new Error('ollama: unknown flag: --think'),
    )).toBe(
      '현재 설치된 Ollama CLI가 추론 옵션을 지원하지 않습니다. Ollama를 업데이트하거나 다른 모델을 선택해 주세요.',
    );
  });

  it('falls back to a generic failure message for empty errors', () => {
    expect(friendlyAIErrorMessage('')).toBe('응답 생성 실패');
  });
});
