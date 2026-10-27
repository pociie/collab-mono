import type { DashboardDocumentBlockView } from '@collab/app-board';

const FIELD_LABELS = ['목적', '산출물', '의존성', '완료 기준', '검증', '중단 조건'] as const;
type MissionFieldLabel = (typeof FIELD_LABELS)[number];
const GOAL_HEADING = /^(?:#{1,6}\s+)?Goal\s*:\s*(.+?)\s*$/gimu;

interface MissionFieldViewModel {
  readonly label: MissionFieldLabel;
  readonly value: string;
}

export interface MissionGoalViewModel {
  readonly title: string;
  readonly fields: readonly MissionFieldViewModel[];
}

export interface MissionBlockViewModel {
  readonly title: string;
  readonly fields: readonly MissionFieldViewModel[];
  readonly goals: readonly MissionGoalViewModel[];
}

export function parseMissionBlock(block: DashboardDocumentBlockView): MissionBlockViewModel {
  const source = block.markdown ?? block.text;
  const goalHeadings = [...source.matchAll(GOAL_HEADING)];
  const missionSource = source.slice(0, goalHeadings[0]?.index ?? source.length);
  return {
    title: missionTitle(block.text, missionSource),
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

function missionTitle(fallback: string, source: string): string {
  for (const rawLine of source.split(/\r?\n/u)) {
    const line = rawLine.trim().replace(/^#{1,6}\s+/u, '');
    const title = /^Mission\s*:\s*(.+)$/iu.exec(line)?.[1]?.trim();
    if (title) return title;
  }
  return fallback.replace(/^Mission\s*:\s*/iu, '').trim() || 'Mission 후보';
}

function parseFields(source: string): MissionFieldViewModel[] {
  const fields = new Map<MissionFieldLabel, string>();
  let activeLabel: MissionFieldLabel | undefined;

  for (const rawLine of source.split(/\r?\n/u)) {
    const line = rawLine
      .trim()
      .replace(/^#{1,6}\s+/u, '')
      .replace(/^[-*]\s+/u, '');
    if (!line || /^<!--\s*collab:anchor/iu.test(line)) continue;
    if (/^(?:Mission|Goal)\s*:|^Goals$/iu.test(line)) {
      activeLabel = undefined;
      continue;
    }
    const field =
      /^(?:\*\*)?(목적|산출물|의존성|완료 기준|검증|중단 조건)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/u.exec(
        line,
      );
    if (field?.[1] && FIELD_LABELS.includes(field[1] as MissionFieldLabel)) {
      activeLabel = field[1] as MissionFieldLabel;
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

export function MissionBlock({ block }: { block: DashboardDocumentBlockView }) {
  const mission = parseMissionBlock(block);
  return (
    <article
      className="plugin-doc-viewer__mission"
      data-candidate={block.candidate ? 'true' : 'false'}
      data-extracted={block.extracted ? 'true' : 'false'}
      data-mission-anchor-id={block.id}
    >
      <header className="plugin-doc-viewer__mission-header">
        <div>
          <span>Mission</span>
          <strong>{mission.title}</strong>
        </div>
        {block.extracted ? (
          <span className="plugin-doc-viewer__extracted-badge">✓ 추출 완료</span>
        ) : (
          <button
            type="button"
            className="plugin-doc-viewer__inline-extract-btn"
            data-inline-extract-anchor-id={block.id}
            data-default-label="미션 추출하기"
            aria-label={`${mission.title} 미션 추출`}
          >
            미션 추출하기
          </button>
        )}
      </header>
      {mission.fields.length > 0 && (
        <dl className="plugin-doc-viewer__mission-fields">
          {mission.fields.map(field => (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {mission.goals.length > 0 && (
        <section
          className="plugin-doc-viewer__mission-goals"
          aria-label={`${mission.title} Goal 목록`}
        >
          <h4>Goals</h4>
          {mission.goals.map((goal, index) => (
            <article key={`${block.id}:goal:${index}`}>
              <strong>{goal.title}</strong>
              <dl>
                {goal.fields.map(field => (
                  <div key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </section>
      )}
    </article>
  );
}
