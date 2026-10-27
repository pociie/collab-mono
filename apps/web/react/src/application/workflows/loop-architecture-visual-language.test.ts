import { describe, expect, it } from 'vitest';
import {
  LOOP_ARCHITECTURE_PATTERN_VISUALS,
  loopArchitecturePatternVisual,
} from './loop-architecture-visual-language';

describe('Loop Architecture graph visual language', () => {
  it('maps all six canonical Workflow patterns to distinct layouts and coordination owners', () => {
    expect(Object.keys(LOOP_ARCHITECTURE_PATTERN_VISUALS)).toEqual([
      'pipeline',
      'fan_out_fan_in',
      'expert_pool',
      'generator_validator',
      'supervisor',
      'hierarchical_delegation',
    ]);
    expect(
      new Set(Object.values(LOOP_ARCHITECTURE_PATTERN_VISUALS).map(pattern => pattern.layout)).size,
    ).toBe(6);
    for (const pattern of Object.values(LOOP_ARCHITECTURE_PATTERN_VISUALS)) {
      expect(pattern.workflowPatternRef).toContain(
        'artifacts/loop-architecture/components/agentic-architecture/patterns/',
      );
      expect(pattern.coordinationPolicyRef).toContain(
        'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/',
      );
      expect(pattern.mastra.primitives.length).toBeGreaterThan(0);
    }
  });

  it('uses the bounded-revision visual for Generator / Validator', () => {
    expect(loopArchitecturePatternVisual('generator_validator')).toMatchObject({
      label: 'Generator / Validator',
      layout: 'revision_pair',
      coordinationLabel: 'Bounded revision',
    });
  });

  it('keeps deterministic Mastra Workflows separate from adaptive Supervisor Agents', () => {
    expect(loopArchitecturePatternVisual('pipeline').mastra).toMatchObject({
      surface: 'workflow',
      support: 'runtime_adapter_available',
    });
    expect(loopArchitecturePatternVisual('supervisor').mastra).toMatchObject({
      surface: 'supervisor_agent',
      support: 'projection_only',
    });
  });
});
