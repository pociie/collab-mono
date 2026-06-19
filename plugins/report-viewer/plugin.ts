import { createElement } from 'react';
import type { ReactNode } from 'react';
import type {
  ReportPlugin,
  ReportShareView,
  ReportSectionBlockView,
  ReportTableRowBlockView,
  NoteBlockView,
  AiCommentBlockView,
  DiscussionBlockView,
} from './types.js';
import { commentAnchorInjector }  from './transforms/comment-anchor-injector.js';
import { ReportSectionBlock }     from './renderers/ReportSectionBlock.js';
import { ReportTableRow }         from './renderers/ReportTableRow.js';
import { NoteBlock }              from './renderers/NoteBlock.js';
import { AiCommentBlock }         from './renderers/AiCommentBlock.js';
import { DiscussionBlock }        from './renderers/DiscussionBlock.js';
import { ReviewerStatusHeader }   from './renderers/ReviewerStatusHeader.js';
import { ZoomShell }              from './client/ZoomShell.js';
import { CommentSidebar }         from './client/CommentSidebar.js';

function wrapWithReportShell(node: ReactNode, view: ReportShareView): ReactNode {
  return createElement(
    'div',
    { className: 'plugin-report-viewer__shell' },
    createElement(ReviewerStatusHeader, { reviewers: view.reviewers }),
    createElement(
      'div',
      { className: 'plugin-report-viewer__layout' },
      createElement(ZoomShell, null, node),
      createElement(CommentSidebar, { comments: view.comments }),
    ),
  );
}

export const reportViewerPlugin: ReportPlugin = {
  id: 'report-viewer',

  transformOverview: commentAnchorInjector,

  blockRenderers: {
    'report-section': block => createElement(ReportSectionBlock, { block: block as ReportSectionBlockView }),
    'report-row':     block => createElement(ReportTableRow,     { block: block as ReportTableRowBlockView }),
    'note':           block => createElement(NoteBlock,          { block: block as NoteBlockView }),
    'ai-comment':     block => createElement(AiCommentBlock,     { block: block as AiCommentBlockView }),
    'discussion':     block => createElement(DiscussionBlock,    { block: block as DiscussionBlockView }),
  },

  wrapViewer: wrapWithReportShell,
};
