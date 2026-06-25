import type { ComponentType } from 'react';
import {
  DocumentViewerIcon,
  DocumentEditorIcon,
  ReportViewerIcon,
  DesignEditorIcon,
} from './icons';

export interface PluginDescriptor {
  id: string;
  label: string;
  desc: string;
  status: 'available' | 'coming-soon';
  category: 'viewer' | 'editor';
  author: string;
  version: string;
  service: string;
  slots: string[];
  keywords: string[];
  Logo: ComponentType;
  accent: string;
}

export const PLUGIN_CATALOG: PluginDescriptor[] = [
  {
    id: 'document-viewer',
    label: 'Document Viewer',
    desc: '대시보드 문서를 블록 기반으로 렌더링하고 Mission 후보와 원문 근거를 연결합니다.',
    status: 'available',
    category: 'viewer',
    author: 'Collab Workspace',
    version: '1.0.0',
    service: 'workspace.rsc',
    slots: ['doc-viewer'],
    keywords: ['document', 'viewer', 'mission', 'workspace', '문서', '미션'],
    Logo: DocumentViewerIcon,
    accent: '#D97748',
  },
  {
    id: 'document-editor',
    label: 'Document Editor',
    desc: 'AI 초안 생성과 Markdown 편집으로 문서를 작성하고 저장소 메타데이터를 자동 생성합니다.',
    status: 'available',
    category: 'editor',
    author: 'Collab Workspace',
    version: '1.0.0',
    service: 'workspace',
    slots: ['docs-board', 'doc-viewer'],
    keywords: ['document', 'editor', 'markdown', 'ai', '문서', '작성'],
    Logo: DocumentEditorIcon,
    accent: '#8B6F47',
  },
  {
    id: 'report-viewer',
    label: 'Report Viewer',
    desc: '공유 리포트에 줌, 코멘트 앵커, 리뷰어 상태와 추적 근거를 더합니다.',
    status: 'available',
    category: 'viewer',
    author: 'Collab Report',
    version: '1.0.0',
    service: 'report.rsc',
    slots: ['report-content'],
    keywords: ['report', 'viewer', 'comment', 'review', '리포트', '리뷰'],
    Logo: ReportViewerIcon,
    accent: '#4A90D9',
  },
  {
    id: 'design-editor',
    label: 'Design Editor',
    desc: '리포트의 디자인 시안을 편집 가능한 캔버스와 디자인 상태로 확장합니다.',
    status: 'coming-soon',
    category: 'editor',
    author: 'Collab Design',
    version: '1.0.0',
    service: 'report.rsc',
    slots: ['design-mockup'],
    keywords: ['design', 'editor', 'canvas', 'grapesjs', '디자인', '편집'],
    Logo: DesignEditorIcon,
    accent: '#5BA85A',
  },
];
