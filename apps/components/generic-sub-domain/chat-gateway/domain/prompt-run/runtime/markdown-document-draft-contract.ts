export const MARKDOWN_DOCUMENT_DRAFT_CONTRACT_REF = 'contract:markdown-document-draft';

export type MarkdownDocumentDraftFinding =
  | 'empty_body'
  | 'fenced_block_present'
  | 'yaml_frontmatter_present'
  | 'conversational_preface_present'
  | 'follow_up_question_present'
  | 'requested_title_missing'
  | 'requested_title_not_declared'
  | 'mission_section_missing'
  | 'mission_candidate_missing'
  | 'mission_candidate_anchor_invalid'
  | 'mission_candidate_anchor_duplicate'
  | 'mission_candidate_detail_missing'
  | 'mission_goal_missing'
  | 'mission_goal_detail_missing';

export interface MarkdownDocumentDraftValidation {
  readonly accepted: boolean;
  readonly findings: readonly MarkdownDocumentDraftFinding[];
  readonly requestedTitle?: string;
}

const CONVERSATIONAL_PREFACE =
  /^(?:안녕하세요|네(?:[,.!]|\s)|물론(?:입니다|이죠|,|\s)|요청하신|다음은|아래는|좋습니다(?:[,.!]|\s)|sure(?:[,.!]|\s)|here(?:'s| is)\s)/iu;
const FOLLOW_UP_QUESTION =
  /(?:원하시면|필요하시면|추가로[^\n]*(?:알려|말씀)|도와드릴까요|더[^\n]*드릴까요|would you like|let me know)/iu;
const MISSION_EXTRACTION_CONTRACT_MARKER = 'Mission 추출 계약: collab-anchor-v1';
const MISSION_GOAL_STRUCTURE_CONTRACT_MARKER = 'Mission-Goal 구조 계약: collab-mission-goals-v1';
const COLLAB_ANCHOR = /<!--\s*collab:anchor\s+id=["']([^"']+)["']\s*-->/gu;
const MISSION_ANCHOR_ID = /^mission-[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const GOAL_DECLARATION = /^\s*(?:#{4,6}\s+)?Goal\s*:\s*\S.*$/gimu;
const REQUIRED_MISSION_DETAIL_LABELS = [
  '목적',
  '산출물',
  '의존성',
  '완료 기준',
  '검증',
  '중단 조건',
] as const;

export function requestedMarkdownDocumentTitle(instruction: string): string | undefined {
  const match = instruction.match(/^문서 제목:\s*(.+?)\s*$/mu);
  const title = match?.[1]?.trim();
  return title ? title : undefined;
}

export function validateMarkdownDocumentDraft(input: {
  readonly candidate: string;
  readonly instruction: string;
}): MarkdownDocumentDraftValidation {
  const candidate = input.candidate.trim();
  const findings: MarkdownDocumentDraftFinding[] = [];
  const requestedTitle = requestedMarkdownDocumentTitle(input.instruction);

  if (!candidate) findings.push('empty_body');
  if (/(?:^|\n)\s*(?:```|~~~)/u.test(candidate)) findings.push('fenced_block_present');
  if (/^---(?:\r?\n|$)/u.test(candidate)) findings.push('yaml_frontmatter_present');
  if (CONVERSATIONAL_PREFACE.test(candidate)) findings.push('conversational_preface_present');
  if (FOLLOW_UP_QUESTION.test(candidate)) findings.push('follow_up_question_present');
  if (!requestedTitle) findings.push('requested_title_not_declared');
  else if (!normalize(candidate).includes(normalize(requestedTitle))) {
    findings.push('requested_title_missing');
  }
  if (input.instruction.includes(MISSION_EXTRACTION_CONTRACT_MARKER)) {
    findings.push(
      ...validateMissionCandidates(
        candidate,
        input.instruction.includes(MISSION_GOAL_STRUCTURE_CONTRACT_MARKER),
      ),
    );
  }

  return Object.freeze({
    accepted: findings.length === 0,
    findings: Object.freeze(findings),
    ...(requestedTitle === undefined ? {} : { requestedTitle }),
  });
}

function validateMissionCandidates(
  candidate: string,
  requireGoals: boolean,
): MarkdownDocumentDraftFinding[] {
  const findings: MarkdownDocumentDraftFinding[] = [];
  if (!/^##\s+Missions\s*$/imu.test(candidate)) findings.push('mission_section_missing');
  const declarations = [...candidate.matchAll(COLLAB_ANCHOR)];
  const missionDeclarations = declarations.filter(match => MISSION_ANCHOR_ID.test(match[1] ?? ''));
  if (missionDeclarations.length === 0) findings.push('mission_candidate_missing');
  if (
    declarations.some(match => !MISSION_ANCHOR_ID.test(match[1] ?? '')) ||
    missionDeclarations.some(match => {
      const remainder = candidate.slice((match.index ?? 0) + match[0].length);
      const declaration = requireGoals
        ? /^\s*\n\s*###\s+Mission:\s+\S/iu
        : /^\s*\n\s*(?:###\s+)?Mission:\s+\S/iu;
      return !declaration.test(remainder);
    })
  ) {
    findings.push('mission_candidate_anchor_invalid');
  }
  const ids = missionDeclarations.map(match => match[1] ?? '');
  if (new Set(ids).size !== ids.length) findings.push('mission_candidate_anchor_duplicate');
  for (const [index, match] of missionDeclarations.entries()) {
    const segmentStart = (match.index ?? 0) + match[0].length;
    const segmentEnd = missionDeclarations[index + 1]?.index ?? candidate.length;
    const segment = candidate.slice(segmentStart, segmentEnd);
    const goals = [...segment.matchAll(GOAL_DECLARATION)];
    const missionDetailSegment = requireGoals
      ? segment.slice(0, goals[0]?.index ?? segment.length)
      : segment;
    if (hasMissingMissionDetail(missionDetailSegment)) {
      findings.push('mission_candidate_detail_missing');
    }
    if (!requireGoals) continue;
    if (goals.length === 0) {
      findings.push('mission_goal_missing');
      continue;
    }
    if (
      goals.some((goal, goalIndex) => {
        const goalStart = (goal.index ?? 0) + goal[0].length;
        const goalEnd = goals[goalIndex + 1]?.index ?? segment.length;
        return hasMissingMissionDetail(segment.slice(goalStart, goalEnd));
      })
    ) {
      findings.push('mission_goal_detail_missing');
    }
  }
  return [...new Set(findings)];
}

function hasMissingMissionDetail(segment: string): boolean {
  return REQUIRED_MISSION_DETAIL_LABELS.some(label => !hasMissionDetail(segment, label));
}

function hasMissionDetail(segment: string, label: string): boolean {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(
    `^\\s*(?:[-*]\\s+)?(?:\\*\\*)?${escapedLabel}(?:\\*\\*)?\\s*:\\s*(?:\\*\\*)?\\s*\\S`,
    'mu',
  ).test(segment);
}

function normalize(value: string): string {
  return value.normalize('NFKC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('ko-KR');
}
