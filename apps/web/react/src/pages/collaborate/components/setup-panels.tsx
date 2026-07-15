import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui';
import type {
  CollaborationDocumentView,
  CollaborationParticipantView,
  CollaborationRoomView,
} from '@/pages/collaborate/collaboration-view-model';
import styles from './setup-panels.module.css';

function statusLabel(status: CollaborationRoomView['status']): string {
  if (status === 'ready') return 'Ready';
  if (status === 'blocked') return 'Blocked';
  return 'Preparing';
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase())
      .join('') || 'U'
  );
}

function PanelShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className={styles.empty}>
      <Icon name="folder" size={22} />
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.metric}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function DocumentCard({ document }: { document: CollaborationDocumentView }) {
  return (
    <article className={styles.docCard}>
      <div className={styles.row}>
        <span className={styles.docIcon}>
          <Icon name="file" size={14} />
        </span>
        <div className={styles.docMain}>
          <div className={styles.title}>{document.title}</div>
          <div className={styles.subtle}>
            {document.workAreaLabel} · {document.source} · due {document.dueDate || 'unset'}
          </div>
        </div>
        <span className={styles.badge}>후보 {document.candidateCount}</span>
      </div>
      <div className={`${styles.metaRow} ${styles.topGap}`}>
        <span className={styles.muted}>미션 연결 {document.linkedMissionCount}건</span>
        <span className={styles.pill}>{document.active ? 'Active' : 'Reference'}</span>
      </div>
    </article>
  );
}

export function RoomListPanel({
  rooms,
  selectedRoomId,
  unloaded,
  onSelectRoom,
}: {
  rooms: CollaborationRoomView[];
  selectedRoomId?: string;
  unloaded: boolean;
  onSelectRoom: (roomId: string) => void;
}) {
  return (
    <PanelShell
      eyebrow="Room Directory"
      title="회의실 목록"
      description="워크스페이스 문서와 미션을 기준으로 파생한 협업 회의실입니다."
    >
      {rooms.length === 0 ? (
        <EmptyState
          title={unloaded ? '워크스페이스 로딩 중' : '회의실 후보 없음'}
          description={
            unloaded
              ? '프로젝트 스냅샷이 hydrate되면 회의실 후보가 표시됩니다.'
              : '활성 프로젝트에 연결된 work area, 문서, 미션이 필요합니다.'
          }
        />
      ) : (
        <div className={styles.stack}>
          {rooms.map(room => (
            <button
              key={room.id}
              type="button"
              className={`${styles.roomCard} ${room.id === selectedRoomId ? styles.roomCardActive : ''}`}
              onClick={() => onSelectRoom(room.id)}
              aria-pressed={room.id === selectedRoomId}
            >
              <div className={styles.roomTop}>
                <span className={styles.title}>{room.title}</span>
                <span className={styles.statusBadge} data-status={room.status}>
                  {statusLabel(room.status)}
                </span>
              </div>
              <p className={styles.muted}>{room.topic}</p>
              <div className={styles.progressTrack} aria-label={`readiness ${room.readiness}%`}>
                <div className={styles.progressBar} style={{ width: `${room.readiness}%` }} />
              </div>
              <div className={`${styles.metaRow} ${styles.topGap}`}>
                <span className={styles.subtle}>{room.workAreaLabel}</span>
                <span className={styles.subtle}>
                  문서 {room.documentCount} · 미션 {room.missionCount} · 참여{' '}
                  {room.participantCount}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function RoomDetailPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Room Detail"
      title="회의실 상세"
      description="회의 주제, 준비 상태, 아젠다, 연결된 문서와 미션을 확인합니다."
    >
      {!room ? (
        <EmptyState
          title="선택된 회의실 없음"
          description="왼쪽 목록에서 회의실 후보를 선택해 주세요."
        />
      ) : (
        <div className={styles.stack}>
          <div className={styles.metrics}>
            <Metric label="readiness" value={`${room.readiness}%`} />
            <Metric label="documents" value={room.documentCount} />
            <Metric label="missions" value={room.missionCount} />
          </div>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Topic</span>
            <p className={styles.muted}>{room.topic}</p>
          </div>
          <div className={styles.fieldCard}>
            <span className={styles.eyebrow}>Agenda</span>
            <div className={styles.stack}>
              {room.agendas.map((agenda, index) => (
                <div key={`${agenda}-${index}`} className={styles.checkRow}>
                  <span className={styles.row}>
                    <Icon name="list" size={14} />
                    <span className={styles.title}>
                      {index + 1}. {agenda}
                    </span>
                  </span>
                  <span className={styles.pill}>derived</span>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.grid}>
            {room.documents.slice(0, 4).map(document => (
              <DocumentCard key={document.id} document={document} />
            ))}
          </div>
        </div>
      )}
    </PanelShell>
  );
}

export function CreateRoomFormPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Create Room"
      title="새 회의실"
      description="현재 backend command가 준비되기 전까지는 workspace 기반 초안으로만 표시합니다."
    >
      <div className={styles.split}>
        <div className={styles.stack}>
          <label className={styles.fieldCard}>
            <span className={styles.eyebrow}>회의실 제목</span>
            <input
              className={styles.readonlyField}
              value={room?.title ?? ''}
              readOnly
              aria-label="회의실 제목"
            />
          </label>
          <label className={styles.fieldCard}>
            <span className={styles.eyebrow}>회의 주제</span>
            <textarea
              className={styles.readonlyField}
              value={room?.topic ?? ''}
              readOnly
              aria-label="회의 주제"
            />
          </label>
          <button className={styles.disabledAction} type="button" disabled>
            Room create command 필요
          </button>
        </div>
        <div className={styles.stack}>
          <Metric label="participants" value={room?.participantCount ?? 0} />
          <Metric label="documents" value={room?.documentCount ?? 0} />
          <Metric label="missions" value={room?.missionCount ?? 0} />
        </div>
      </div>
    </PanelShell>
  );
}

export function ActiveDocsPickerPanel({ documents }: { documents: CollaborationDocumentView[] }) {
  return (
    <PanelShell
      eyebrow="Active DOCS"
      title="연결 문서"
      description="활성 프로젝트 문서와 미션 추출 후보를 확인합니다."
    >
      {documents.length === 0 ? (
        <EmptyState
          title="연결 문서 없음"
          description="workspace snapshot에 활성 프로젝트 문서가 없습니다."
        />
      ) : (
        <div className={styles.stack}>
          {documents.map(document => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function SubmittedDocumentsPanel({ documents }: { documents: CollaborationDocumentView[] }) {
  const submitted = documents.filter(document => document.active || document.candidateCount > 0);
  return (
    <PanelShell
      eyebrow="Submitted Documents"
      title="제출 문서"
      description="회의 전 검토에 사용할 수 있는 문서 상태입니다."
    >
      {submitted.length === 0 ? (
        <EmptyState
          title="제출 문서 없음"
          description="후보 블록이 있거나 active 상태인 문서가 표시됩니다."
        />
      ) : (
        <div className={styles.stack}>
          {submitted.map(document => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function TeamReadinessPanel({
  participants,
}: {
  participants: CollaborationParticipantView[];
}) {
  return (
    <PanelShell
      eyebrow="Team Readiness"
      title="팀 참여 상태"
      description="현재 팀 멤버십을 기준으로 회의 참여 후보를 표시합니다."
    >
      {participants.length === 0 ? (
        <EmptyState title="참여 후보 없음" description="team membership context가 필요합니다." />
      ) : (
        <div className={styles.stack}>
          {participants.map(participant => (
            <article className={styles.participantCard} key={participant.id}>
              <span className={styles.avatar}>{initials(participant.name)}</span>
              <div className={styles.docMain}>
                <div className={styles.title}>{participant.name}</div>
                <div className={styles.subtle}>{participant.role}</div>
              </div>
              <span className={styles.pill}>
                {participant.status === 'ready' ? 'ready' : 'invited'}
              </span>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function MeetingMaterialsPanel({ room }: { room?: CollaborationRoomView }) {
  return (
    <PanelShell
      eyebrow="Meeting Materials"
      title="회의 자료"
      description="선택된 회의실에 연결된 문서와 미션 근거입니다."
    >
      {!room ? (
        <EmptyState title="자료 없음" description="회의실을 먼저 선택해 주세요." />
      ) : (
        <div className={styles.stack}>
          {room.documents.map(document => (
            <DocumentCard key={document.id} document={document} />
          ))}
          {room.missions.map(mission => (
            <article className={styles.missionCard} key={mission.id}>
              <div className={styles.row}>
                <Icon name="sparkles" size={15} />
                <div className={styles.docMain}>
                  <div className={styles.title}>{mission.title}</div>
                  <div className={styles.subtle}>
                    목표 {mission.completedGoalCount}/{mission.goalCount} · {mission.status}
                  </div>
                </div>
                <span className={styles.pill}>mission</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function StartChecklistPanel({ room }: { room?: CollaborationRoomView }) {
  const checks = [
    {
      label: '문서 연결',
      done: (room?.documentCount ?? 0) > 0,
      detail: `${room?.documentCount ?? 0}개 문서`,
    },
    {
      label: '미션 후보',
      done: (room?.missionCount ?? 0) > 0,
      detail: `${room?.missionCount ?? 0}개 미션`,
    },
    {
      label: '팀 참여',
      done: (room?.participantCount ?? 0) > 1,
      detail: `${room?.participantCount ?? 0}명`,
    },
    {
      label: '회의 시작 command',
      done: false,
      detail: 'backend contract 필요',
    },
  ];

  return (
    <PanelShell
      eyebrow="Start Checklist"
      title="시작 조건"
      description="실제 시작 command가 준비되기 전까지 readiness만 검증합니다."
    >
      <div className={styles.stack}>
        {checks.map(check => (
          <div className={styles.checkRow} key={check.label}>
            <span className={styles.row}>
              <Icon
                name={check.done ? 'check' : 'circle'}
                size={14}
                className={check.done ? styles.checkIcon : undefined}
              />
              <span className={styles.title}>{check.label}</span>
            </span>
            <span className={styles.subtle}>{check.detail}</span>
          </div>
        ))}
        <button className={styles.disabledAction} type="button" disabled>
          Room start command 필요
        </button>
      </div>
    </PanelShell>
  );
}
