import { SettingsPanel } from '../design-system/SettingsPanel';
import type { NextActionData, SourcePlanData } from '../mcp/toolTypes';

export function SourcePlanPanel({
  nextActions,
  sourcePlan,
}: {
  nextActions: NextActionData | null;
  sourcePlan: SourcePlanData | null;
}) {
  const plan = sourcePlan?.sourcePlan;
  const completion = nextActions?.completion?.summary;
  const firstAction = nextActions?.nextActions?.actions?.[0];
  const gateSummary = nextActions?.nextActions?.currentGateSummary ?? {};

  return (
    <SettingsPanel eyebrow="소스 계획" title="승인 필요">
      <div className="metric-row">
        <strong>{plan?.operationCount ?? 0}</strong>
        <span>작업</span>
        <strong>{plan?.acceptedPreviewCount ?? 0}</strong>
        <span>수락</span>
        <strong>{completion?.pendingCount ?? 0}</strong>
        <span>대기</span>
      </div>
      <div className="source-plan-summary">
        <article>
          <span>승인</span>
          <strong>{plan?.approvalStatus ?? '로드 안 됨'}</strong>
          <p>{plan?.readinessRecommendation ?? '준비도 추천이 로드되지 않았습니다.'}</p>
        </article>
        <article>
          <span>소스 적용 경계</span>
          <strong>{sourcePlan?.sourceApply.applied ? '적용됨' : '도구에서는 읽기 전용'}</strong>
          <p>
            적용 허용: {String(plan?.destructiveApplyAllowed ?? false)}
            {' · '}
            되돌리기 허용: {String(plan?.destructiveRevertAllowed ?? false)}
          </p>
        </article>
      </div>
      <div className="source-plan-gates" aria-label="현재 게이트 요약">
        {Object.entries(gateSummary)
          .slice(0, 6)
          .map(([key, value]) => (
            <span key={key}>
              {key}: <strong>{value}</strong>
            </span>
          ))}
        {Object.keys(gateSummary).length === 0 ? (
          <span>게이트 요약이 로드되지 않았습니다.</span>
        ) : null}
      </div>
      <div className="queue-list">
        {firstAction ? (
          <article>
            <strong>{firstAction.summary ?? firstAction.id}</strong>
            <span>
              {firstAction.owner ?? '알 수 없는 담당자'} · {firstAction.status ?? '알 수 없는 상태'}
            </span>
            <p>{firstAction.reason}</p>
            <CommandPreview title="허용 명령" commands={firstAction.allowedCommands ?? []} />
            <CommandPreview title="차단 명령" commands={firstAction.blockedCommands ?? []} />
          </article>
        ) : (
          <p className="empty-state">다음 작업이 로드되지 않았습니다.</p>
        )}
      </div>
      <p className="empty-state">
        소스 계획 점검은 읽기 전용으로 유지됩니다. 파괴적인 적용 컨트롤은 의도적으로 제공하지
        않습니다.
      </p>
    </SettingsPanel>
  );
}

function CommandPreview({ commands, title }: { commands: string[]; title: string }) {
  if (commands.length === 0) return null;
  return (
    <details className="command-preview">
      <summary>
        {title} · {commands.length}
      </summary>
      <code>{commands.slice(0, 3).join('\n')}</code>
    </details>
  );
}
