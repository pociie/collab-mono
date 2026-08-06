import type { DesignImageConcept } from '../../ideation/designIdeationModel';

export const DESIGN_CONCEPT_GALLERY_FIXTURES = [
  {
    kind: 'image-concept',
    id: 'fixture-hierarchy-reference',
    directionId: 'fixture-direction-core',
    title: '계층 중심 테이블 참고',
    rationale:
      '그룹 헤더와 행 리듬을 강조하는 갤러리 표현을 검증하기 위한 테스트 참고 이미지입니다.',
    altDescription: '강한 그룹 헤더, 여유 있는 행 간격, 강조된 선택 행이 있는 데이터 테이블 목업',
    artifactRef: 'fixture://design-editor/hierarchy-reference',
    mimeType: 'image/png',
    width: 1280,
    height: 800,
    aspectRatio: '16:10',
    contentHash: 'fixture-hierarchy-reference-v1',
    origin: {
      kind: 'test-fixture',
      fixtureId: 'gallery-hierarchy-reference-v1',
    },
    executable: false,
    sourceApplyAllowed: false,
  },
  {
    kind: 'image-concept',
    id: 'fixture-correlation-reference',
    directionId: 'fixture-direction-divergent',
    title: '상관관계 내러티브 참고',
    rationale: '차트, 설명, 인사이트 카드의 균형을 검증하기 위한 테스트 참고 이미지입니다.',
    altDescription: '산점도 옆에 짧은 해설과 세 개의 인사이트 카드가 배치된 분석 화면 목업',
    artifactRef: 'fixture://design-editor/correlation-reference',
    mimeType: 'image/webp',
    width: 1440,
    height: 900,
    aspectRatio: '16:10',
    contentHash: 'fixture-correlation-reference-v1',
    origin: {
      kind: 'test-fixture',
      fixtureId: 'gallery-correlation-reference-v1',
    },
    executable: false,
    sourceApplyAllowed: false,
  },
] as const satisfies readonly DesignImageConcept[];
