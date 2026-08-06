import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { RuntimeManifestSnapshot } from '../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../application/ports/outbound/session/session-persistence.js';
import { sessionArtifactFilename, sessionProjectionSegment } from './session-artifact-filename.js';

function listSection(title: string, items: readonly string[] | undefined): string {
  const lines = (items ?? []).filter(Boolean);
  return [`## ${title}`, lines.length ? lines.map(item => `- ${item}`).join('\n') : '- none'].join(
    '\n',
  );
}

function listUnknownSection(title: string, items: readonly unknown[] | undefined): string {
  return listSection(
    title,
    (items ?? []).map(item => {
      if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>;
        return [
          typeof record['label'] === 'string' ? record['label'] : undefined,
          typeof record['kind'] === 'string' ? `kind=${record['kind']}` : undefined,
          typeof record['freshness'] === 'string' ? `freshness=${record['freshness']}` : undefined,
          typeof record['propagation'] === 'string'
            ? `propagation=${record['propagation']}`
            : undefined,
          typeof record['reason'] === 'string' ? record['reason'] : undefined,
        ]
          .filter(Boolean)
          .join(' · ');
      }
      return String(item);
    }),
  );
}

function rangeLabel(
  range: { startLine: number; endLine: number; truncated?: boolean } | undefined,
): string | undefined {
  if (!range) return undefined;
  return `lines=${range.startLine}-${range.endLine}${range.truncated ? ' truncated' : ''}`;
}

function renderHandoffMarkdown(manifest: RuntimeManifestSnapshot): string | undefined {
  const pkg = manifest.handoffPackage;
  if (!pkg) return undefined;
  const contextRefs = pkg.initialContextRefs.map(ref =>
    [
      ref.label,
      `kind=${ref.kind}`,
      ref.path ? `path=${ref.path}` : undefined,
      ref.digest ? `digest=${ref.digest}` : undefined,
      rangeLabel(ref.range),
      ref.required ? 'required' : undefined,
    ]
      .filter(Boolean)
      .join(' · '),
  );
  const artifactRefs = pkg.artifactRefs.map(ref =>
    [
      ref.label,
      `kind=${ref.kind}`,
      `ref=${ref.refId}`,
      ref.digest ? `digest=${ref.digest}` : undefined,
      rangeLabel(ref.range),
      ref.required ? 'required' : undefined,
    ]
      .filter(Boolean)
      .join(' · '),
  );
  const capabilities = [
    ...pkg.selectedCapabilities.skills.map(name => `skill:${name}`),
    ...pkg.selectedCapabilities.mcps.map(name => `mcp:${name}`),
    ...pkg.selectedCapabilities.assistantHooks.map(name => `assistant_hook:${name}`),
    ...pkg.selectedCapabilities.runtimePolicyHooks.map(name => `runtime_policy_hook:${name}`),
    ...pkg.selectedCapabilities.tools.map(name => `tool:${name}`),
  ];
  return [
    `# Handoff Package: ${pkg.id}`,
    '',
    `- Run: ${manifest.runId}`,
    `- Manifest: ${manifest.id}`,
    `- Workflow: ${pkg.workflowDeclarationId}`,
    pkg.continuationStateId ? `- Continuation: ${pkg.continuationStateId}` : undefined,
    `- Status: ${pkg.status}`,
    `- Route: ${pkg.task.route}`,
    `- From: ${pkg.fromAgentId ?? 'unknown'}`,
    `- To: ${pkg.toAgentId ?? 'unknown'}`,
    `- Trigger: ${pkg.trigger ?? 'n/a'}`,
    `- Context strategy: ${pkg.contextStrategy ?? 'n/a'}`,
    `- Review gate: ${pkg.reviewGate ?? 'n/a'}`,
    `- Conflict rule: ${pkg.conflictRule ?? 'n/a'}`,
    '',
    '## Task',
    '',
    pkg.task.instruction,
    '',
    `- Output kind: ${pkg.task.outputKind}`,
    pkg.task.schemaName ? `- Schema: ${pkg.task.schemaName}` : undefined,
    '',
    listSection('Initial Context', contextRefs),
    '',
    listSection('Artifact Refs', artifactRefs),
    '',
    listSection('Files', pkg.summary.files),
    '',
    listSection('Decisions', pkg.summary.decisions),
    '',
    pkg.diagnosis?.currentUnderstanding
      ? ['## Diagnosis', pkg.diagnosis.currentUnderstanding].join('\n')
      : undefined,
    '',
    listSection('Rejected Approaches', pkg.diagnosis?.rejectedApproaches),
    '',
    listSection('Context Mines', pkg.diagnosis?.contextMines),
    '',
    listSection('Blockers', pkg.summary.blockers),
    '',
    listSection('Next', pkg.summary.next),
    '',
    listSection('Selected Capabilities', capabilities),
    '',
    listSection('Never Propagate', pkg.neverPropagate),
    '',
    listUnknownSection('Reusable Context', pkg.context?.reusable),
    '',
    listUnknownSection('Synthesis Only Context', pkg.context?.synthesisOnly),
    '',
    listUnknownSection('Excluded Context', pkg.context?.neverPropagate),
    '',
    pkg.revision
      ? ['## Revision History', JSON.stringify(pkg.revision, null, 2)].join('\n')
      : undefined,
    '',
  ]
    .filter((part): part is string => typeof part === 'string')
    .join('\n');
}

export class RunSessionHandoffArtifact {
  static async write(
    persist: SessionPersistence,
    manifest: RuntimeManifestSnapshot,
  ): Promise<void> {
    if (!persist.workspacePath || !manifest.handoffPackage) return;
    const markdown = renderHandoffMarkdown(manifest);
    if (!markdown) return;
    const dir = resolve(
      persist.workspacePath,
      '.collab',
      'memory',
      'sessions',
      sessionProjectionSegment(persist.sessionId),
      'handoffs',
    );
    await mkdir(dir, { recursive: true });
    await writeFile(
      resolve(dir, `${sessionArtifactFilename(manifest.runId)}.md`),
      markdown,
      'utf-8',
    );
    await writeFile(
      resolve(dir, `${sessionArtifactFilename(manifest.runId)}.json`),
      JSON.stringify(manifest.handoffPackage, null, 2),
      'utf-8',
    );
    if (manifest.handoffPackage.continuationStateId) {
      await writeFile(
        resolve(
          dir,
          `continuation-${sessionArtifactFilename(manifest.handoffPackage.continuationStateId)}.json`,
        ),
        JSON.stringify(
          {
            continuationStateId: manifest.handoffPackage.continuationStateId,
            handoffPackageId: manifest.handoffPackage.id,
            runId: manifest.runId,
            status: manifest.handoffPackage.status,
            summary: manifest.handoffPackage.summary,
            diagnosis: manifest.handoffPackage.diagnosis,
            revision: manifest.handoffPackage.revision,
          },
          null,
          2,
        ),
        'utf-8',
      );
    }
  }
}
