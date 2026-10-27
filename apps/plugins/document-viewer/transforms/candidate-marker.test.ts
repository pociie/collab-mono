import { describe, expect, it } from 'vitest';
import type { WorkspaceDashboardOverviewView } from '@collab/app-board';
import { candidateMarkerTransform } from './candidate-marker.js';

describe('candidateMarkerTransform', () => {
  it('counts only unextracted mission candidates', async () => {
    const overview = {
      activeDocument: {
        candidateCount: 2,
        candidateAnchorIds: ['mission-one', 'mission-two'],
        blocks: [
          { id: 'mission-one', candidate: true, extracted: true },
          { id: 'mission-two', candidate: true },
          { id: 'paragraph-one' },
        ],
      },
    } as WorkspaceDashboardOverviewView;

    const transformed = await candidateMarkerTransform(overview, { teamId: 'product' });

    expect(transformed.activeDocument).toMatchObject({
      candidateCount: 1,
      candidateAnchorIds: ['mission-two'],
    });
  });
});
