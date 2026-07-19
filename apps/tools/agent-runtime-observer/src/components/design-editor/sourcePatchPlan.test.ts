import { describe, expect, it } from 'vitest';
import { AGENT_RUNTIME_OBSERVER_EDITABLE_NODES } from '../../contracts/editableDesignModel';
import {
  createModulePrioritySourcePatchPlan,
  createEvidenceTimelineSourcePatchPlan,
  createRuntimeRiskOverviewSourcePatchPlan,
  createRuntimeStaticCorrelationSourcePatchPlan,
  createSelectedModuleDetailSourcePatchPlan,
  createSystemStatusStripSourcePatchPlan,
  formatSourcePatchPlan,
} from './sourcePatchPlan';

describe('module priority source patch plan', () => {
  it('converts accepted preview values into bounded css variable operations', () => {
    const plan = createModulePrioritySourcePatchPlan(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[0], {
      density: 'compact',
      minWidth: 920,
      cellPadding: 4,
      selectedTone: 'quiet',
    });

    expect(plan).toMatchObject({
      schemaVersion: 'source-patch-plan/v1',
      id: 'source-plan-module-priority-table',
      nodeId: 'module-priority-table',
      status: 'planned',
      acceptedPreview: {
        density: 'compact',
        minWidth: 920,
        cellPadding: 4,
        selectedTone: 'quiet',
      },
    });
    expect(plan.writeScopes).toContain('apps/tools/agent-runtime-observer/src/styles.css');
    expect(plan.cssVariableOperations).toEqual(
      expect.arrayContaining([
        {
          variable: '--module-table-row-height',
          value: '25px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--module-table-min-width',
          value: '920px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--module-table-cell-padding-x',
          value: '4px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
      ]),
    );
  });

  it('formats the plan for the preview panel source apply review', () => {
    const plan = createModulePrioritySourcePatchPlan(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[0], {
      density: 'comfortable',
      minWidth: 1040,
      cellPadding: 8,
      selectedTone: 'strong',
    });

    const formatted = formatSourcePatchPlan(plan);

    expect(formatted).toContain('Status: planned');
    expect(formatted).toContain('Node: module-priority-table');
    expect(formatted).toContain('--module-table-row-height: 34px');
    expect(formatted).toContain('--module-table-min-width: 1040px');
    expect(formatted).toContain(
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
    );
  });
});

describe('runtime static correlation source patch plan', () => {
  it('converts chart preview values into bounded css variable operations', () => {
    const plan = createRuntimeStaticCorrelationSourcePatchPlan(
      AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[1],
      {
        gridOpacity: 0.55,
        pointScale: 1.2,
        tooltipDensity: 'compact',
        insightDensity: 'comfortable',
      },
    );

    expect(plan).toMatchObject({
      schemaVersion: 'source-patch-plan/v1',
      id: 'source-plan-runtime-static-correlation',
      nodeId: 'runtime-static-correlation',
      status: 'planned',
      acceptedPreview: {
        gridOpacity: 0.55,
        pointScale: 1.2,
        tooltipDensity: 'compact',
        insightDensity: 'comfortable',
      },
    });
    expect(plan.cssVariableOperations).toEqual(
      expect.arrayContaining([
        {
          variable: '--correlation-chart-grid-opacity',
          value: '0.55',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--correlation-chart-point-scale',
          value: '1.2',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--correlation-insight-card-padding-y',
          value: '10px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
      ]),
    );
  });
});

describe('selected module detail source patch plan', () => {
  it('converts tab, fact, and issue density values into bounded css variable operations', () => {
    const plan = createSelectedModuleDetailSourcePatchPlan(
      AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[2],
      {
        tabRhythm: 'comfortable',
        factDensity: 'compact',
        issueDensity: 'comfortable',
      },
    );

    expect(plan).toMatchObject({
      schemaVersion: 'source-patch-plan/v1',
      id: 'source-plan-selected-module-detail',
      nodeId: 'selected-module-detail',
      status: 'planned',
      acceptedPreview: {
        tabRhythm: 'comfortable',
        factDensity: 'compact',
        issueDensity: 'comfortable',
      },
    });
    expect(plan.cssVariableOperations).toEqual(
      expect.arrayContaining([
        {
          variable: '--selected-detail-tab-gap',
          value: '16px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--selected-detail-fact-label-width',
          value: '76px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--selected-detail-issue-dot-size',
          value: '6px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
      ]),
    );
  });
});

describe('evidence timeline source patch plan', () => {
  it('converts row, marker, source width, and summary rhythm values into bounded css variable operations', () => {
    const plan = createEvidenceTimelineSourcePatchPlan(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[3], {
      rowDensity: 'compact',
      markerSize: 'large',
      sourceWidth: 96,
      summaryRhythm: 'comfortable',
    });

    expect(plan).toMatchObject({
      schemaVersion: 'source-patch-plan/v1',
      id: 'source-plan-evidence-timeline',
      nodeId: 'evidence-timeline',
      status: 'planned',
      acceptedPreview: {
        rowDensity: 'compact',
        markerSize: 'large',
        sourceWidth: 96,
        summaryRhythm: 'comfortable',
      },
    });
    expect(plan.cssVariableOperations).toEqual(
      expect.arrayContaining([
        {
          variable: '--evidence-row-min-height',
          value: '34px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--evidence-row-marker-size',
          value: '9px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--evidence-row-source-width',
          value: '96px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--evidence-summary-line-height',
          value: '1.32',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
      ]),
    );
  });
});

describe('runtime risk overview source patch plan', () => {
  it('converts runtime card, value, and sparkline preview values into bounded css variable operations', () => {
    const plan = createRuntimeRiskOverviewSourcePatchPlan(
      AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[4],
      {
        cardDensity: 'compact',
        valueScale: 'large',
        sparklineStyle: 'bold',
      },
    );

    expect(plan).toMatchObject({
      schemaVersion: 'source-patch-plan/v1',
      id: 'source-plan-runtime-risk-overview',
      nodeId: 'runtime-risk-overview',
      status: 'planned',
      acceptedPreview: {
        cardDensity: 'compact',
        valueScale: 'large',
        sparklineStyle: 'bold',
      },
    });
    expect(plan.cssVariableOperations).toEqual(
      expect.arrayContaining([
        {
          variable: '--runtime-card-height',
          value: '70px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--runtime-card-value-font-size',
          value: '22px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--runtime-sparkline-stroke-width',
          value: '2.4',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
      ]),
    );
  });
});

describe('system status strip source patch plan', () => {
  it('converts strip, progress, and alert chip preview values into bounded css variable operations', () => {
    const plan = createSystemStatusStripSourcePatchPlan(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[5], {
      stripDensity: 'compact',
      itemMinWidth: 160,
      progressStyle: 'bold',
      alertChipDensity: 'comfortable',
    });

    expect(plan).toMatchObject({
      schemaVersion: 'source-patch-plan/v1',
      id: 'source-plan-system-status-strip',
      nodeId: 'system-status-strip',
      status: 'planned',
      acceptedPreview: {
        stripDensity: 'compact',
        itemMinWidth: 160,
        progressStyle: 'bold',
        alertChipDensity: 'comfortable',
      },
    });
    expect(plan.cssVariableOperations).toEqual(
      expect.arrayContaining([
        {
          variable: '--status-strip-min-height',
          value: '48px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--status-strip-item-min-width',
          value: '160px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--status-progress-track-height',
          value: '5px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
        {
          variable: '--status-alert-chip-icon-size',
          value: '21px',
          targetFile: 'apps/tools/agent-runtime-observer/src/styles.css',
        },
      ]),
    );
  });
});
