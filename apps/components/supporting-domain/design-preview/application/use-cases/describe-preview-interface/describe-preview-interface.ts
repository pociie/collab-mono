import type { PreviewInterfaceDescriptor } from '../../../domain/preview-capability/index.js';

export function describePreviewInterfaces(): PreviewInterfaceDescriptor[] {
  return [
    {
      id: 'design-preview-host',
      label: 'Live preview host',
      description: '도구가 미리보기 iframe과 안전하게 메시지를 주고받을 수 있는 인터페이스입니다.',
    },
    {
      id: 'selectable-elements',
      label: '요소 선택',
      description: '렌더링된 앱 안의 컴포넌트와 구성 요소를 hover/click으로 식별합니다.',
    },
    {
      id: 'preview-operation-apply',
      label: '미리보기 변경 적용',
      description: '소스 변경 없이 reversible preview operation을 적용합니다.',
    },
    {
      id: 'drop-zone-hit-test',
      label: '배치 대상 hit-test',
      description: '호스트가 등록한 drop zone만 preview viewport 좌표로 판정합니다.',
    },
    {
      id: 'component-recipe-report',
      label: '컴포넌트 recipe 검토',
      description: '등록된 recipe의 배치 가능성을 변경 없이 proposal-only로 보고합니다.',
    },
    {
      id: 'component-recipe-state-preview',
      label: '컴포넌트 recipe 상태 미리보기',
      description: '앱이 제공한 renderer state를 atomic apply/reset 영수증으로 전환합니다.',
    },
    {
      id: 'editable-design-model',
      label: '편집 가능한 디자인 모델',
      description: '선택된 요소에 대해 안전하게 노출할 디자인 속성과 source scope를 설명합니다.',
    },
    {
      id: 'source-apply-approval',
      label: '소스 적용 승인',
      description: 'preview 변경을 실제 소스 후보로 승격하기 전 승인 상태를 확인합니다.',
    },
  ];
}
