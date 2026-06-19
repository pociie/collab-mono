export type WorkArea = {
  readonly id: string;
  readonly label: string;
  readonly desc: string;
  readonly isDefault: boolean;
  readonly isCustom?: boolean;
};

export const BUILT_IN_WORK_AREAS: WorkArea[] = [
  { id: 'plan',   label: '기획 · Plan',    desc: '제품 방향성 및 요구사항 정의',  isDefault: true  },
  { id: 'design', label: '설계 · Design',  desc: '시스템 아키텍처 및 UX 설계',   isDefault: true  },
  { id: 'front',  label: 'Frontend',       desc: 'UI 컴포넌트 및 인터페이스',     isDefault: true  },
  { id: 'back',   label: 'Backend',        desc: 'API 서버 및 비즈니스 로직',    isDefault: true  },
  { id: 'data',   label: 'Data · AI',      desc: '데이터 파이프라인 및 ML',       isDefault: false },
  { id: 'devops', label: 'DevOps · Infra', desc: 'CI/CD 및 인프라 관리',         isDefault: false },
  { id: 'review', label: '코드 리뷰',      desc: '품질 검사 및 피드백',           isDefault: false },
  { id: 'doc',    label: '문서화',         desc: '기술 문서 및 스펙 작성',        isDefault: false },
];
