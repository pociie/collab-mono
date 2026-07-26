import type { ReactNode } from 'react';

// ── 뷰 모델 타입 ──────────────────────────────────────────────────────────────
// report.rsc 서비스가 구축되면 features/report/application/ports/outbound/ 로 이전 예정

export interface DecisionView {
  id:         string;
  label:      string;
  status:     '권장' | '채택' | '검토 필요' | '보완 필요';
  rationale?: string;
}

export interface EvidenceSummaryView {
  id:    string;
  kind:  string;
  label: string;
}

export interface ReportSectionView {
  id:                  string;
  goalId:              string;
  title:               string;
  summary:             string;
  status:              'open' | 'reviewing' | 'resolved';
  anchor?:             string;
  decisions:           DecisionView[];
  evidence:            EvidenceSummaryView[];
  openCommentCount:    number;
  resolvedCommentCount: number;
}

export interface CommentView {
  id:              string;
  sectionId:       string;
  goalId?:         string;
  authorName:      string;
  authorInitials:  string;
  authorColor:     string;
  body:            string;
  quote?:          string;
  status:          'open' | 'resolved';
  createdAt:       string;
}

export interface ReviewerView {
  id:       string;
  name:     string;
  initials: string;
  color:    string;
  status:   'reading' | 'commenting' | 'waiting' | 'done';
}

export interface ReportShareView {
  teamId:   string;
  reportId: string;
  title:    string;
  blocks:   ReportBlockView[];
  sections: ReportSectionView[];
  reviewers: ReviewerView[];
  comments:  CommentView[];
}

// ── 블록 뷰 타입 ──────────────────────────────────────────────────────────────

export interface ReportBlockView {
  id:   string;
  type: string;
}

export interface ReportSectionBlockView extends ReportBlockView {
  type:                 'report-section';
  sectionId:            string;
  title:                string;
  summary:              string;
  status:               'open' | 'reviewing' | 'resolved';
  anchor?:              string;
  openCommentCount:     number;
  resolvedCommentCount: number;
  decisions:            DecisionView[];
}

export interface ReportTableRowBlockView extends ReportBlockView {
  type:       'report-row';
  label:      string;
  status:     '권장' | '채택' | '검토 필요' | '보완 필요';
  rationale?: string;
}

export interface NoteBlockView extends ReportBlockView {
  type:  'note';
  text:  string;
  tone?: 'default' | 'primary' | 'warn';
}

export interface AiCommentBlockView extends ReportBlockView {
  type:           'ai-comment';
  summary:        string;
  analysis:       string;
  recommendation: string;
}

export interface DiscussionBlockView extends ReportBlockView {
  type:      'discussion';
  role:      string;
  content:   string;
  timestamp: string;
}

// ── 플러그인 계약 ─────────────────────────────────────────────────────────────
// report.rsc 서비스 구축 시 features/report/application/ports/outbound/ 로 이전 예정

export type ReportBlockRenderer = (block: ReportBlockView) => ReactNode;

export interface ReportPluginContext {
  teamId:   string;
  reportId: string;
}

export interface ReportPlugin {
  id: string;
  transformOverview?(
    view: ReportShareView,
    ctx:  ReportPluginContext,
  ): Promise<ReportShareView>;
  blockRenderers?: Partial<Record<string, ReportBlockRenderer>>;
  wrapViewer?(node: ReactNode, view: ReportShareView): ReactNode;
}

export interface ReportPluginRegistry {
  get(id: string): ReportPlugin | undefined;
}
