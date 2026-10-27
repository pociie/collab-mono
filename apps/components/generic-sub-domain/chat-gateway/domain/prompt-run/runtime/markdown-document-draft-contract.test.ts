import { describe, expect, it } from 'vitest';
import { validateMarkdownDocumentDraft } from './markdown-document-draft-contract.js';

const instruction = ['Markdown 문서 초안을 작성해 주세요.', '문서 제목: 결제 모듈 PRD'].join('\n');

describe('validateMarkdownDocumentDraft', () => {
  it('accepts a non-conversational Markdown body containing the requested title', () => {
    expect(
      validateMarkdownDocumentDraft({
        instruction,
        candidate: '# 결제 모듈 PRD\n\n## 문제\n\n결제 실패를 줄입니다.',
      }),
    ).toEqual({
      accepted: true,
      findings: [],
      requestedTitle: '결제 모듈 PRD',
    });
  });

  it('reports deterministic contract findings without repairing the candidate', () => {
    expect(
      validateMarkdownDocumentDraft({
        instruction,
        candidate: '물론입니다.\n```markdown\n# 다른 제목\n```\n원하시면 더 작성해 드릴까요?',
      }),
    ).toEqual({
      accepted: false,
      findings: [
        'fenced_block_present',
        'conversational_preface_present',
        'follow_up_question_present',
        'requested_title_missing',
      ],
      requestedTitle: '결제 모듈 PRD',
    });
  });

  it('rejects frontmatter and an instruction that omits the title declaration', () => {
    expect(
      validateMarkdownDocumentDraft({
        instruction: 'Markdown 문서 초안을 작성해 주세요.',
        candidate: '---\ntitle: 문서\n---\n# 문서',
      }),
    ).toMatchObject({
      accepted: false,
      findings: ['yaml_frontmatter_present', 'requested_title_not_declared'],
    });
  });

  it('accepts extractable mission anchors when the plan contract requests them', () => {
    const planInstruction = [instruction, 'Mission 추출 계약: collab-anchor-v1'].join('\n');
    const candidate = [
      '# 결제 모듈 PRD',
      '',
      '## Missions',
      '',
      '<!-- collab:anchor id="mission-collect-evidence" -->',
      '### Mission: 근거 수집',
      '',
      '- 목적: 근거를 수집합니다.',
      '- 산출물: 근거표.',
      '- 의존성: 조사 범위.',
      '- 완료 기준: 필요한 근거가 연결됨.',
      '- 검증: 원문과 대조함.',
      '- 중단 조건: 공식 출처에 접근할 수 없음.',
    ].join('\n');

    expect(validateMarkdownDocumentDraft({ instruction: planInstruction, candidate })).toEqual({
      accepted: true,
      findings: [],
      requestedTitle: '결제 모듈 PRD',
    });
  });

  it('accepts the plain Mission label emitted by the document renderer contract', () => {
    const planInstruction = `${instruction}\nMission 추출 계약: collab-anchor-v1`;
    expect(
      validateMarkdownDocumentDraft({
        instruction: planInstruction,
        candidate: [
          '# 결제 모듈 PRD',
          '## Missions',
          '<!-- collab:anchor id="mission-confirm-scope" -->',
          'Mission: 범위 확정',
          '목적: 실행 범위를 확정한다.',
          '산출물: 범위표.',
          '의존성: 사용자 답변.',
          '완료 기준: 범위가 확정됨.',
          '검증: 요청과 대조함.',
          '중단 조건: 답변이 충돌함.',
        ].join('\n'),
      }).accepted,
    ).toBe(true);
  });

  it('rejects missing, malformed, and duplicate mission candidates deterministically', () => {
    const planInstruction = `${instruction}\nMission 추출 계약: collab-anchor-v1`;

    expect(
      validateMarkdownDocumentDraft({
        instruction: planInstruction,
        candidate: '# 결제 모듈 PRD\n\n## Missions\n\n아직 후보가 없습니다.',
      }).findings,
    ).toEqual(expect.arrayContaining(['mission_candidate_missing']));

    expect(
      validateMarkdownDocumentDraft({
        instruction: planInstruction,
        candidate: [
          '# 결제 모듈 PRD',
          '<!-- collab:anchor id="mission-collect" -->',
          '### 단계: 근거 수집',
          '<!-- collab:anchor id="mission-collect" -->',
          '### Mission: 중복 후보',
        ].join('\n'),
      }).findings,
    ).toEqual(
      expect.arrayContaining([
        'mission_candidate_anchor_invalid',
        'mission_candidate_anchor_duplicate',
      ]),
    );
  });

  it('rejects a Mission candidate when a required planning detail is missing', () => {
    const planInstruction = `${instruction}\nMission 추출 계약: collab-anchor-v1`;
    const candidate = [
      '# 결제 모듈 PRD',
      '## Missions',
      '<!-- collab:anchor id="mission-confirm-scope" -->',
      'Mission: 범위 확정',
      '목적: 실행 범위를 확정한다.',
      '산출물: 범위표.',
      '의존성: 사용자 답변.',
      '완료 기준: 범위가 확정됨.',
      '검증: 요청과 대조함.',
    ].join('\n');

    expect(
      validateMarkdownDocumentDraft({ instruction: planInstruction, candidate }).findings,
    ).toContain('mission_candidate_detail_missing');
  });

  it('rejects an anchored Mission when the Missions section is missing', () => {
    const planInstruction = `${instruction}\nMission 추출 계약: collab-anchor-v1`;
    const candidate = [
      '# 결제 모듈 PRD',
      '<!-- collab:anchor id="mission-confirm-scope" -->',
      'Mission: 범위 확정',
      '목적: 실행 범위를 확정한다.',
      '산출물: 범위표.',
      '의존성: 사용자 답변.',
      '완료 기준: 범위가 확정됨.',
      '검증: 요청과 대조함.',
      '중단 조건: 답변이 충돌함.',
    ].join('\n');

    expect(
      validateMarkdownDocumentDraft({ instruction: planInstruction, candidate }).findings,
    ).toContain('mission_section_missing');
  });

  it('accepts a Mission with dependent Goals under the Mission-Goal structure contract', () => {
    const structuredInstruction = [
      instruction,
      'Mission 추출 계약: collab-anchor-v1',
      'Mission-Goal 구조 계약: collab-mission-goals-v1',
    ].join('\n');
    const detail = [
      '목적: 범위를 확정한다.',
      '산출물: 범위표.',
      '의존성: 사용자 답변.',
      '완료 기준: 범위가 확정됨.',
      '검증: 요청과 대조함.',
      '중단 조건: 답변이 충돌함.',
    ];
    const candidate = [
      '# 결제 모듈 PRD',
      '## Missions',
      '<!-- collab:anchor id="mission-deliver-payment-requirements" -->',
      '### Mission: 결제 요구사항 확정',
      ...detail,
      '#### Goals',
      '##### Goal: 범위 확정',
      ...detail,
      '##### Goal: 요구사항 검증',
      ...detail,
    ].join('\n');

    expect(
      validateMarkdownDocumentDraft({ instruction: structuredInstruction, candidate }),
    ).toEqual({
      accepted: true,
      findings: [],
      requestedTitle: '결제 모듈 PRD',
    });
  });

  it('rejects separate-looking Missions that omit required Goal structure', () => {
    const structuredInstruction = [
      instruction,
      'Mission 추출 계약: collab-anchor-v1',
      'Mission-Goal 구조 계약: collab-mission-goals-v1',
    ].join('\n');
    const candidate = [
      '# 결제 모듈 PRD',
      '## Missions',
      '<!-- collab:anchor id="mission-confirm-scope" -->',
      '### Mission: 범위 확정',
      '목적: 실행 범위를 확정한다.',
      '산출물: 범위표.',
      '의존성: 사용자 답변.',
      '완료 기준: 범위가 확정됨.',
      '검증: 요청과 대조함.',
      '중단 조건: 답변이 충돌함.',
    ].join('\n');

    expect(
      validateMarkdownDocumentDraft({ instruction: structuredInstruction, candidate }).findings,
    ).toContain('mission_goal_missing');
  });
});
