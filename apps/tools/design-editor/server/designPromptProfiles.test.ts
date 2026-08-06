import { describe, expect, it } from 'vitest';
import {
  compileDesignPrompt,
  DESIGN_VARIANT_PROPOSAL_VERSION,
} from './designPromptProfiles';

const tableBrief = {
  schemaVersion: 'design-editor/ideation-brief/v1',
  request: '현재 정보를 유지하면서 더 명확하고 사용하기 쉽게 만들어줘.',
  targetSnapshot: {
    nodeId: 'module-priority-table',
    selector: "[data-component='module-priority-table']",
    label: 'Module Priority Table',
    propertyIds: ['module-table-density'],
  },
  preserve: ['runtime data', 'labels', 'counts', 'table rows'],
  change: ['clarity and usability'],
  avoid: ['source edits'],
};

const directions = [
  {
    id: 'scan-rhythm',
    family: 'core',
    axes: ['information-hierarchy-density'],
    userGoalHypothesis: 'The table should scan faster.',
    hypothesis: 'Density can improve scanning.',
    promptIntent: 'Explore density.',
    visualGrammarCandidates: ['compact rhythm'],
    preservationContract: ['table rows'],
    risks: ['crowding'],
    feasibility: 'executable',
    candidateAllocation: 2,
    whyThisDiffers: 'Changes density.',
  },
  {
    id: 'legibility',
    family: 'conservative',
    axes: ['accessibility-legibility'],
    userGoalHypothesis: 'The table should read more clearly.',
    hypothesis: 'Spacing can improve legibility.',
    promptIntent: 'Explore spacing.',
    visualGrammarCandidates: ['comfortable rhythm'],
    preservationContract: ['table rows'],
    risks: ['height'],
    feasibility: 'executable',
    candidateAllocation: 2,
    whyThisDiffers: 'Changes legibility.',
  },
];

describe('Design Editor owned structured prompt profiles', () => {
  it('builds target-specific table direction planning without a fixed graph variant set', () => {
    const compiled = compileDesignPrompt({
      profile: 'direction-plan',
      brief: tableBrief,
      targetCount: 4,
    });

    expect(compiled.profileVersion).toBe('design-editor/direction-planner/v2');
    expect(compiled.prompt).toContain('module-priority-table');
    expect(compiled.prompt).toContain('Do not reuse a fixed chart-oriented catalog');
    expect(compiled.outputSchema).toMatchObject({
      type: 'object',
      additionalProperties: false,
    });
    expect(() => compiled.validate({ directions })).not.toThrow();
  });

  it('rejects malformed preservation contracts before a proposal reaches MCP compilation', () => {
    const compiled = compileDesignPrompt({
      profile: 'direction-plan',
      brief: tableBrief,
      targetCount: 4,
    });
    const malformed = structuredClone(directions) as Array<Record<string, unknown>>;
    malformed[0]!.preservationContract = { content: true };

    expect(() => compiled.validate({ directions: malformed })).toThrow(
      /preservationContract must be non-empty/u,
    );
  });

  it('requires exact, unique, allowlisted control proposals for every executable variant', () => {
    const compiled = compileDesignPrompt({
      profile: 'variant-control-proposal',
      brief: tableBrief,
      target: { nodeId: 'module-priority-table', label: 'Module Priority Table' },
      requestedControlIds: ['module-table-density'],
      directions,
      countPlan: {
        targetCount: 4,
        batchSize: 4,
        maxRegenerationRounds: 1,
      },
    });
    const payload = {
      schemaVersion: DESIGN_VARIANT_PROPOSAL_VERSION,
      variants: [
        variant('scan-rhythm', 'compact', 'Compact scan'),
        variant('scan-rhythm', 'target', 'Balanced scan'),
        variant('legibility', 'comfortable', 'Comfortable read'),
        variant('legibility', 'compact', 'Compact read'),
      ],
    };

    expect(() => compiled.validate(payload)).toThrow(/duplicates another variant/u);
    payload.variants[3]!.controlProposals[0]!.value = 'unsupported';
    expect(() => compiled.validate(payload)).toThrow(/allowed enum value/u);
  });
});

function variant(directionId: string, value: string, title: string) {
  return {
    directionId,
    title,
    summary: `${title} summary`,
    controlProposals: [{ controlId: 'module-table-density', value }],
  };
}
