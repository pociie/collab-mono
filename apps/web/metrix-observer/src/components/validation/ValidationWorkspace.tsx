import { useMemo, useState } from 'react';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { EmptyState } from '../primitives/EmptyState';
import { JsonBlock } from '../primitives/JsonBlock';
import { MetricTile } from '../primitives/MetricTile';
import { Toolbar } from '../primitives/Toolbar';

type ValidationItem = {
  id: string;
  label: string;
  command: string;
  status: string;
};

type ContextEvidenceReport = {
  generatedAt: string;
  source?: string;
  sourceFixtures?: Record<string, string>;
  summary: {
    missingRequirementCount: number;
    partialRequirementCount: number;
    candidateCount: number;
    loadedCandidateCount: number;
    manifestSnapshotCount: number;
    runTraceEventCount: number;
  };
  validation?: ValidationItem[];
};

type RuntimeQuality = {
  profileCount?: number;
  pendingProposalCount?: number;
};

type RuntimeCounts = {
  recentCompleted?: number;
  recentFailed?: number;
};

type ValidationAction = {
  id: string;
  priority: 'now' | 'next' | 'watch';
  source?: string;
  title: string;
  detail: string;
  action: string;
};

type ValidationStatusFilter = 'all' | 'passing' | 'failing' | 'other';

function statusTone(status: string | undefined): 'good' | 'warn' | 'neutral' {
  if (status === 'pass' || status === 'passed' || status === 'ok' || status === 'completed') return 'good';
  if (status === 'fail' || status === 'failed' || status === 'missing' || status === 'warn') return 'warn';
  return 'neutral';
}

function actionTone(priority: ValidationAction['priority']): 'good' | 'warn' | 'neutral' {
  if (priority === 'now') return 'warn';
  if (priority === 'watch') return 'good';
  return 'neutral';
}

function validationSearchText(item: ValidationItem): string {
  return [item.id, item.label, item.command, item.status].join(' ').toLowerCase();
}

function matchesStatusFilter(item: ValidationItem, filter: ValidationStatusFilter): boolean {
  const tone = statusTone(item.status);
  if (filter === 'all') return true;
  if (filter === 'passing') return tone === 'good';
  if (filter === 'failing') return tone === 'warn';
  return tone === 'neutral';
}

function generatedAtLabel(generatedAt?: string): string {
  if (!generatedAt) return 'no-report';
  const timestamp = new Date(generatedAt);
  if (Number.isNaN(timestamp.getTime())) return 'invalid timestamp';
  return timestamp.toLocaleString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function freshnessTone(generatedAt?: string): 'good' | 'warn' | 'neutral' {
  if (!generatedAt) return 'warn';
  const timestamp = new Date(generatedAt).getTime();
  if (Number.isNaN(timestamp)) return 'warn';
  return Date.now() - timestamp > 24 * 60 * 60 * 1000 ? 'warn' : 'good';
}

export function ValidationWorkspace({
  offlineContextReport,
  validationActions,
  quality,
  counts,
}: {
  offlineContextReport: ContextEvidenceReport | null;
  validationActions: ValidationAction[];
  quality?: RuntimeQuality;
  counts?: RuntimeCounts;
}) {
  const [validationQuery, setValidationQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ValidationStatusFilter>('all');
  const validationItems = offlineContextReport?.validation ?? [];
  const failedItems = validationItems.filter(item => statusTone(item.status) === 'warn');
  const filteredValidationItems = useMemo(() => {
    const query = validationQuery.trim().toLowerCase();
    return validationItems
      .filter(item => matchesStatusFilter(item, statusFilter))
      .filter(item => !query || validationSearchText(item).includes(query))
      .sort((left, right) => (
        Number(statusTone(right.status) === 'warn') - Number(statusTone(left.status) === 'warn') ||
        left.id.localeCompare(right.id)
      ));
  }, [statusFilter, validationItems, validationQuery]);
  const fixtureCount = offlineContextReport?.sourceFixtures ? Object.keys(offlineContextReport.sourceFixtures).length : 0;

  return (
    <section id="validation" className="panel observerBand validationWorkspacePanel">
      <div className="panelHeader">
        <div>
          <p className="eyebrow">Validation</p>
          <h2>Commands, Fixtures & Gaps</h2>
        </div>
        <div className="headerBadgeStack">
          <Badge variant="route">{validationItems.length} offline checks</Badge>
          <Badge variant="route" tone={freshnessTone(offlineContextReport?.generatedAt)}>
            generated {generatedAtLabel(offlineContextReport?.generatedAt)}
          </Badge>
        </div>
      </div>

      <section className="grid contextStats validationStats">
        <MetricTile label="Offline Checks" value={validationItems.length} tone={failedItems.length ? 'warn' : 'good'} />
        <MetricTile label="Failed Checks" value={failedItems.length} tone={failedItems.length ? 'warn' : 'good'} />
        <MetricTile label="Fixture Sources" value={fixtureCount} />
        <MetricTile label="Missing Fixture Context" value={offlineContextReport?.summary.missingRequirementCount ?? '-'} tone={offlineContextReport?.summary.missingRequirementCount ? 'warn' : 'neutral'} />
        <MetricTile label="Quality Profiles" value={quality?.profileCount} />
        <MetricTile label="Pending Proposals" value={quality?.pendingProposalCount} />
        <MetricTile label="Recent Completed" value={counts?.recentCompleted} tone="good" />
        <MetricTile label="Recent Failed" value={counts?.recentFailed} tone={counts?.recentFailed ? 'warn' : 'neutral'} />
      </section>

      <section className="validationActionPanel">
        <div>
          <p className="eyebrow">Validation Action Queue</p>
          <h2>Next Verification Moves</h2>
        </div>
        <ul className="guidanceList">
          {validationActions.map(item => (
            <li key={item.id}>
              <Badge tone={actionTone(item.priority)}>{item.priority}</Badge>
              <strong>{item.title}</strong>
              <span>{item.detail}</span>
              <small>{item.action}</small>
            </li>
          ))}
          {failedItems.map(item => (
            <li key={`failed-${item.id}`}>
              <Badge tone="warn">{item.status}</Badge>
              <strong>{item.label || item.id}</strong>
              <span>{item.command}</span>
              <small>이 검증 실패를 먼저 재현한 뒤 report freshness를 갱신합니다.</small>
            </li>
          ))}
          {validationActions.length === 0 && failedItems.length === 0 ? <li>현재 즉시 처리할 validation action이 없습니다.</li> : null}
        </ul>
      </section>

      <Toolbar
        meta={(
          <span>
            <strong>{filteredValidationItems.length}</strong>/{validationItems.length} checks
          </span>
        )}
      >
        <label className="searchField">
          <span>Search Checks</span>
          <input
            value={validationQuery}
            onChange={event => setValidationQuery(event.target.value)}
            placeholder="command, label, status..."
          />
        </label>
        <label>
          <span>Status</span>
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as ValidationStatusFilter)}>
            <option value="all">All checks</option>
            <option value="failing">Failing</option>
            <option value="passing">Passing</option>
            <option value="other">Other</option>
          </select>
        </label>
        <Button
          variant="ghost"
          onClick={() => {
            setValidationQuery('');
            setStatusFilter('all');
          }}
        >
          Reset
        </Button>
      </Toolbar>

      <ul className="eventList denseList validationCheckList">
        {filteredValidationItems.map(item => (
          <li key={item.id}>
            <strong>
              <Badge tone={statusTone(item.status)}>{item.status}</Badge>
              {item.label || item.id}
            </strong>
            <span>{item.command}</span>
            <small>{item.id}</small>
          </li>
        ))}
        {validationItems.length === 0 ? (
          <li>
            <EmptyState title="Offline context evidence validation report가 없습니다.">
              fixture 검증 결과가 생성되면 command와 상태를 여기에서 비교할 수 있습니다.
            </EmptyState>
          </li>
        ) : null}
        {validationItems.length > 0 && filteredValidationItems.length === 0 ? (
          <li>
            <EmptyState title="검색/필터 조건에 맞는 validation check가 없습니다.">
              status filter를 초기화하거나 command, label, status 기준으로 다시 검색하세요.
            </EmptyState>
          </li>
        ) : null}
        {offlineContextReport ? (
          <li>
            <strong>Offline Context Evidence Fixture</strong>
            <span>
              missing {offlineContextReport.summary.missingRequirementCount} · candidates {offlineContextReport.summary.candidateCount} · loaded {offlineContextReport.summary.loadedCandidateCount}
            </span>
            <small>현재 runtime 상태가 아니라 smoke/fixture 검증 참고값입니다.</small>
          </li>
        ) : null}
      </ul>

      <details className="evidenceDetails">
        <summary>Offline Evidence Projection</summary>
        <JsonBlock value={{
          source: offlineContextReport?.source,
          generatedAt: offlineContextReport?.generatedAt,
          summary: offlineContextReport?.summary,
          sourceFixtures: offlineContextReport?.sourceFixtures,
          validation: offlineContextReport?.validation,
        }} />
      </details>
    </section>
  );
}
