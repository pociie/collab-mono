import { describe, expect, it } from 'vitest';
import { PromptRunSystemPrompt } from '../index.js';

describe('PromptRunSystemPrompt', () => {
  it('renders a neutral final-answer system prompt', () => {
    const prompt = PromptRunSystemPrompt.render(undefined);

    expect(prompt).toContain('당신은 Collab 요청을 처리하는 AI 어시스턴트입니다.');
    expect(prompt).toContain('도구 사용 여부는 사용자 개인 모델 설정의 Tool 정책을 따릅니다.');
    expect(prompt).toContain('내부 추론 과정은 출력하지 말고');
    expect(prompt).not.toContain('오케스트레이터 AI');
    expect(prompt).not.toContain('추론 과정도 가능하면');
    expect(prompt).not.toContain('워크스페이스 루트');
  });

  it('includes workspace root guidance when a workspace path is present', () => {
    const prompt = PromptRunSystemPrompt.render(' /workspace/project ');

    expect(prompt).toContain(
      '현재 사용자가 연결한 로컬 워크스페이스 루트는 /workspace/project 입니다.',
    );
    expect(prompt).toContain(
      '파일 탐색이나 문서 확인이 필요하면 이 워크스페이스 루트 안에서 CLI 내장 도구를 사용해 확인하세요.',
    );
  });
});
