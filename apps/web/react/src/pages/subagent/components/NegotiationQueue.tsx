import type { NegotiationSessionDto } from '@/lib/chat-client/chat-session-contract';
import styles from '@/pages/subagent/subagent.module.css';

const KIND_LABEL: Record<string, string> = {
  permission_gate: '권한 조정',
  context_request: '컨텍스트 요청',
  agent_disagreement: '의견 불일치',
  scope_adjustment: '범위 조정',
  tool_policy_adjustment: '도구 정책',
  handoff_review: '핸드오프 검토',
};

const STANCE_LABEL: Record<string, string> = {
  approve: '동의',
  reject: '거절',
  request_context: '컨텍스트 필요',
  modify_scope: '범위 수정',
  defer: '보류',
};

const ACTION_LABEL: Record<string, string> = {
  promote_to_approval: '승인으로 진행',
  apply_scope_change: '범위 수정',
  request_context: '컨텍스트 요청',
  resume_without_approval: '바로 재개',
  reject_and_cancel: '중단',
};

export function NegotiationQueue({
  sessions,
  onResolve,
}: {
  sessions: NegotiationSessionDto[];
  onResolve?: (sessionId: string, approved: boolean) => void;
}) {
  const open = sessions
    .filter(session => session.status === 'open')
    .sort((a, b) => b.updatedAt - a.updatedAt);
  if (open.length === 0) return null;

  return (
    <div className={styles.negotiationQueue}>
      <div className={styles.scopeHeader}>
        <strong>조정 대기</strong>
        <span>권한, 범위, 컨텍스트에 대한 agent 의견을 검토합니다.</span>
      </div>
      {open.map(session => {
        const proposals = session.rounds.flatMap(round => round.proposals);
        return (
          <div key={session.id} className={styles.negotiationCard}>
            <div className={styles.negotiationMain}>
              <span>{KIND_LABEL[session.kind] ?? session.kind}</span>
              <strong>{session.title}</strong>
              <p>{session.summary}</p>
              <em>
                {ACTION_LABEL[session.recommendedAction] ?? session.recommendedAction} ·{' '}
                {session.decisionOwner}
              </em>
            </div>
            <div className={styles.negotiationProposals}>
              {proposals.slice(0, 6).map(proposal => (
                <div key={proposal.id} className={styles.negotiationProposal}>
                  <div>
                    <strong>{proposal.participantLabel}</strong>
                    <span data-stance={proposal.stance}>
                      {STANCE_LABEL[proposal.stance] ?? proposal.stance}
                    </span>
                  </div>
                  <p>{proposal.rationale}</p>
                  {(proposal.risks.length > 0 || proposal.requestedPermissions.length > 0) && (
                    <small>
                      {[...proposal.requestedPermissions, ...proposal.risks]
                        .slice(0, 4)
                        .join(' · ')}
                    </small>
                  )}
                </div>
              ))}
            </div>
            <div className={styles.negotiationActions}>
              <button
                type="button"
                onClick={() => onResolve?.(session.id, false)}
                disabled={!onResolve}
              >
                거절
              </button>
              <button
                type="button"
                onClick={() => onResolve?.(session.id, true)}
                disabled={!onResolve}
              >
                조정 수락
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
