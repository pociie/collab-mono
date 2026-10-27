import type { WorkspaceMissionDetailSnapshotDto } from '@collab/app-board';

const DETAIL_FIELDS = [
  ['purpose', '목적'],
  ['deliverable', '산출물'],
  ['dependencies', '의존성'],
  ['completionCriteria', '완료 기준'],
  ['validation', '검증'],
  ['stopConditions', '중단 조건'],
] as const;

export interface MissionDetailDescriptionSection {
  key: (typeof DETAIL_FIELDS)[number][0] | 'description';
  label: string;
  value: string;
}

const DETAIL_LABEL_TO_KEY = new Map<string, MissionDetailDescriptionSection['key']>(
  DETAIL_FIELDS.map(([key, label]) => [label.replace(/\s+/g, ''), key]),
);

const DETAIL_SECTION_PATTERN =
  /(?:^|\n)[\t ]*(?:[-*•][\t ]*)?(목적|산출물|의존성|완료[\t ]*기준|검증|중단[\t ]*조건)[\t ]*[:：][\t ]*/g;

export function missionDetailToDescription(
  detail: WorkspaceMissionDetailSnapshotDto | undefined,
): string {
  if (!detail) return '';
  return DETAIL_FIELDS.flatMap(([key, label]) => {
    const value = detail[key]?.trim();
    return value ? [`${label}: ${value}`] : [];
  }).join('\n\n');
}

/**
 * Mission 편집기의 자유 서술 필드에 저장된 표준 Goal 상세를 보고서용 항목으로 복원한다.
 * 표준 라벨이 없는 수기 설명은 축약하지 않고 하나의 상세 설명 항목으로 보존한다.
 */
export function missionDescriptionToDetailSections(
  description: string,
): MissionDetailDescriptionSection[] {
  const normalized = description.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const matches = [...normalized.matchAll(DETAIL_SECTION_PATTERN)];
  if (matches.length === 0) {
    return [{ key: 'description', label: '상세 설명', value: normalized }];
  }

  const sections: MissionDetailDescriptionSection[] = [];
  const prefix = normalized.slice(0, matches[0]?.index ?? 0).trim();
  if (prefix) {
    sections.push({ key: 'description', label: '상세 설명', value: prefix });
  }

  matches.forEach((match, index) => {
    const rawLabel = match[1] ?? '';
    const key = DETAIL_LABEL_TO_KEY.get(rawLabel.replace(/\s+/g, ''));
    const valueStart = (match.index ?? 0) + match[0].length;
    const valueEnd = matches[index + 1]?.index ?? normalized.length;
    const value = normalized.slice(valueStart, valueEnd).trim();
    if (!key || !value) return;
    sections.push({
      key,
      label: DETAIL_FIELDS.find(([fieldKey]) => fieldKey === key)?.[1] ?? rawLabel,
      value,
    });
  });

  return sections.length > 0
    ? sections
    : [{ key: 'description', label: '상세 설명', value: normalized }];
}
