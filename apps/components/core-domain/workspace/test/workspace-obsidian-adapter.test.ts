import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { WorkspaceObsidianAdapter } from '../adapters/outbound/obsidian/workspace-obsidian.adapter.js';
import {
  projectWorkspaceData,
  projectWorkspaceOverview,
} from '../adapters/outbound/storage/workspace-projection.js';

const servers: ReturnType<typeof createServer>[] = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(server => new Promise<void>(resolve => server.close(() => resolve()))),
  );
});

describe('WorkspaceObsidianAdapter', () => {
  it('counts anchored Mission blocks even before sidecar missions are extracted', () => {
    const document = {
      version: 1,
      doc: {
        id: 'weather-plan',
        title: 'Weather plan',
        teamId: 'product',
        projectId: 'weather',
        workAreaId: 'plan',
        dueDate: '2026-10-28',
      },
      missions: [],
      blocks: [
        {
          id: 'mission-confirm-scope',
          type: 'mission' as const,
          text: '조사 범위 확정',
          candidate: true,
        },
      ],
    };

    expect(
      projectWorkspaceOverview([document], 'obsidian', 'revision-1', '2026-10-27T00:00:00.000Z')
        ?.activeDocument,
    ).toMatchObject({
      candidateCount: 1,
      candidateAnchorIds: ['mission-confirm-scope'],
    });
  });

  it('projects phase workflow state from an Obsidian roadmap sidecar', async () => {
    const markdown = `# Obsidian roadmap

<!-- collab:anchor id="mission-phase-00" -->
Mission: Phase 00
목적: 기준선을 확정한다.
산출물: 검증 가능한 기준선 문서.

#### Goals

##### Goal: 기준선 수집

목적: 현재 상태를 수집한다.
산출물: 기준선 근거.
의존성: 저장소 접근.
완료 기준: 근거가 기록되어 있다.
검증: 원본과 대조한다.
중단 조건: 저장소를 읽을 수 없으면 보류한다.

### Intent

#### Work

##### Validation

Baseline with **strong text**, \`inline code\`, and [source](./source.md).

- Capture the baseline
  - Preserve nested evidence
- Record the contract

1. Run typecheck
2. Run tests

> Stop when required authority is missing.

| Evidence | Result |
| --- | --- |
| Typecheck | Pass |
| Tests | Pass |

\`\`\`sh
npm run typecheck
\`\`\`

---

<details>Raw HTML is displayed safely.</details>
`;
    const sidecar = `version: 1
doc:
  id: obsidian-roadmap
  source: docs/plan/react/obsidian-roadmap-workspace/roadmap.md
  title: Obsidian roadmap
  team: product
  projectId: collab-app
  workAreaId: plan
  dueDate: 2026-11-30
  bodyFormat: markdown
missions:
  - id: mission-roadmap
    title: Roadmap phases
    status: progress
    goals:
      - id: phase-00
        title: Phase 00 baseline
        category: Spec
        dod: Baseline is visible.
        order: 0
        owner: Planner
        agentWorkflow:
          workflowId: workflow-phase-00
          primaryAgent: spec
          trigger: manual
      - id: phase-10
        title: Phase 10 integration
        category: Code
        order: 10
        agentWorkflow:
          workflowId: workflow-phase-10
          primaryAgent: code
          trigger: manual
      - id: phase-20
        title: Phase 20 validation
        category: QA
        order: 20
        agentWorkflow:
          workflowId: workflow-phase-20
          primaryAgent: qa
          trigger: manual
workflows:
  - id: workflow-phase-00
    goalId: phase-00
    missionId: mission-roadmap
    status: done
    primaryAgent: spec
    steps:
      - id: baseline
        agent: spec
        status: done
  - id: workflow-phase-10
    goalId: phase-10
    missionId: mission-roadmap
    status: running
    primaryAgent: code
    steps:
      - id: mapping
        agent: code
        status: done
      - id: integration
        agent: code
        status: running
  - id: workflow-phase-20
    goalId: phase-20
    missionId: mission-roadmap
    status: planned
    primaryAgent: qa
    steps:
      - id: validation
        agent: qa
        status: planned
`;
    const responses = new Map<string, { body: string; contentType: string }>([
      [
        '/vault/collab/documents/',
        {
          body: JSON.stringify({ files: ['collab/documents/collab-app/'] }),
          contentType: 'application/json',
        },
      ],
      [
        '/vault/collab/documents/collab-app/',
        {
          body: JSON.stringify({ files: ['collab/documents/collab-app/plan/'] }),
          contentType: 'application/json',
        },
      ],
      [
        '/vault/collab/documents/collab-app/plan/',
        {
          body: JSON.stringify({ files: ['collab/documents/collab-app/plan/obsidian-roadmap/'] }),
          contentType: 'application/json',
        },
      ],
      [
        '/vault/collab/documents/collab-app/plan/obsidian-roadmap/',
        { body: JSON.stringify({ files: [] }), contentType: 'application/json' },
      ],
      [
        '/vault/collab/documents/collab-app/plan/obsidian-roadmap/index.md',
        { body: markdown, contentType: 'text/markdown' },
      ],
      [
        '/vault/collab/documents/collab-app/plan/obsidian-roadmap/obsidian-roadmap.collab.yaml',
        { body: sidecar, contentType: 'text/markdown' },
      ],
      [
        '/vault/collab/settings/work-areas.collab.yaml',
        {
          body: 'kind: collab-work-areas\nversion: 1\nworkAreas:\n  - workAreaId: plan\n    label: Plan\n',
          contentType: 'text/markdown',
        },
      ],
    ]);
    const server = createServer((request, response) => {
      const configured = responses.get(request.url ?? '');
      if (!configured) return send(response, 404, '', 'text/plain');
      send(response, 200, configured.body, configured.contentType);
    });
    servers.push(server);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address() as AddressInfo;

    const snapshot = await new WorkspaceObsidianAdapter(
      `http://127.0.0.1:${address.port}`,
      'test-key',
      'product',
    ).loadSnapshot();

    expect(snapshot.documents[0]?.missions[0]?.goals[0]).toMatchObject({
      id: 'phase-00',
      dod: 'Baseline is visible.',
      assignee: { name: 'Planner' },
      agentWorkflow: { workflowId: 'workflow-phase-00' },
    });
    expect(snapshot.documents[0]?.workflows?.map(workflow => workflow.status)).toEqual([
      'done',
      'active',
      'pending',
    ]);
    expect(snapshot.summaries[0]?.goals.map(goal => [goal.status, goal.progress])).toEqual([
      ['fulfilled', 100],
      ['executing', 50],
      ['planned', 0],
    ]);
    expect(snapshot.documents[0]?.blocks?.map(block => block.type)).toEqual([
      'h1',
      'mission',
      'h3',
      'h4',
      'h5',
      'paragraph',
      'list',
      'list',
      'callout',
      'table',
      'code',
      'divider',
      'raw',
    ]);
    expect(
      snapshot.documents[0]?.blocks?.find(block => block.id === 'mission-phase-00'),
    ).toMatchObject({
      type: 'mission',
      text: 'Phase 00',
      candidate: true,
    });
    expect(
      snapshot.documents[0]?.blocks?.find(block => block.id === 'mission-phase-00')?.markdown,
    ).toContain('목적: 기준선을 확정한다.');
    expect(
      snapshot.documents[0]?.blocks?.find(block => block.id === 'mission-phase-00')?.markdown,
    ).toContain('##### Goal: 기준선 수집');
    expect(
      projectWorkspaceData(
        snapshot.documents,
        snapshot.source,
        snapshot.revision,
        snapshot.syncedAt,
      ).documents[0],
    ).toMatchObject({
      candidateCount: 1,
      candidateAnchorIds: ['mission-phase-00'],
    });
    expect(snapshot.documents[0]?.blocks?.find(block => block.type === 'list')).toMatchObject({
      ordered: false,
      items: ['Capture the baselinePreserve nested evidence', 'Record the contract'],
    });
    expect(
      snapshot.documents[0]?.blocks?.find(block => block.type === 'table')?.markdown,
    ).toContain('| Evidence | Result |');
    expect(snapshot.documents[0]?.blocks?.find(block => block.type === 'code')).toMatchObject({
      language: 'sh',
      text: 'npm run typecheck',
    });
    expect(snapshot.documents[0]?.blocks?.find(block => block.type === 'raw')?.markdown).toBe(
      '<details>Raw HTML is displayed safely.</details>',
    );
  });
});

function send(response: ServerResponse, status: number, body: string, contentType: string): void {
  response.writeHead(status, { 'content-type': contentType });
  response.end(body);
}
