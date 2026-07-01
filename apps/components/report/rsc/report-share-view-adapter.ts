import type { ReportRecord } from '@collab/service-reporting';
import type {
  ReportShareView,
  ReportSectionView,
  ReportBlockView,
  CommentView,
  ReviewerView,
  DecisionView,
} from '@collab/plugin-report-viewer';

const REVIEWER_COLORS = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#3b82f6', '#ec4899', '#14b8a6',
];

function initials(id: string): string {
  return id.replace(/[^a-zA-Z가-힣]/g, '').slice(0, 2).toUpperCase() || id.slice(0, 2).toUpperCase();
}

function toDecisionStatus(status: 'accepted' | 'rejected'): DecisionView['status'] {
  return status === 'accepted' ? '채택' : '검토 필요';
}

function toSectionStatus(
  sectionId: string,
  sessions: ReportRecord['report']['reviewSessions'],
): 'open' | 'reviewing' | 'resolved' {
  const allFeedback = sessions.flatMap(s => s.feedback.filter(f => f.sectionId === sectionId));
  if (allFeedback.length === 0) return 'open';
  const hasOpen = allFeedback.some(f => f.status === 'open');
  return hasOpen ? 'reviewing' : 'resolved';
}

export function toReportShareView(
  record: ReportRecord,
  teamId: string,
): ReportShareView {
  const { report } = record;

  // ── 리뷰어 목록 (feedbackId authorId 수집으로 추론) ──────────────────────
  const authorIds = [
    ...new Set(
      report.reviewSessions.flatMap(s => s.feedback.map(f => f.authorId)),
    ),
  ];

  const reviewerMap = new Map<string, ReviewerView>();
  authorIds.forEach((authorId, idx) => {
    const hasOpen = report.reviewSessions.some(s =>
      s.feedback.some(f => f.authorId === authorId && f.status === 'open'),
    );
    reviewerMap.set(authorId, {
      id:       authorId,
      name:     authorId,
      initials: initials(authorId),
      color:    REVIEWER_COLORS[idx % REVIEWER_COLORS.length] ?? '#6366f1',
      status:   hasOpen ? 'commenting' : 'done',
    });
  });

  const reviewers: ReviewerView[] = [...reviewerMap.values()];

  // ── 댓글 목록 ────────────────────────────────────────────────────────────
  const comments: CommentView[] = report.reviewSessions.flatMap(session =>
    session.feedback.map(f => ({
      id:             f.id,
      sectionId:      f.sectionId,
      goalId:         f.goalId,
      authorName:     f.authorId,
      authorInitials: initials(f.authorId),
      authorColor:    reviewerMap.get(f.authorId)?.color ?? '#6366f1',
      body:           f.body,
      quote:          f.quote,
      status:         f.status,
      createdAt:      f.createdAt,
    })),
  );

  // ── 섹션 목록 ────────────────────────────────────────────────────────────
  const sections: ReportSectionView[] = [...report.sections]
    .sort((a, b) => a.order - b.order)
    .map(section => {
      const sectionFeedback = comments.filter(c => c.sectionId === section.id);
      const openCommentCount     = sectionFeedback.filter(c => c.status === 'open').length;
      const resolvedCommentCount = sectionFeedback.filter(c => c.status === 'resolved').length;

      const decisions: DecisionView[] = report.reviewSessions
        .flatMap(s => s.decisions.filter(d => d.sectionId === section.id))
        .map(d => ({
          id:         d.id,
          label:      d.rationale ?? '의사결정',
          status:     toDecisionStatus(d.status),
          rationale:  d.rationale,
        }));

      return {
        id:                   section.id,
        goalId:               section.goalId,
        title:                section.title,
        summary:              section.summary,
        status:               toSectionStatus(section.id, report.reviewSessions),
        decisions,
        evidence:             report.evidence
          .filter(e => section.evidenceIds.includes(e.id))
          .map(e => ({ id: e.id, kind: e.kind, label: e.label })),
        openCommentCount,
        resolvedCommentCount,
      };
    });

  // ── 블록 목록 (섹션마다 section-block + note + ai-comment 합성) ──────────
  const blocks: ReportBlockView[] = sections.flatMap(section => {
    const result: ReportBlockView[] = [
      {
        id:                   `${section.id}:header`,
        type:                 'report-section',
        sectionId:            section.id,
        title:                section.title,
        summary:              section.summary,
        status:               section.status,
        openCommentCount:     section.openCommentCount,
        resolvedCommentCount: section.resolvedCommentCount,
        decisions:            section.decisions,
      } as ReportBlockView,
    ];
    if (section.decisions.length > 0) {
      for (const d of section.decisions) {
        result.push({
          id:         `${section.id}:${d.id}:row`,
          type:       'report-row',
          label:      d.label,
          status:     d.status,
          rationale:  d.rationale,
        } as ReportBlockView);
      }
    }
    return result;
  });

  return {
    teamId,
    reportId: report.id,
    title:    report.title,
    blocks,
    sections,
    reviewers,
    comments,
  };
}
