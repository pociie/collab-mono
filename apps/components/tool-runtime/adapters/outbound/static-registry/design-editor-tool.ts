import type { ToolDescriptor } from '../../../domain/tool/index.js';

export const designEditorTool: ToolDescriptor = {
  id: 'design-editor',
  label: '디자인 편집기',
  description: '실제 앱 미리보기에서 요소를 선택하고 AI 디자인 대안과 소스 후보를 검토합니다.',
  version: '1.0.0',
  author: 'Collab Design',
  service: 'tools/design-editor',
  kind: 'design',
  accentToken: 'var(--agent-design)',
  keywords: ['design', 'editor', 'preview', 'AI', '디자인', '편집'],
  launchBaseUrlEnvKey: 'VITE_DESIGN_EDITOR_URL',
  requiredInterfaces: [
    {
      id: 'design-preview-host',
      label: 'Live preview host',
      capability: 'design-preview-host',
      required: true,
    },
    {
      id: 'selectable-elements',
      label: '요소 선택',
      capability: 'selectable-elements',
      required: true,
    },
    {
      id: 'preview-operation-apply',
      label: '미리보기 변경 적용',
      capability: 'preview-operation-apply',
      required: true,
    },
  ],
  optionalInterfaces: [
    {
      id: 'editable-design-model',
      label: '편집 가능한 디자인 모델',
      capability: 'editable-design-model',
      required: false,
    },
    {
      id: 'source-apply-approval',
      label: '소스 적용 승인',
      capability: 'source-apply-approval',
      required: false,
    },
  ],
};
