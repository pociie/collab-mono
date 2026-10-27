import { describe, expect, it } from 'vitest';
import { buildDocumentDraftPrompt, isPlanDocumentRequest } from './document-draft-prompt.js';

const baseInput = {
  title: '날씨 정보 조사 계획',
  areaLabel: '기획',
  dueDate: '2026-10-27',
};

describe('buildDocumentDraftPrompt', () => {
  it('preserves a planning request and adds the repository plan-writing contract', () => {
    const userPrompt = '날씨 정보를 조사하기 위한 계획 문서를 작성해줘.';
    const prompt = buildDocumentDraftPrompt({ ...baseInput, userPrompt });

    expect(prompt).toContain(userPrompt);
    expect(prompt).toContain(
      'artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md',
    );
    expect(prompt).toContain(
      'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
    );
    expect(prompt).toContain(
      'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/SKILL.md',
    );
    expect(prompt).toContain(
      'artifacts/agents/agent-operation/skill/planning-and-task-breakdown/references/plan-writing-protocol.md',
    );
    expect(prompt).toContain(
      'artifacts/agent-loop/execution-preparation/prompt-assistance/skill/prepare-instruction-envelope/SKILL.md',
    );
    expect(prompt).toContain('계획 스킬 프로필: plan-document-generation/v1');
    expect(prompt).toContain('문서 상태는 draft_pending_readiness입니다');
    expect(prompt).toContain('Mission 추출 계약: collab-anchor-v1');
    expect(prompt).toContain('Mission-Goal 구조 계약: collab-mission-goals-v1');
    expect(prompt).toContain('<!-- collab:anchor id="mission-영문-소문자-숫자-하이픈" -->');
    expect(prompt).toContain('### Mission: {제목}');
    expect(prompt).toContain('##### Goal: {제목}');
    expect(prompt).toContain('범위 확정, 데이터 준비, 통계 산출');
    expect(prompt).toContain('조사 질문, 우선할 출처 유형, 최신성 기준, 교차 검증 방법');
    expect(prompt).toContain('아직 수행하지 않은 조사나 검증을 완료된 사실처럼 표현하지 마세요');
    expect(prompt).toContain('문서 제목: 날씨 정보 조사 계획');
  });

  it('adds the bounded Mission contract to non-plan drafts without the full plan contract', () => {
    const prompt = buildDocumentDraftPrompt({
      ...baseInput,
      userPrompt: '결제 모듈 요구사항 문서를 작성해줘.',
    });

    expect(prompt).not.toContain('[계획 문서 계약]');
    expect(prompt).toContain('[Mission 계획·준비 스킬 컨텍스트]');
    expect(prompt).toContain(
      '적용 스킬: loop-plan-generation, planning-and-task-breakdown, plan-execution-readiness-review',
    );
    expect(prompt).toContain('Mission 추출 계약: collab-anchor-v1');
    expect(prompt).toContain('Mission-Goal 구조 계약: collab-mission-goals-v1');
    expect(prompt).toContain('반드시 `## Missions` 섹션');
    expect(prompt).toContain('같은 목적·소유권·완료 판단을 공유하는 단계');
    expect(prompt).toContain('여섯 상세 필드는 각각');
    expect(prompt).toContain('[사용자 요청 — 원문을 문서 목적의 최우선 근거로 사용]');
  });
});

describe('isPlanDocumentRequest', () => {
  it.each([
    '계획 문서를 작성해줘',
    '조사 로드맵 작성',
    'Create a research plan',
    '서울시 날씨 정보를 조사하고 싶어. 이러한 작업을 진행할 수 있도록 문서를 생성해줘.',
  ])('recognizes planning intent in %s', request => {
    expect(isPlanDocumentRequest(request)).toBe(true);
  });
});
