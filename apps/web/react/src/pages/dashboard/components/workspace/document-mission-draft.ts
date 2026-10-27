const MISSION_ANCHOR =
  /<!--\s*collab:anchor\s+id=["'](mission-[a-z0-9]+(?:-[a-z0-9]+)*)["']\s*-->/gu;
const FIELD_LABELS = ['목적', '산출물', '의존성', '완료 기준', '검증', '중단 조건'] as const;
const GOAL_HEADING = /^(?:#{1,6}\s+)?Goal\s*:\s*(.+?)\s*$/gimu;

type DocumentMissionField = {
  readonly label: (typeof FIELD_LABELS)[number];
  readonly value: string;
};

export interface DocumentGoalDraft {
  readonly title: string;
  readonly fields: readonly DocumentMissionField[];
}

export interface DocumentMissionDraft {
  readonly anchorId: string;
  readonly title: string;
  readonly fields: readonly DocumentMissionField[];
  readonly goals: readonly DocumentGoalDraft[];
}

export interface DocumentMissionPresentation {
  readonly leadingMarkdown: string;
  readonly missions: readonly DocumentMissionDraft[];
  readonly trailingMarkdown: string;
}

export function projectDocumentMissionPresentation(markdown: string): DocumentMissionPresentation {
  const anchors = [...markdown.matchAll(MISSION_ANCHOR)];
  if (anchors.length === 0) {
    return { leadingMarkdown: markdown, missions: [], trailingMarkdown: '' };
  }

  let finalSectionEnd = markdown.length;
  const missions = anchors.map((anchor, index) => {
    const contentStart = (anchor.index ?? 0) + anchor[0].length;
    const nextAnchorStart = anchors[index + 1]?.index;
    const provisionalEnd = nextAnchorStart ?? markdown.length;
    const content = markdown.slice(contentStart, provisionalEnd);
    const followingSection =
      index === anchors.length - 1 ? /^#{1,2}\s+.+$/gmu.exec(content) : undefined;
    const contentEnd = followingSection?.index ?? content.length;
    if (index === anchors.length - 1) finalSectionEnd = contentStart + contentEnd;
    return parseMission(anchor[1] ?? 'mission-unknown', content.slice(0, contentEnd));
  });

  return {
    leadingMarkdown: markdown.slice(0, anchors[0]?.index ?? 0).trimEnd(),
    missions,
    trailingMarkdown: markdown.slice(finalSectionEnd).trimStart(),
  };
}

function parseMission(anchorId: string, source: string): DocumentMissionDraft {
  const goalHeadings = [...source.matchAll(GOAL_HEADING)];
  const missionSource = source.slice(0, goalHeadings[0]?.index ?? source.length);
  const title = missionTitle(anchorId, missionSource);
  return {
    anchorId,
    title,
    fields: parseFields(missionSource),
    goals: goalHeadings.map((heading, index) => {
      const bodyStart = (heading.index ?? 0) + heading[0].length;
      const bodyEnd = goalHeadings[index + 1]?.index ?? source.length;
      return {
        title: heading[1]?.trim() || `Goal ${index + 1}`,
        fields: parseFields(source.slice(bodyStart, bodyEnd)),
      };
    }),
  };
}

function missionTitle(anchorId: string, source: string): string {
  for (const rawLine of source.split(/\r?\n/u)) {
    const line = rawLine.trim().replace(/^#{1,6}\s+/u, '');
    const missionTitle = /^Mission\s*:\s*(.+)$/iu.exec(line);
    if (missionTitle?.[1]) return missionTitle[1].trim();
  }
  return anchorId;
}

function parseFields(source: string): DocumentMissionField[] {
  const fields = new Map<(typeof FIELD_LABELS)[number], string>();
  let activeLabel: (typeof FIELD_LABELS)[number] | undefined;

  for (const rawLine of source.split(/\r?\n/u)) {
    const line = rawLine
      .trim()
      .replace(/^#{1,6}\s+/u, '')
      .replace(/^[-*]\s+/u, '');
    if (!line) continue;
    if (/^(?:Mission|Goal)\s*:|^Goals$/iu.test(line)) {
      activeLabel = undefined;
      continue;
    }
    const field =
      /^(?:\*\*)?(목적|산출물|의존성|완료 기준|검증|중단 조건)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/u.exec(
        line,
      );
    if (field?.[1] && FIELD_LABELS.includes(field[1] as (typeof FIELD_LABELS)[number])) {
      activeLabel = field[1] as (typeof FIELD_LABELS)[number];
      fields.set(activeLabel, field[2]?.trim() ?? '');
      continue;
    }
    if (activeLabel) {
      fields.set(activeLabel, `${fields.get(activeLabel) ?? ''} ${line}`.trim());
    }
  }

  return FIELD_LABELS.flatMap(label => {
    const value = fields.get(label);
    return value ? [{ label, value }] : [];
  });
}
