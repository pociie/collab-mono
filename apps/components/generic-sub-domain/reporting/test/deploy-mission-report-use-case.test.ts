import { describe, expect, it } from 'vitest';
import { createInMemoryReportComposition } from '../engine.js';

describe('deploy mission report use case', () => {
  it('records document snapshots through the Report event stream', async () => {
    const reporting = createInMemoryReportComposition();

    const deployed = await reporting.deployMission.execute({
      reportId: 'report-alpha',
      teamId: 'team-alpha',
      missionId: 'mission-alpha',
      title: 'Alpha mission',
      actor: { id: 'user-alpha', kind: 'user' },
      sections: [
        {
          id: 'section-goal-alpha',
          goalId: 'goal-alpha',
          title: 'Goal Alpha',
          summary: 'Prepare alpha evidence',
          order: 0,
        },
      ],
      documentSnapshot: {
        documentId: 'doc-alpha',
        documentTitle: 'Alpha Doc',
        source: 'obsidian',
        blocks: [
          { id: 'block-alpha', type: 'paragraph', text: 'Alpha source' },
        ],
        candidateAnchorIds: ['block-alpha'],
      },
    });

    const reloaded = await reporting.reader.read('report-alpha');

    expect(deployed.revision).toBe(3);
    expect(reloaded?.report.teamId).toBe('team-alpha');
    expect(reloaded?.report.documentSnapshot).toMatchObject({
      reportId: 'report-alpha',
      missionId: 'mission-alpha',
      documentId: 'doc-alpha',
      documentTitle: 'Alpha Doc',
      source: 'obsidian',
      candidateAnchorIds: ['block-alpha'],
    });
    expect(reloaded?.report.sections).toHaveLength(1);
  });
});
