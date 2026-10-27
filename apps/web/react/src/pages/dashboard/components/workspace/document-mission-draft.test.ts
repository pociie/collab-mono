import { describe, expect, it } from 'vitest';
import { projectDocumentMissionPresentation } from './document-mission-draft.js';

describe('projectDocumentMissionPresentation', () => {
  it('projects anchored plain-text missions into cards while preserving surrounding Markdown', () => {
    const result = projectDocumentMissionPresentation(`# 날씨 조사 계획

## Missions
<!-- collab:anchor id="mission-confirm-scope" -->
Mission: 조사 범위 확정
목적: 지역과 기간을 확정한다.
산출물: 조사 범위표.
의존성: 사용자 답변.
완료 기준: 지역과 기간이 명시되어 있다.
검증: 원 요청과 대조한다.
중단 조건: 답변이 충돌하면 보류한다.
#### Goals
##### Goal: 기간 확정
목적: 분석 기간을 확정한다.
산출물: 시작일과 종료일.
의존성: 사용자 답변.
완료 기준: 기간이 명시되어 있다.
검증: 요청과 대조한다.
중단 조건: 답변이 없으면 보류한다.
<!-- collab:anchor id="mission-collect-weather-evidence" -->
### Mission: 공식 기상 자료 수집

- **목적**: 공식 근거를 확보한다.
- **검증**: 관측과 예보를 구분한다.

## 위험

출처 접근 실패를 기록한다.`);

    expect(result.leadingMarkdown).toContain('## Missions');
    expect(result.trailingMarkdown).toContain('## 위험');
    expect(result.missions).toHaveLength(2);
    expect(result.missions[0]).toMatchObject({
      anchorId: 'mission-confirm-scope',
      title: '조사 범위 확정',
      fields: expect.arrayContaining([
        { label: '목적', value: '지역과 기간을 확정한다.' },
        { label: '중단 조건', value: '답변이 충돌하면 보류한다.' },
      ]),
      goals: [
        expect.objectContaining({
          title: '기간 확정',
          fields: expect.arrayContaining([
            { label: '목적', value: '분석 기간을 확정한다.' },
            { label: '중단 조건', value: '답변이 없으면 보류한다.' },
          ]),
        }),
      ],
    });
    expect(result.missions[1]).toMatchObject({
      anchorId: 'mission-collect-weather-evidence',
      title: '공식 기상 자료 수집',
    });
  });
});
