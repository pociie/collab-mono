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
