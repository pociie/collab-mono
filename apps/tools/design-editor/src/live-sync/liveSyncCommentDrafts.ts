export interface LiveSyncCommentAnchor {
  id?: string;
  ts?: string;
  route?: string;
  view?: string;
  selector?: string;
  module?: string;
  text?: string;
  rect?: unknown;
  comment?: string;
  status?: string;
}

export interface LiveSyncCommentDraft {
  id: string;
  title: string;
  summary: string;
  targetHint: string;
  requestText: string;
  status: 'open' | 'resolved' | 'unknown';
  matchHints: string[];
}

export interface LiveSyncSelectionHint {
  nodeId?: string;
  label?: string;
  targetId?: string;
  targetLabel?: string;
  selector?: string;
}

export interface LiveSyncDraftSelectionMatch {
  level: 'matched' | 'possible' | 'unmatched';
  label: string;
  score: number;
}

export interface LiveSyncBatchDraft {
  id: string;
  count: number;
  targetHint: string;
  requestText: string;
}

export function buildLiveSyncCommentDrafts(
  comments: LiveSyncCommentAnchor[],
  limit = 6,
): LiveSyncCommentDraft[] {
  return comments
    .filter(comment => (comment.status ?? 'open') === 'open')
    .slice(0, limit)
    .map((comment, index) => buildLiveSyncCommentDraft(comment, index));
}

export function buildLiveSyncCommentDraft(
  comment: LiveSyncCommentAnchor,
  index = 0,
): LiveSyncCommentDraft {
  const publicComment = sanitizeFreeText(comment.comment, 520) || '디자인 코멘트가 비어 있습니다.';
  const textSample = sanitizeFreeText(comment.text, 120);
  const route = sanitizeFreeText(comment.route, 120);
  const view = sanitizeFreeText(comment.view, 60);
  const selectorHint = sanitizeSelectorHint(comment.selector);
  const selectorAnchor = selectorAnchorFromHint(selectorHint);
  const moduleHint = sanitizeModuleHint(comment.module) || selectorAnchor.componentId;
  const publicModuleHint = publicModuleLabel(moduleHint);
  const targetHint =
    [view, publicModuleHint, textSample ? `"${textSample}"` : ''].filter(Boolean).join(' · ') ||
    route ||
    '캔버스 선택 영역';
  const title = publicModuleHint || view || `캔버스 코멘트 ${index + 1}`;
  const summary = publicComment.length > 120 ? `${publicComment.slice(0, 117)}...` : publicComment;
  const matchHints = [
    moduleHint,
    selectorAnchor.componentId,
    selectorAnchor.slotId,
    selectorHint,
    publicModuleHint,
    view,
    textSample,
    route,
  ]
    .filter(Boolean)
    .flatMap(value =>
      value === selectorHint ? tokenizeSelectorForMatch(value) : tokenizeForMatch(value),
    );

  return {
    id: sanitizeIdentifier(comment.id) || `live-sync-comment-${index + 1}`,
    title,
    summary,
    targetHint,
    status: normalizeStatus(comment.status),
    matchHints: Array.from(new Set(matchHints)),
    requestText: [
      `${targetHint}에 대한 디자인 대안을 만들어줘.`,
      '',
      '외부 캔버스 코멘트는 참고 자료로만 사용하고, 런타임 데이터와 현재 컴포넌트 의미는 유지해줘.',
      `코멘트 요약: ${publicComment}`,
      route ? `화면 경로: ${route}` : '',
      textSample ? `선택 영역 텍스트: ${textSample}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

export function matchLiveSyncDraftToSelection(
  draft: LiveSyncCommentDraft,
  selection: LiveSyncSelectionHint | null | undefined,
): LiveSyncDraftSelectionMatch {
  if (!selection?.nodeId && !selection?.label && !selection?.targetLabel) {
    return { level: 'unmatched', label: '대상 선택 필요', score: 0 };
  }

  const selectionTokens = [
    selection.nodeId,
    selection.label,
    selection.targetId,
    selection.targetLabel,
    selection.selector,
    selection.nodeId ? publicNodeLabel(selection.nodeId) : '',
  ]
    .filter(Boolean)
    .flatMap(value =>
      value === selection.selector ? tokenizeSelectorForMatch(value) : tokenizeForMatch(value),
    );
  const tokenSet = new Set(selectionTokens);
  const score = draft.matchHints.reduce((total, hint) => total + (tokenSet.has(hint) ? 1 : 0), 0);

  if (score >= 2) return { level: 'matched', label: '현재 선택과 관련', score };
  if (score === 1) return { level: 'possible', label: '관련 가능성 있음', score };
  return { level: 'unmatched', label: '선택과 불일치', score };
}

export function buildLiveSyncBatchDraftForSelection(
  drafts: LiveSyncCommentDraft[],
  selection: LiveSyncSelectionHint | null | undefined,
  maxDrafts = 4,
): LiveSyncBatchDraft | null {
  const matchedDrafts = drafts
    .map(draft => ({ draft, match: matchLiveSyncDraftToSelection(draft, selection) }))
    .filter(item => item.match.score > 0)
    .sort((left, right) => right.match.score - left.match.score)
    .slice(0, maxDrafts);

  if (matchedDrafts.length < 2) return null;

  const targetHint =
    selection?.targetLabel ||
    selection?.label ||
    (selection?.nodeId ? publicNodeLabel(selection.nodeId) : '') ||
    '현재 선택 컴포넌트';
  const commentLines = matchedDrafts.map(
    ({ draft }, index) => `${index + 1}. ${draft.targetHint}: ${draft.summary}`,
  );

  return {
    id: `live-sync-batch-${matchedDrafts.map(({ draft }) => draft.id).join('-')}`,
    count: matchedDrafts.length,
    targetHint,
    requestText: [
      `${targetHint}에 연결된 캔버스 코멘트 ${matchedDrafts.length}건을 함께 반영한 디자인 대안을 만들어줘.`,
      '',
      '외부 캔버스 코멘트는 참고 자료로만 사용하고, 런타임 데이터와 현재 컴포넌트 의미는 유지해줘.',
      '서로 충돌하는 요청은 시각적 일관성, 접근성, 정보 밀도 순서로 조정해줘.',
      '',
      '코멘트 묶음:',
      ...commentLines,
    ].join('\n'),
  };
}

function sanitizeFreeText(value: unknown, maxLength: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function sanitizeModuleHint(value: unknown): string {
  return sanitizeFreeText(value, 80)
    .replace(/[^A-Za-z0-9_.:-]/g, '')
    .slice(0, 80);
}

function sanitizeSelectorHint(value: unknown): string {
  return sanitizeFreeText(value, 240).replace(/[{};]/g, '').slice(0, 240);
}

function sanitizeIdentifier(value: unknown): string {
  return sanitizeFreeText(value, 80)
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 80);
}

function normalizeStatus(value: unknown): LiveSyncCommentDraft['status'] {
  if (value === 'open') return 'open';
  if (value === 'resolved') return 'resolved';
  return 'unknown';
}

function publicModuleLabel(moduleHint: string): string {
  const lower = moduleHint.toLowerCase();
  if (lower.includes('module-priority')) return '모듈 우선순위 표';
  if (lower.includes('runtime-risk')) return '런타임 위험 요약';
  if (lower.includes('selected-module')) return '선택한 모듈 상세';
  if (lower.includes('evidence')) return '근거 타임라인';
  if (lower.includes('correlation')) return '런타임/정적 상관관계';
  if (lower.includes('status')) return '시스템 상태 표시줄';
  return moduleHint;
}

function publicNodeLabel(nodeId: string): string {
  return publicModuleLabel(nodeId);
}

function selectorAnchorFromHint(selector: string): { componentId: string; slotId: string } {
  return {
    componentId: dataAttributeValue(selector, 'data-component'),
    slotId: dataAttributeValue(selector, 'data-slot'),
  };
}

function dataAttributeValue(selector: string, attributeName: string): string {
  const pattern = new RegExp(`${attributeName}\\s*=\\s*["']([^"']+)["']`, 'i');
  return sanitizeModuleHint(selector.match(pattern)?.[1]);
}

function tokenizeSelectorForMatch(value: unknown): string[] {
  const selector = String(value ?? '');
  const anchor = selectorAnchorFromHint(selector);
  return [anchor.componentId, anchor.slotId, ...tokenizeForMatch(selector)].filter(Boolean);
}

function tokenizeForMatch(value: unknown): string[] {
  const text = String(value ?? '').toLowerCase();
  const tokens = text
    .replace(/[^a-z0-9가-힣]+/g, ' ')
    .split(/\s+/)
    .filter(token => token.length >= 2);
  const joined = tokens.join('-');
  return Array.from(new Set([...tokens, joined].filter(Boolean)));
}
