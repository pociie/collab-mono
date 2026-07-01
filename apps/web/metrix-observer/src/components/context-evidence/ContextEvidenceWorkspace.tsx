import { useMemo, useState } from 'react';
import { SourceButton } from '../detail/SourcePreview';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { DataTable, EmptyTableRow } from '../primitives/DataTable';
import { EmptyState } from '../primitives/EmptyState';
import { MetricTile } from '../primitives/MetricTile';

export type ManualContextRef =
  | {
      kind: 'workspace_file';
      path: string;
      name: string;
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role: 'context';
    };

export type EvidenceDraft = {
  sourceKind: ManualContextRef['kind'];
  path: string;
};

type ContextRequirement = {
  id: string;
  kind: string;
  source: string;
  requiredBy: string;
  status: string;
};

type EvidenceCandidate = {
  id: string;
  requirementId: string;
  kind: string;
  path?: string;
  sourceRef?: string;
};

type EvidenceResolution = {
  requirementId: string;
  unresolvedReason?: string;
  nextAction: string;
};

type CoordinationContinuation = {
  id: string;
  kind?: string;
  status?: string;
  recommendedAction?: string;
  responseCount: number;
  lastResponseSummary?: string;
  continuationStatus: string;
  unresolvedReason?: string;
};

type ContextEvidenceReport = {
  generatedAt: string;
  source?: string;
  summary: {
    missingRequirementCount: number;
    partialRequirementCount: number;
    candidateCount: number;
    loadedCandidateCount: number;
    activeContextRequestCount: number;
    contextRequestedCount: number;
    staleNegotiationCount: number;
  };
  requirements: ContextRequirement[];
  candidates: EvidenceCandidate[];
  resolutions: EvidenceResolution[];
  coordinations: CoordinationContinuation[];
};

function evidenceStatusTone(status: string | undefined): 'good' | 'warn' | 'neutral' {
  if (status === 'satisfied' || status === 'loaded' || status === 'completed' || status === 'pass') return 'good';
  if (status === 'missing' || status === 'blocked' || status === 'failed' || status === 'open') return 'warn';
  return 'neutral';
}

function textValue(value: unknown, fallback = '-'): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function manualContextLabel(ref: ManualContextRef): string {
  return `${ref.kind === 'workspace_file' ? 'File' : 'Directory'} · ${ref.path}`;
}

function coordinationIdOf(value: Record<string, unknown>): string | undefined {
  return typeof value.id === 'string' ? value.id : undefined;
}

function candidatesFor(report: ContextEvidenceReport | null, requirementId: string): EvidenceCandidate[] {
  return (report?.candidates ?? []).filter(candidate => candidate.requirementId === requirementId);
}

function resolutionFor(report: ContextEvidenceReport | null, requirementId: string): EvidenceResolution | undefined {
  return report?.resolutions.find(resolution => resolution.requirementId === requirementId);
}

export function ContextEvidenceWorkspace({
  liveContextReport,
  contextError,
  manualContextRefs,
  evidenceDraft,
  currentLiveCoordinations,
  coordinationResponses,
  activeNegotiationCount,
  pendingApprovalCount,
  onEvidenceKindChange,
  onEvidencePathChange,
  onAddManualEvidence,
  onRemoveManualEvidence,
  onOpenSourcePreview,
  onCoordinationResponseChange,
  onSubmitCoordinationResponse,
}: {
  liveContextReport: ContextEvidenceReport | null;
  contextError: string;
  manualContextRefs: ManualContextRef[];
  evidenceDraft: EvidenceDraft;
  currentLiveCoordinations: Record<string, unknown>[];
  coordinationResponses: Record<string, string>;
  activeNegotiationCount?: number;
  pendingApprovalCount?: number;
  onEvidenceKindChange: (kind: EvidenceDraft['sourceKind']) => void;
  onEvidencePathChange: (path: string) => void;
  onAddManualEvidence: () => void;
  onRemoveManualEvidence: (index: number) => void;
  onOpenSourcePreview: (path: string) => void;
  onCoordinationResponseChange: (id: string, value: string) => void;
  onSubmitCoordinationResponse: (coordination: Record<string, unknown>) => void;
}) {
  const requirements = liveContextReport?.requirements ?? [];
  const [selectedRequirementId, setSelectedRequirementId] = useState('');
  const selectedRequirement = useMemo(() => (
    requirements.find(requirement => requirement.id === selectedRequirementId) ?? requirements[0]
  ), [requirements, selectedRequirementId]);
  const selectedCandidates = useMemo(() => (
    selectedRequirement ? candidatesFor(liveContextReport, selectedRequirement.id) : []
  ), [liveContextReport, selectedRequirement]);
  const selectedResolution = useMemo(() => (
    selectedRequirement ? resolutionFor(liveContextReport, selectedRequirement.id) : undefined
  ), [liveContextReport, selectedRequirement]);

  return (
    <section className="grid twoColumns investigationWorkspace contextWorkspace">
      <section id="context-evidence" className="panel observerBand">
        <div className="panelHeader">
          <div>
            <p className="eyebrow">Context Evidence</p>
            <h2>Requirements & Candidates</h2>
          </div>
          <Badge variant="route">
            {liveContextReport?.source ?? 'no-live-evidence'} · {liveContextReport?.generatedAt ? new Date(liveContextReport.generatedAt).toLocaleTimeString('ko-KR') : 'waiting'}
          </Badge>
        </div>
        {contextError ? <p className="errorBanner">{contextError}</p> : null}
        <section className="grid contextStats">
          <MetricTile label="Missing" value={liveContextReport ? liveContextReport.summary.missingRequirementCount : '-'} tone={liveContextReport?.summary.missingRequirementCount ? 'warn' : 'neutral'} />
          <MetricTile label="Partial" value={liveContextReport ? liveContextReport.summary.partialRequirementCount : '-'} />
          <MetricTile label="Candidates" value={liveContextReport ? liveContextReport.summary.candidateCount : '-'} />
          <MetricTile label="Loaded" value={liveContextReport ? liveContextReport.summary.loadedCandidateCount : '-'} tone={liveContextReport?.summary.loadedCandidateCount ? 'good' : 'neutral'} />
        </section>
        <section className="inlineControlPanel">
          <div className="panelHeader compactHeader">
            <div>
              <p className="eyebrow">Workspace Evidence</p>
              <h2>Prompt Context Sources</h2>
            </div>
            <Badge variant="route">{manualContextRefs.length} refs</Badge>
          </div>
          <div className="formGrid">
            <label>
              <span>Kind</span>
              <select value={evidenceDraft.sourceKind} onChange={event => onEvidenceKindChange(event.target.value as EvidenceDraft['sourceKind'])}>
                <option value="workspace_file">Workspace file</option>
                <option value="workspace_directory">Workspace directory</option>
              </select>
            </label>
            <label>
              <span>Workspace path</span>
              <input value={evidenceDraft.path} onChange={event => onEvidencePathChange(event.target.value)} placeholder="resources/plan or apps/web/..." />
            </label>
          </div>
          <div className="buttonRow">
            <Button variant="primary" onClick={onAddManualEvidence}>Add Evidence</Button>
          </div>
          <ul className="eventList denseList manualEvidenceList">
            {manualContextRefs.map((ref, index) => (
              <li key={`${ref.kind}-${index}`}>
                <strong>
                  <SourceButton path={ref.path} onOpen={onOpenSourcePreview}>{manualContextLabel(ref)}</SourceButton>
                </strong>
                <Button variant="ghost" onClick={() => onRemoveManualEvidence(index)}>Remove</Button>
              </li>
            ))}
            {manualContextRefs.length === 0 ? <li>이번 prompt에 추가된 workspace evidence가 없습니다.</li> : null}
          </ul>
        </section>
        <DataTable compact ariaLabel="Context evidence requirements">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>Status</th>
                <th>Candidates</th>
                <th>Next</th>
              </tr>
            </thead>
            <tbody>
              {requirements.map(requirement => {
                const requirementCandidates = candidatesFor(liveContextReport, requirement.id);
                const resolution = resolutionFor(liveContextReport, requirement.id);
                const selected = selectedRequirement?.id === requirement.id;
                return (
                  <tr
                    key={requirement.id}
                    className={`${selected ? 'selectedRow ' : ''}clickableRow`.trim()}
                    onClick={() => setSelectedRequirementId(requirement.id)}
                  >
                    <td>
                      <button
                        type="button"
                        className="inlineSelectButton"
                        onClick={() => setSelectedRequirementId(requirement.id)}
                      >
                        {requirement.kind}
                      </button>
                      <small>{requirement.source} · {requirement.requiredBy}</small>
                    </td>
                    <td><Badge tone={evidenceStatusTone(requirement.status)}>{requirement.status}</Badge></td>
                    <td>
                      <span>{requirementCandidates.length}</span>
                      <small className="inlineSources">
                        {requirementCandidates.slice(0, 2).map(item => {
                          const sourcePath = item.path ?? item.sourceRef;
                          return sourcePath ? (
                            <SourceButton key={item.id} path={sourcePath} onOpen={onOpenSourcePreview}>{sourcePath}</SourceButton>
                          ) : (
                            <span key={item.id}>{item.kind}</span>
                          );
                        })}
                        {requirementCandidates.length === 0 ? 'no candidates' : null}
                      </small>
                    </td>
                    <td>
                      <span>{resolution?.nextAction ?? '-'}</span>
                      <small>{resolution?.unresolvedReason}</small>
                    </td>
                  </tr>
                );
              })}
              {!liveContextReport ? (
                <EmptyTableRow colSpan={4} title="Live context evidence가 아직 없습니다.">
                  Inspect Runtime 또는 Run Prompt 이후 현재 실행 기준으로 표시됩니다.
                </EmptyTableRow>
              ) : liveContextReport.requirements.length === 0 ? (
                <EmptyTableRow colSpan={4} title="현재 실행에서 관측된 context requirement가 없습니다." />
              ) : null}
            </tbody>
        </DataTable>

        <section className="requirementDetailGrid">
          <div className="stackPanel requirementDetailPanel">
            <p className="eyebrow">Selected Requirement</p>
            {selectedRequirement ? (
              <>
                <div className="requirementDetailHeader">
                  <strong>{selectedRequirement.kind}</strong>
                  <Badge tone={evidenceStatusTone(selectedRequirement.status)}>{selectedRequirement.status}</Badge>
                </div>
                <dl className="detailMetricList">
                  <div><dt>Source</dt><dd>{selectedRequirement.source}</dd></div>
                  <div><dt>Required By</dt><dd>{selectedRequirement.requiredBy}</dd></div>
                  <div><dt>Candidates</dt><dd>{selectedCandidates.length}</dd></div>
                  <div><dt>Next Action</dt><dd>{selectedResolution?.nextAction ?? 'No resolution action recorded.'}</dd></div>
                  <div><dt>Unresolved</dt><dd>{selectedResolution?.unresolvedReason ?? 'No unresolved reason recorded.'}</dd></div>
                </dl>
              </>
            ) : (
              <EmptyState title="선택된 requirement가 없습니다.">
                runtime evidence가 생성되면 requirement와 보완 경로가 여기에 표시됩니다.
              </EmptyState>
            )}
          </div>

          <div className="stackPanel">
            <p className="eyebrow">Candidate Evidence</p>
            <ul className="eventList candidateList">
              {selectedCandidates.map(candidate => {
                const sourcePath = candidate.path ?? candidate.sourceRef;
                return (
                  <li key={candidate.id}>
                    <strong>{candidate.kind}</strong>
                    <span>{candidate.id}</span>
                    {sourcePath ? (
                      <SourceButton path={sourcePath} onOpen={onOpenSourcePreview}>{sourcePath}</SourceButton>
                    ) : (
                      <small>source path가 아직 연결되지 않았습니다.</small>
                    )}
                  </li>
                );
              })}
              {selectedRequirement && selectedCandidates.length === 0 ? (
                <li>
                  <EmptyState title="연결된 candidate가 없습니다.">
                    workspace evidence를 추가하거나 prompt를 다시 실행해 context resolver projection을 갱신합니다.
                  </EmptyState>
                </li>
              ) : null}
              {!selectedRequirement ? (
                <li><EmptyState title="requirement를 선택하세요." /></li>
              ) : null}
            </ul>
          </div>
        </section>
      </section>

      <section id="coordination-approval" className="panel observerBand">
        <div className="panelHeader">
          <div>
            <p className="eyebrow">Coordination & Approval</p>
            <h2>Decision Flow</h2>
          </div>
          <Badge variant="route">{liveContextReport ? `${liveContextReport.summary.staleNegotiationCount} stale` : 'no-live-evidence'}</Badge>
        </div>
        <section className="grid contextStats">
          <MetricTile label="Active Requests" value={liveContextReport?.summary.activeContextRequestCount ?? activeNegotiationCount ?? 0} tone={(liveContextReport?.summary.activeContextRequestCount ?? activeNegotiationCount) ? 'warn' : 'good'} />
          <MetricTile label="Context Requests" value={liveContextReport ? liveContextReport.summary.contextRequestedCount : '-'} />
          <MetricTile label="Pending Approvals" value={pendingApprovalCount ?? 0} tone={pendingApprovalCount ? 'warn' : 'good'} />
          <MetricTile label="Stale" value={liveContextReport ? liveContextReport.summary.staleNegotiationCount : '-'} tone={liveContextReport?.summary.staleNegotiationCount ? 'warn' : 'neutral'} />
        </section>
        <ul className="eventList denseList">
          {currentLiveCoordinations.map((coordination, index) => {
            const coordinationId = coordinationIdOf(coordination);
            return (
              <li key={`live-${textValue(coordination.id, String(index))}`}>
                <strong>live · {textValue(coordination.kind, 'coordination')} · {textValue(coordination.recommendedAction)}</strong>
                <span>{textValue(coordination.status, 'open')} · {textValue(coordination.title, 'Coordination requested')}</span>
                <small>{textValue(coordination.summary, textValue(coordination.id, 'live coordination'))}</small>
                {coordinationId ? (
                  <div className="responseBox">
                    <textarea
                      className="compactTextarea"
                      value={coordinationResponses[coordinationId] ?? ''}
                      onChange={event => onCoordinationResponseChange(coordinationId, event.target.value)}
                      placeholder="AI가 요청한 보완 지침이나 evidence 설명을 입력하세요."
                    />
                    <Button variant="primary" onClick={() => onSubmitCoordinationResponse(coordination)}>Submit Response</Button>
                  </div>
                ) : null}
              </li>
            );
          })}
          {(liveContextReport?.coordinations ?? []).slice(0, 5).map(coordination => (
            <li key={`${coordination.id}-${coordination.responseCount}`}>
              <strong>{coordination.kind ?? 'coordination'} · {coordination.recommendedAction ?? '-'}</strong>
              <span>{coordination.status} · responses {coordination.responseCount} · continuation {coordination.continuationStatus}</span>
              <small>{coordination.unresolvedReason ?? coordination.lastResponseSummary ?? coordination.id}</small>
              {coordination.status === 'open' ? (
                <div className="responseBox">
                  <textarea
                    className="compactTextarea"
                    value={coordinationResponses[coordination.id] ?? ''}
                    onChange={event => onCoordinationResponseChange(coordination.id, event.target.value)}
                    placeholder="AI가 요청한 보완 지침이나 evidence 설명을 입력하세요."
                  />
                  <Button variant="primary" onClick={() => onSubmitCoordinationResponse(coordination as unknown as Record<string, unknown>)}>Submit Response</Button>
                </div>
              ) : null}
            </li>
          ))}
          {(liveContextReport?.coordinations.length ?? 0) === 0 && currentLiveCoordinations.length === 0
            ? <li>현재 coordination projection이 없습니다.</li>
            : null}
        </ul>
      </section>
    </section>
  );
}
