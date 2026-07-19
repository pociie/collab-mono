import type { ReportShareView, ReportPluginContext } from '../types.js';

export async function commentAnchorInjector(
  view: ReportShareView,
  _ctx: ReportPluginContext,
): Promise<ReportShareView> {
  const commentsBySection = groupCommentsBySection(view);

  const sections = view.sections.map((section, idx) => {
    const sectionComments = commentsBySection.get(section.id) ?? [];
    return {
      ...section,
      anchor:               section.anchor ?? `section-${section.goalId || idx}`,
      openCommentCount:     sectionComments.filter(c => c.status === 'open').length,
      resolvedCommentCount: sectionComments.filter(c => c.status === 'resolved').length,
    };
  });

  // 리뷰어 상태 보강: 코멘트 수에 따라 status를 업데이트
  const reviewerActivityByAuthor = buildReviewerActivityMap(view);
  const reviewers = view.reviewers.map(reviewer => ({
    ...reviewer,
    status: reviewerActivityByAuthor.get(reviewer.id) ?? reviewer.status,
  }));

  return { ...view, sections, reviewers };
}

function groupCommentsBySection(view: ReportShareView) {
  const map = new Map<string, typeof view.comments>();
  for (const comment of view.comments) {
    if (!map.has(comment.sectionId)) map.set(comment.sectionId, []);
    map.get(comment.sectionId)!.push(comment);
  }
  return map;
}

function buildReviewerActivityMap(
  view: ReportShareView,
): Map<string, 'reading' | 'commenting' | 'waiting' | 'done'> {
  const map = new Map<string, 'reading' | 'commenting' | 'waiting' | 'done'>();
  const commentingNames = new Set<string>();

  for (const comment of view.comments) {
    if (comment.status === 'open') commentingNames.add(comment.authorName);
  }

  for (const reviewer of view.reviewers) {
    if (commentingNames.has(reviewer.name)) map.set(reviewer.id, 'commenting');
  }

  return map;
}
