import type { ReportBlockView, ReportShareView } from '../report-viewer/types.js';
export type { ReportPlugin, ReportPluginContext } from '../report-viewer/types.js';

// design 블록: 각 디자인 시안(A안·B안·C안) 하나를 표현
export interface DesignBlockView extends ReportBlockView {
  type:             'design';
  designId:         string;
  label:            string;
  html:             string;
  projectData?:     Record<string, unknown>; // GrapesJS 프로젝트 JSON (transform 단계에서 생성)
  state:            '권장' | '채택' | '검토 필요';
  linkedSectionId?: string;
  anchor?:          string;
}

// ReportShareView에 design 옵션 목록을 추가한 확장 뷰
export interface ReportShareViewWithDesign extends ReportShareView {
  designOptions?: DesignOptionView[];
}

export interface DesignOptionView {
  id:               string;
  key:              string;
  label:            string;
  html:             string;
  projectData?:     Record<string, unknown>;
  state:            '권장' | '채택' | '검토 필요';
  linkedSectionId?: string;
  anchor?:          string;
}
