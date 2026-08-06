import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { InvitationRoleDto, IssueInvitationRequestDto } from '@collab/app-admin/inbound';
import { useQueryClient } from '@tanstack/react-query';
import { httpJson } from '@/application/http/http-client.js';
import {
  bootstrapSetupQueryKey,
  bootstrapStatusQueryKey,
  useBootstrapSetupQuery,
  useBootstrapStatusQuery,
  type BootstrapOperationProgressDto,
  type BootstrapStatusDto,
  type SetupSchemaReviewDto,
  type SetupProgressDto,
} from '@/application/queries/use-bootstrap-query.js';
import {
  applyAuthSessionTransition,
  refreshAuthSessionContext,
  useSessionQuery,
  type AuthSessionDto,
} from '@/application/queries/use-session-query.js';
import { issueTeamInvitation } from '@/application/workflows/manage-team-invitations.js';
import { InvitationCodeEntry } from './InvitationCodeEntry.js';
import { StoragePanel } from '@/pages/preset/panels/storage/StoragePanel.js';
import styles from './startup-gate.module.css';

const SETUP_STEPS = [
  '저장소 연결',
  '스키마 검토',
  '팀과 프로젝트',
  '초대 멤버',
  '최종 검토',
] as const;

interface InitialInvitationDraft {
  readonly localId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly title: string;
  readonly role: InvitationRoleDto;
}

type InvitationIssueState = 'pending' | 'issuing' | 'issued' | 'failed';

interface InitialInvitationIssue {
  readonly draft: InitialInvitationDraft;
  readonly state: InvitationIssueState;
  readonly code: string;
}

interface SetupCompletionState {
  readonly recoveryCode: string;
  readonly invitationTeamId?: string;
  readonly invitations: readonly InitialInvitationIssue[];
  readonly sessionPublished: boolean;
  readonly issuing: boolean;
  readonly issueError?: string;
  readonly retryInvitations?: boolean;
  readonly dismissed?: boolean;
}

interface SetupCompletionHandoff {
  readonly result: BootstrapCompletionDto;
  readonly invitationDrafts: readonly InitialInvitationDraft[];
}

function withoutOneTimePlaintext(completion: SetupCompletionState): SetupCompletionState {
  return {
    ...completion,
    recoveryCode: '',
    invitations: completion.invitations.map(invitation => ({ ...invitation, code: '' })),
    issueError: undefined,
    dismissed: true,
  };
}

interface SchemaResourceRow {
  readonly name: string;
  readonly description: string;
}

const NOTION_SCHEMA_RESOURCES: readonly SchemaResourceRow[] = [
  { name: 'Collab Teams', description: '팀 기본 정보 데이터 소스' },
  { name: 'Collab Users', description: '사용자 디렉터리 데이터 소스' },
  { name: 'Collab Memberships', description: '팀 구성원과 역할 데이터 소스' },
  { name: 'Collab Projects', description: '프로젝트 디렉터리 데이터 소스' },
  { name: 'Collab Work Areas', description: '작업 영역 데이터 소스' },
  { name: 'Collab Documents', description: '프로젝트 문서 데이터 소스' },
];

const OBSIDIAN_SCHEMA_RESOURCES: readonly SchemaResourceRow[] = [
  { name: 'teams.collab.yaml', description: '팀 기본 정보' },
  { name: 'users.collab.yaml', description: '사용자 디렉터리' },
  { name: 'memberships.collab.yaml', description: '팀 구성원과 역할' },
  { name: 'projects.collab.yaml', description: '프로젝트 디렉터리' },
  { name: 'work-areas.collab.yaml', description: '작업 영역' },
  { name: 'personal-settings.collab.yaml', description: '사용자별 선택 상태' },
  { name: 'agents.collab.yaml', description: '에이전트와 워크플로 설정' },
  { name: 'collab/documents/', description: '프로젝트·작업 영역별 문서 트리' },
];

interface StartupGateProps {
  readonly renderAuthenticated: (
    session: Extract<AuthSessionDto, { readonly authenticated: true }>,
  ) => ReactNode;
  readonly renderDevelopmentLogin: () => ReactNode;
}

export function StartupGate({ renderAuthenticated, renderDevelopmentLogin }: StartupGateProps) {
  const queryClient = useQueryClient();
  const status = useBootstrapStatusQuery();
  const [completionHandoff, setCompletionHandoff] = useState<SetupCompletionHandoff>();
  const [completionDismissing, setCompletionDismissing] = useState(false);

  if (completionHandoff) {
    return (
      <SetupCompletionFlow
        handoff={completionHandoff}
        onDismiss={async () => {
          setCompletionDismissing(true);
          setCompletionHandoff(undefined);
          try {
            await queryClient.invalidateQueries({ queryKey: bootstrapStatusQueryKey });
          } finally {
            setCompletionDismissing(false);
          }
        }}
      />
    );
  }

  if (completionDismissing) {
    return (
      <StartupMessage
        title="워크스페이스를 여는 중..."
        description="일회용 평문은 이 브라우저 상태에서 제거했습니다."
        busy
        component="setup-completion"
      />
    );
  }

  if (status.isLoading) {
    return <StartupMessage title="시작 상태를 확인하는 중..." busy component="startup-status" />;
  }
  if (status.isError || !status.data) {
    return (
      <StartupMessage
        title="시작 상태를 확인하지 못했습니다"
        description="서버의 시작 상태를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."
        actionLabel="다시 확인"
        onAction={() => void status.refetch()}
        tone="danger"
        component="storage-error-state"
      />
    );
  }

  return (
    <SessionGate
      status={status.data}
      renderAuthenticated={renderAuthenticated}
      renderDevelopmentLogin={renderDevelopmentLogin}
      onSetupComplete={setCompletionHandoff}
    />
  );
}

function SessionGate({
  status,
  renderAuthenticated,
  renderDevelopmentLogin,
  onSetupComplete,
}: StartupGateProps & {
  readonly status: BootstrapStatusDto;
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const session = useSessionQuery();
  const queryClient = useQueryClient();
  const refreshInvitationSession = useCallback(async (): Promise<boolean> => {
    try {
      const freshSession = await refreshAuthSessionContext(queryClient);
      return freshSession.authenticated;
    } catch {
      return false;
    }
  }, [queryClient]);

  if (session.isLoading) {
    return <StartupMessage title="세션을 확인하는 중..." busy component="session-status" />;
  }
  if (session.isError) {
    return (
      <StartupMessage
        title="세션을 확인하지 못했습니다"
        description="현재 세션을 확인하지 못했습니다. 잠시 후 다시 확인해 주세요."
        actionLabel="다시 확인"
        onAction={() => void session.refetch()}
        tone="danger"
        component="session-error-state"
      />
    );
  }
  if (session.data?.authenticated && status.state === 'ready') {
    return renderAuthenticated(session.data);
  }

  if (session.data?.authenticated && status.state === 'storage-error') {
    return (
      <StorageRecoveryState
        canManageStorage={session.data.capabilities.system.includes('storage:manage')}
        onRetry={() => void queryClient.invalidateQueries({ queryKey: bootstrapStatusQueryKey })}
      />
    );
  }

  return (
    <PublicStart
      status={status}
      renderDevelopmentLogin={renderDevelopmentLogin}
      authenticated={session.data?.authenticated === true}
      onInvitationSessionTransition={refreshInvitationSession}
      onSetupComplete={onSetupComplete}
    />
  );
}

function PublicStart({
  status,
  renderDevelopmentLogin,
  authenticated,
  onInvitationSessionTransition,
  onSetupComplete,
}: {
  readonly status: BootstrapStatusDto;
  readonly renderDevelopmentLogin: () => ReactNode;
  readonly authenticated: boolean;
  readonly onInvitationSessionTransition: () => Promise<boolean>;
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const [started, setStarted] = useState(false);
  const welcomeHeadingRef = useRef<HTMLHeadingElement>(null);
  const welcomeActionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!started) welcomeHeadingRef.current?.focus();
  }, [started]);

  function moveWelcomeFocus(event: KeyboardEvent<HTMLHeadingElement>) {
    if (event.key !== 'Tab' || event.shiftKey) return;
    event.preventDefault();
    welcomeActionRef.current?.focus();
  }

  if (!started) {
    return (
      <main className={styles.canvas} data-component="onboarding-welcome" data-state="idle">
        <section className={styles.welcome} aria-labelledby="welcome-title">
          <Brand />
          <div className={styles.hero}>
            <p className={styles.eyebrow}>COLLABORATIVE WORKSPACE</p>
            <h1
              id="welcome-title"
              ref={welcomeHeadingRef}
              tabIndex={0}
              onKeyDown={moveWelcomeFocus}
            >
              팀의 지식과 프로젝트를 한곳에서 시작하세요.
            </h1>
            <p className={styles.lead}>
              안전하게 저장소를 연결하고, 등록된 팀 멤버와 실제 워크스페이스를 이어갑니다.
            </p>
          </div>
          <div className={styles.featureList} aria-label="시작 과정">
            <span>01 저장소 연결</span>
            <span>02 팀과 프로젝트 설정</span>
            <span>03 초대 코드로 참여</span>
          </div>
          <button
            ref={welcomeActionRef}
            className={styles.primaryButton}
            data-slot="welcome-primary-action"
            type="button"
            onClick={() => setStarted(true)}
          >
            시작하기
          </button>
        </section>
      </main>
    );
  }

  if (status.state === 'uninitialized') return <SetupUnlock onSetupComplete={onSetupComplete} />;
  if (status.state === 'configuring') return <ResumeSetup onSetupComplete={onSetupComplete} />;
  if (status.state === 'storage-error') {
    return (
      <StorageRecoveryState
        canManageStorage={false}
        onRetry={() => setStarted(false)}
        description={
          authenticated
            ? '현재 세션에는 저장소 복구 권한이 없습니다. 저장소 관리자에게 상태 확인을 요청해 주세요.'
            : '관리자에게 저장소 상태 확인을 요청해 주세요.'
        }
      />
    );
  }
  if (status.accessMode === 'dev-picker') return renderDevelopmentLogin();

  return <InvitationCodeEntry onSessionTransition={onInvitationSessionTransition} />;
}

function SetupUnlock({
  onSetupComplete,
}: {
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const [progress, setProgress] = useState<SetupProgressDto>();

  if (progress) return <StorageSetup progress={progress} onSetupComplete={onSetupComplete} />;

  return (
    <StartupShell
      step="보호된 초기 설정"
      title="관리자 설정을 잠금 해제합니다"
      description="서버 운영자가 전달한 일회성 부트스트랩 코드를 입력하세요. 코드는 저장하거나 다시 표시하지 않습니다."
      component="setup-unlock-route"
      state="idle"
    >
      <SetupUnlockForm onUnlocked={setProgress} />
    </StartupShell>
  );
}

function SetupUnlockForm({
  onUnlocked,
}: {
  readonly onUnlocked: (progress: SetupProgressDto) => void;
}) {
  const queryClient = useQueryClient();
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const [token, setToken] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    const submittedToken = token;
    if (!submittedToken || pending) return;
    setPending(true);
    setError('');
    try {
      const next = await httpJson<SetupProgressDto>('/bootstrap/unlock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bootstrapToken: submittedToken }),
        cache: 'no-store',
        errorMessage: '초기 설정 권한을 확인하지 못했습니다.',
      });
      queryClient.setQueryData(bootstrapSetupQueryKey, next);
      await queryClient.invalidateQueries({ queryKey: bootstrapStatusQueryKey });
      onUnlocked(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '초기 설정 권한을 확인하지 못했습니다.');
    } finally {
      setToken('');
      setPending(false);
    }
  }

  return (
    <div
      className={styles.unlockForm}
      data-component="setup-unlock-form"
      data-state={pending ? 'pending' : error ? 'retryable-error' : 'idle'}
    >
      <label className={styles.field} htmlFor={inputId}>
        <span>부트스트랩 코드</span>
        <input
          id={inputId}
          data-slot="token-field"
          data-visual-sensitive="true"
          type="password"
          value={token}
          autoComplete="off"
          disabled={pending}
          aria-invalid={Boolean(error)}
          aria-describedby={`${helpId}${error ? ` ${errorId}` : ''}`}
          onChange={event => setToken(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') void submit();
          }}
        />
      </label>
      <p id={helpId} className={styles.fieldHelp} data-slot="field-help">
        일회성 코드는 요청 직후 입력 상태에서 제거되며 브라우저에 저장되지 않습니다.
      </p>
      {error && <SetupError id={errorId}>{error}</SetupError>}
      <button
        className={styles.primaryButton}
        type="button"
        disabled={!token || pending}
        onClick={() => void submit()}
        data-slot="primary-action"
      >
        {pending ? '확인 중...' : '설정 계속하기'}
      </button>
      {pending && (
        <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
          초기 설정 권한을 확인하고 있습니다.
        </p>
      )}
    </div>
  );
}

function ResumeSetup({
  onSetupComplete,
}: {
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const setup = useBootstrapSetupQuery(true);

  if (setup.isLoading)
    return <StartupMessage title="진행 중인 설정을 확인하는 중..." busy component="setup-resume" />;
  if (setup.data) return <StorageSetup progress={setup.data} onSetupComplete={onSetupComplete} />;
  return <ExpiredSetupRecovery onSetupComplete={onSetupComplete} />;
}

function ExpiredSetupRecovery({
  onSetupComplete,
}: {
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const [progress, setProgress] = useState<SetupProgressDto>();
  if (progress) return <StorageSetup progress={progress} onSetupComplete={onSetupComplete} />;
  return (
    <StartupShell
      step="초기 설정 복구"
      title="설정 세션이 만료되었습니다"
      description="외부 저장소 작업은 되돌리지 않았습니다. 새 일회성 부트스트랩 코드로 서버 상태를 확인하고 안전하게 재개하세요."
      component="setup-recovery-state"
      state="retryable-error"
    >
      <strong className={styles.stateBadge} data-slot="severity">
        다시 인증 필요
      </strong>
      <p className={styles.notice} data-slot="correlation-reference">
        요청 추적 정보는 보호된 서버 기록에서 확인할 수 있습니다.
      </p>
      <div data-slot="retry-action">
        <SetupUnlockForm onUnlocked={setProgress} />
      </div>
    </StartupShell>
  );
}

function StorageRecoveryState({
  canManageStorage,
  onRetry,
  description = '저장소 상태가 복구 가능한 오류를 보고했습니다. 세션과 프로젝트 권한은 유지됩니다.',
}: {
  readonly canManageStorage: boolean;
  readonly onRetry: () => void;
  readonly description?: string;
}) {
  return (
    <StartupShell
      step="저장소 복구"
      title="연결된 저장소를 다시 확인해 주세요"
      description={description}
      component="setup-recovery-state"
      state="retryable-error"
    >
      <strong className={styles.stateBadge} data-slot="severity">
        복구 가능
      </strong>
      <p className={styles.notice} data-slot="correlation-reference">
        요청 추적 정보는 보호된 서버 진단에서만 확인할 수 있습니다.
      </p>
      {canManageStorage ? (
        <div className={styles.protectedRecovery} data-slot="protected-action">
          <StoragePanel />
        </div>
      ) : (
        <button
          className={styles.primaryButton}
          type="button"
          data-slot="retry-action"
          onClick={onRetry}
        >
          시작 상태 다시 확인
        </button>
      )}
    </StartupShell>
  );
}

function StorageSetup({
  progress,
  onSetupComplete,
}: {
  readonly progress: SetupProgressDto;
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const [provider, setProvider] = useState<'notion' | 'obsidian'>(
    progress.storage.provider ?? 'notion',
  );
  const queryClient = useQueryClient();
  const [credential, setCredential] = useState('');
  const [endpointOrigin, setEndpointOrigin] = useState('https://127.0.0.1:27124');
  const [resourceId, setResourceId] = useState('');
  const [storage, setStorage] = useState<StorageAdministrationDto>();
  const [schemaReviewOpened, setSchemaReviewOpened] = useState(
    progress.storage.phase === 'schema-review',
  );
  const [schemaConfirmed, setSchemaConfirmed] = useState(
    progress.route !== 'storage' || progress.storage.provision === 'succeeded',
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [secretVisible, setSecretVisible] = useState(false);
  const resourceIdFieldId = useId();
  const endpointFieldId = useId();
  const credentialFieldId = useId();
  const errorId = useId();

  async function testStorage() {
    if (!credential || !resourceId || pending) return;
    const submittedCredential = credential;
    setPending(true);
    setError('');
    try {
      const saved = await httpJson<StorageAdministrationDto>('/bootstrap/storage/test', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          provider,
          credential: submittedCredential,
          ...(provider === 'notion'
            ? { resourceKind: 'notion-parent', resourceId }
            : {
                endpointOrigin,
                resourceKind: 'obsidian-vault',
                resourceId,
              }),
        }),
        cache: 'no-store',
        errorMessage: '저장소 연결을 확인하지 못했습니다.',
      });
      setStorage(saved);
      setResourceId('');
      if (provider === 'obsidian') setEndpointOrigin('');
      await queryClient.invalidateQueries({ queryKey: bootstrapSetupQueryKey });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '저장소 연결을 확인하지 못했습니다.');
    } finally {
      setCredential('');
      setPending(false);
    }
  }

  if ((storage || progress.storage.configured) && schemaReviewOpened && !schemaConfirmed) {
    return (
      <SchemaReview
        provider={storage?.provider ?? progress.storage.provider ?? provider}
        schema={progress.schema}
        onConfirm={() => setSchemaConfirmed(true)}
      />
    );
  }

  if (progress.storage.configured || schemaConfirmed) {
    return (
      <TeamSetup
        provider={storage?.provider ?? progress.storage.provider ?? provider}
        initialOperation={progress.operation}
        onSetupComplete={onSetupComplete}
      />
    );
  }

  return (
    <StartupShell
      step="1 / 5 · 프로젝트 저장소"
      title="팀이 사용할 저장소를 선택하세요"
      description="연결 정보는 서버의 보호된 설정 경로로만 전달됩니다. 브라우저에는 자격증명을 보관하지 않습니다."
      component="storage-provider-choice"
      state={
        pending
          ? 'pending'
          : error
            ? 'retryable-error'
            : storage || progress.storage.phase === 'credential-entry'
              ? 'success'
              : 'idle'
      }
      setupStep={1}
    >
      <div
        className={styles.providerGrid}
        role="radiogroup"
        aria-label="저장소 제공자"
        data-slot="provider-list"
      >
        <button
          className={styles.provider}
          data-selected={provider === 'notion'}
          data-slot="provider-option"
          type="button"
          role="radio"
          aria-checked={provider === 'notion'}
          onClick={() => setProvider('notion')}
        >
          <strong data-slot="provider-name">Notion</strong>
          <span data-slot="provider-state">데이터 소스와 문서 워크스페이스를 연결합니다.</span>
          {provider === 'notion' && (
            <small data-slot="provider-details">명시적으로 확인한 상위 페이지를 사용합니다.</small>
          )}
        </button>
        <button
          className={styles.provider}
          data-selected={provider === 'obsidian'}
          data-slot="provider-option"
          type="button"
          role="radio"
          aria-checked={provider === 'obsidian'}
          aria-disabled="true"
          disabled
        >
          <strong data-slot="provider-name">Obsidian</strong>
          <span data-slot="provider-state">
            원자적 신규 파일 생성 계약을 확인한 뒤 활성화됩니다.
          </span>
        </button>
      </div>
      {provider === 'obsidian' && (
        <p className={styles.notice} role="status">
          신규 파일을 덮어쓰지 않도록, 현재 버전에서는 미리 준비된 스캐폴드만 연결할 수 있습니다.
        </p>
      )}
      <div
        className={styles.connectionForm}
        data-component="credential-connection-form"
        data-state={pending ? 'pending' : error ? 'retryable-error' : storage ? 'success' : 'idle'}
      >
        {provider === 'notion' ? (
          <>
            <p className={styles.notice}>
              선택한 페이지 바로 아래에 Collab 팀 데이터 소스와 문서 데이터베이스를 준비합니다.
              임의의 첫 페이지는 선택하지 않습니다.
            </p>
            <label
              className={styles.field}
              htmlFor={resourceIdFieldId}
              data-slot="endpoint-field-group"
            >
              <span>명시적으로 확인한 Notion 페이지 ID</span>
              <input
                value={resourceId}
                id={resourceIdFieldId}
                data-slot="endpoint-field"
                data-visual-sensitive="true"
                disabled={pending}
                autoComplete="off"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={event => setResourceId(event.target.value)}
              />
            </label>
          </>
        ) : (
          <>
            <label className={styles.field} htmlFor={endpointFieldId}>
              <span>Local REST API 주소</span>
              <input
                type="url"
                id={endpointFieldId}
                data-slot="endpoint-field"
                data-visual-sensitive="true"
                value={endpointOrigin}
                disabled={pending}
                autoComplete="url"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={event => setEndpointOrigin(event.target.value)}
              />
            </label>
            <label className={styles.field} htmlFor={resourceIdFieldId}>
              <span>Vault 식별자</span>
              <input
                value={resourceId}
                id={resourceIdFieldId}
                data-slot="resource-id-field"
                data-visual-sensitive="true"
                disabled={pending}
                autoComplete="off"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={event => setResourceId(event.target.value)}
              />
            </label>
          </>
        )}
        <div className={styles.secretField}>
          <label className={styles.field} htmlFor={credentialFieldId}>
            <span>{provider === 'notion' ? 'Notion 통합 토큰' : 'Local REST API 키'}</span>
            <input
              type={secretVisible ? 'text' : 'password'}
              id={credentialFieldId}
              data-slot="secret-field"
              data-visual-sensitive="true"
              value={credential}
              disabled={pending || Boolean(storage)}
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              onChange={event => setCredential(event.target.value)}
            />
          </label>
          <button
            className={styles.inlineButton}
            type="button"
            data-slot="secret-visibility"
            disabled={pending || Boolean(storage)}
            aria-pressed={secretVisible}
            onClick={() => setSecretVisible(value => !value)}
          >
            {secretVisible ? '비밀 값 숨기기' : '비밀 값 표시'}
          </button>
        </div>
        {error && <SetupError id={errorId}>{error}</SetupError>}
        {storage ? (
          <>
            <p className={styles.successNotice} role="status" data-slot="test-status">
              보호된 연결 테스트가 완료됐습니다. 비밀 값은 입력 상태에서 제거됐습니다.
            </p>
            <button
              className={styles.primaryButton}
              type="button"
              onClick={() => setSchemaReviewOpened(true)}
              data-slot="test-action"
            >
              스키마 검토 계속
            </button>
          </>
        ) : (
          <button
            className={styles.primaryButton}
            type="button"
            disabled={!credential || !resourceId || pending}
            onClick={() => void testStorage()}
            data-slot="test-action"
          >
            {pending ? '연결 확인 중...' : '연결 테스트 후 안전하게 저장'}
          </button>
        )}
        {pending && (
          <p className={styles.srStatus} role="status" aria-live="polite" data-slot="test-status">
            저장소 연결을 확인하고 있습니다.
          </p>
        )}
      </div>
    </StartupShell>
  );
}

function SchemaReview({
  provider,
  schema,
  onConfirm,
}: {
  readonly provider: 'notion' | 'obsidian';
  readonly schema?: SetupSchemaReviewDto;
  readonly onConfirm: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const confirmationId = useId();
  const helpId = useId();
  const resources = provider === 'notion' ? NOTION_SCHEMA_RESOURCES : OBSIDIAN_SCHEMA_RESOURCES;
  const terminalConflict = schema?.state === 'terminal-conflict';
  const projectedResources = schema
    ? schema.resources.map(resource => ({
        name: schemaResourceName(resource.kind),
        description: schemaResourceStateDescription(resource.state),
        state: resource.state,
      }))
    : resources.map(resource => ({ ...resource, state: 'review-required' as const }));

  return (
    <StartupShell
      step="2 / 5 · 스키마 검토"
      title="표준 저장소 구조를 확인하세요"
      description="보호된 연결 테스트가 성공했습니다. 아래는 현재 저장소의 실제 상태가 아니라, 다음 단계에서 서버가 검증하고 비파괴적으로 조정할 표준 범위입니다."
      component="schema-review-panel"
      state={terminalConflict ? 'terminal-error' : 'success'}
      setupStep={2}
    >
      <p
        className={terminalConflict ? styles.error : styles.successNotice}
        role="status"
        aria-live="polite"
        data-slot="status"
      >
        {terminalConflict
          ? '비파괴적으로 자동 조정할 수 없는 스키마 충돌이 확인됐습니다.'
          : `${provider === 'notion' ? 'Notion' : 'Obsidian'} 자격증명과 명시적 상위 리소스가 확인됐습니다.`}
      </p>
      <ul className={styles.resourceList} data-slot="resource-list">
        {projectedResources.map(resource => (
          <li
            key={resource.name}
            className={styles.resourceRow}
            data-slot="resource-row"
            data-state={resource.state}
          >
            <span>
              <strong>{resource.name}</strong>
              <small>{resource.description}</small>
            </span>
            <span className={styles.stateBadge} data-slot="resource-state">
              {schemaResourceStateLabel(resource.state)}
            </span>
          </li>
        ))}
      </ul>
      <label className={styles.confirmationControl} htmlFor={confirmationId}>
        <input
          id={confirmationId}
          type="checkbox"
          checked={confirmed}
          disabled={terminalConflict}
          aria-describedby={helpId}
          onChange={event => setConfirmed(event.target.checked)}
        />
        <span>
          {terminalConflict
            ? '충돌한 리소스를 외부 저장소에서 확인한 뒤 새 설정 세션으로 다시 검토합니다.'
            : '표준 리소스만 추가·조정하고, 알 수 없는 스키마는 덮어쓰지 않도록 서버가 검증함을 확인합니다.'}
        </span>
      </label>
      <p id={helpId} className={styles.fieldHelp}>
        이 확인은 표시 단계이며 스키마 판정 권한을 브라우저에 주지 않습니다.
      </p>
      <button
        className={styles.primaryButton}
        type="button"
        disabled={!confirmed || terminalConflict}
        onClick={onConfirm}
        data-slot="confirm-action"
      >
        {terminalConflict ? '스키마 충돌 해결 필요' : '확인했습니다 · 팀 설정 계속'}
      </button>
      {schema?.correlationId && (
        <p className={styles.fieldHelp} data-slot="correlation-reference">
          상관관계 ID: {schema.correlationId}
        </p>
      )}
    </StartupShell>
  );
}

function schemaResourceName(kind: SetupSchemaReviewDto['resources'][number]['kind']): string {
  if (kind === 'team-directory') return '팀 디렉터리';
  if (kind === 'project-workspace') return '프로젝트 워크스페이스';
  return '문서 저장소';
}

function schemaResourceStateDescription(
  state: SetupSchemaReviewDto['resources'][number]['state'],
): string {
  if (state === 'compatible') return '현재 계약과 호환됩니다.';
  if (state === 'missing') return '비파괴적으로 추가할 수 있습니다.';
  return '속성 형식 충돌로 자동 변경하지 않습니다.';
}

function schemaResourceStateLabel(
  state: SetupSchemaReviewDto['resources'][number]['state'] | 'review-required',
): string {
  if (state === 'compatible') return '호환';
  if (state === 'missing') return '추가 필요';
  if (state === 'conflict') return '충돌';
  return '서버 검증 예정';
}

function SetupCompletionFlow({
  handoff,
  onDismiss,
}: {
  readonly handoff: SetupCompletionHandoff;
  readonly onDismiss: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const initialStateRef = useRef<SetupCompletionState>({
    recoveryCode: handoff.result.recoveryCode,
    invitationTeamId: teamInvitationAuthority(handoff.result.session),
    invitations: handoff.invitationDrafts.map(draft => ({
      draft,
      state: 'pending',
      code: '',
    })),
    sessionPublished: false,
    issuing: false,
  });
  const [completion, setCompletion] = useState(initialStateRef.current);
  const [copyStatus, setCopyStatus] = useState('');
  const completionRef = useRef<SetupCompletionState | undefined>(initialStateRef.current);
  const mountedRef = useRef(true);
  const startedRef = useRef(false);
  const startCompletionRef = useRef<() => Promise<void>>(async () => {});
  startCompletionRef.current = publishSessionAndIssue;

  useEffect(() => {
    mountedRef.current = true;
    if (!startedRef.current) {
      startedRef.current = true;
      void startCompletionRef.current();
    }
    return () => {
      mountedRef.current = false;
      initialStateRef.current = withoutOneTimePlaintext(
        completionRef.current ?? initialStateRef.current,
      );
      completionRef.current = undefined;
    };
  }, []);

  function publishCompletion(next: SetupCompletionState) {
    completionRef.current = next;
    if (mountedRef.current) setCompletion(next);
  }

  async function publishSessionAndIssue() {
    const current = completionRef.current;
    if (!current || current.sessionPublished) return;
    try {
      await applyAuthSessionTransition(queryClient, handoff.result.session);
    } catch {
      if (!mountedRef.current) return;
      publishCompletion({
        ...current,
        issueError:
          '초기 설정은 완료됐지만 새 세션을 안전하게 게시하지 못했습니다. 초대는 발급하지 않았습니다. 복구 코드를 보관한 뒤 세션 게시를 다시 시도해 주세요.',
      });
      return;
    }
    if (!mountedRef.current) return;
    const published = { ...current, sessionPublished: true, issueError: undefined };
    publishCompletion(published);
    await issueRemainingInvitations(published);
  }

  async function issueRemainingInvitations(start: SetupCompletionState) {
    if (start.invitations.every(invitation => invitation.state === 'issued')) return;
    const invitationTeamId = start.invitationTeamId;
    if (!invitationTeamId) {
      publishCompletion({
        ...start,
        retryInvitations: false,
        issueError:
          '초기 관리자 세션에서 팀 초대 관리 권한을 확인하지 못했습니다. 초대를 자동 발급하지 않았으며, 워크스페이스의 팀 관리에서 다시 확인해 주세요.',
      });
      return;
    }

    let next: SetupCompletionState = {
      ...start,
      issuing: true,
      retryInvitations: false,
    };
    publishCompletion(next);

    for (let index = 0; index < next.invitations.length; index += 1) {
      if (!mountedRef.current) return;
      if (next.invitations[index]?.state !== 'pending') continue;
      next = {
        ...next,
        invitations: next.invitations.map((invitation, candidateIndex) =>
          candidateIndex === index ? { ...invitation, state: 'issuing' } : invitation,
        ),
      };
      publishCompletion(next);
      const invitation = next.invitations[index];
      if (!invitation) continue;

      try {
        const issued = await issueTeamInvitation(
          invitationTeamId,
          invitationRequest(invitation.draft),
        );
        if (!mountedRef.current) return;
        next = {
          ...next,
          invitations: next.invitations.map((candidate, candidateIndex) =>
            candidateIndex === index
              ? { ...candidate, state: 'issued', code: issued.code }
              : candidate,
          ),
        };
        publishCompletion(next);
      } catch {
        if (!mountedRef.current) return;
        const invitations = next.invitations.map((candidate, candidateIndex) =>
          candidateIndex === index ? { ...candidate, state: 'failed' as const } : candidate,
        );
        next = {
          ...next,
          issuing: false,
          invitations,
          retryInvitations: invitations.some(invitation => invitation.state === 'pending'),
          issueError:
            '초대 하나의 발급 결과를 확인하지 못했습니다. 응답이 유실된 경우 실제 초대가 존재할 수 있으므로 이 실패 행은 이 화면에서 다시 보내지 않습니다. 팀 관리에서 현재 상태를 확인하고, 아직 시도하지 않은 대기 행만 계속할 수 있습니다.',
        };
        publishCompletion(next);
        return;
      }
    }

    const hasFailedInvitation = next.invitations.some(invitation => invitation.state === 'failed');
    publishCompletion({
      ...next,
      issuing: false,
      issueError: hasFailedInvitation ? next.issueError : undefined,
      retryInvitations: false,
    });
  }

  async function copyOneTimeValue(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(`${label}를 클립보드에 복사했습니다.`);
    } catch {
      setCopyStatus('복사하지 못했습니다. 코드를 선택해 직접 복사해 주세요.');
    }
  }

  async function dismiss() {
    if (!completion.sessionPublished) return;
    const scrubbed = withoutOneTimePlaintext(completion);
    initialStateRef.current = scrubbed;
    publishCompletion(scrubbed);
    completionRef.current = undefined;
    setCopyStatus('');
    await onDismiss();
  }

  const pendingInvitationCount = completion.invitations.filter(
    invitation => invitation.state === 'pending',
  ).length;

  return (
    <StartupShell
      step="5 / 5 · 일회용 코드"
      title="초기 설정이 완료되었습니다"
      description="관리자 복구 코드와 성공적으로 발급된 초대 코드를 함께 보관하세요. 이 화면을 떠나면 평문은 브라우저 상태에서 지워지며 다시 표시하지 않습니다."
      component="setup-completion"
      state={completion.issuing ? 'pending' : completion.issueError ? 'retryable-error' : 'success'}
      setupStep={5}
    >
      <div
        className={styles.codePanel}
        data-slot="setup-recovery-code"
        data-visual-sensitive="true"
      >
        <span className={styles.codeHeading}>
          <strong>관리자 복구 코드</strong>
          <span className={styles.stateBadge} data-state="success">
            일회 표시
          </span>
        </span>
        <code data-slot="code-value">{completion.recoveryCode}</code>
        <button
          className={styles.secondaryButton}
          type="button"
          data-slot="copy-action"
          onClick={() => void copyOneTimeValue('복구 코드', completion.recoveryCode)}
        >
          복구 코드 복사
        </button>
      </div>
      {completion.invitations.length > 0 && (
        <div
          className={styles.invitationCodeList}
          data-component="initial-invitation-code-list"
          data-slot="invitation-code-list"
          data-state={completion.issueError ? 'retryable-error' : 'success'}
        >
          <h2>초대 코드</h2>
          {completion.invitations.map(invitation => (
            <div
              key={invitation.draft.localId}
              className={styles.codePanel}
              data-slot="invitation-code-row"
              data-state={invitation.state}
              data-visual-sensitive="true"
            >
              <span className={styles.codeHeading}>
                <span>
                  <strong>{invitation.draft.displayName}</strong>
                  <small>{invitation.draft.prospectiveUserId}</small>
                </span>
                <span className={styles.stateBadge} data-slot="issue-state">
                  {invitationStateLabel(invitation.state)}
                </span>
              </span>
              {invitation.code && (
                <>
                  <code data-slot="code-value">{invitation.code}</code>
                  <button
                    className={styles.secondaryButton}
                    type="button"
                    data-slot="copy-action"
                    onClick={() =>
                      void copyOneTimeValue(
                        `${invitation.draft.displayName} 초대 코드`,
                        invitation.code,
                      )
                    }
                  >
                    초대 코드 복사
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
      {completion.issueError && (
        <div className={styles.error} role="alert" data-slot="error-summary">
          <strong>미해결 초대가 있습니다.</strong>
          <span>{completion.issueError}</span>
        </div>
      )}
      {copyStatus && (
        <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
          {copyStatus}
        </p>
      )}
      <div className={styles.actionRow}>
        {completion.issueError && !completion.sessionPublished && (
          <button
            className={styles.secondaryButton}
            type="button"
            onClick={() => void publishSessionAndIssue()}
            data-slot="retry-session-action"
          >
            세션 게시 다시 시도
          </button>
        )}
        {completion.issueError &&
          completion.sessionPublished &&
          completion.retryInvitations &&
          pendingInvitationCount > 0 && (
            <button
              className={styles.secondaryButton}
              type="button"
              disabled={completion.issuing}
              onClick={() => {
                const current = completionRef.current;
                if (current) void issueRemainingInvitations(current);
              }}
              data-slot="retry-action"
            >
              나머지 미시도 {pendingInvitationCount}행 계속
            </button>
          )}
        <button
          className={styles.primaryButton}
          type="button"
          disabled={!completion.sessionPublished || completion.issuing}
          onClick={() => void dismiss()}
          data-slot="dismiss-action"
        >
          {completion.issueError ? '코드를 보관하고 워크스페이스로' : '안전하게 보관했습니다'}
        </button>
      </div>
      {completion.issuing && (
        <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
          새 관리자 세션으로 초대 코드를 하나씩 발급하고 있습니다.
        </p>
      )}
    </StartupShell>
  );
}

function TeamSetup({
  provider,
  initialOperation,
  onSetupComplete,
}: {
  readonly provider: 'notion' | 'obsidian';
  readonly initialOperation?: BootstrapOperationProgressDto;
  readonly onSetupComplete: (handoff: SetupCompletionHandoff) => void;
}) {
  const queryClient = useQueryClient();
  const [administratorName, setAdministratorName] = useState(
    initialOperation?.summary.principalDisplayName ?? '',
  );
  const [teamName, setTeamName] = useState(initialOperation?.summary.teamName ?? '');
  const [teamHandle, setTeamHandle] = useState('');
  const [projectName, setProjectName] = useState(initialOperation?.summary.projectName ?? '');
  const [workArea, setWorkArea] = useState('planning');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [operation, setOperation] = useState<BootstrapOperationProgressDto | undefined>(
    initialOperation,
  );
  const [invitationDrafts, setInvitationDrafts] = useState<readonly InitialInvitationDraft[]>([]);
  const [invitationsAccepted, setInvitationsAccepted] = useState(false);
  const nextDraftId = useRef(0);
  const idempotencyKey = useRef(bootstrapIdempotencyKey());
  const administratorNameId = useId();
  const teamNameId = useId();
  const teamHandleId = useId();
  const projectNameId = useId();
  const workAreaId = useId();
  const errorId = useId();

  async function provision() {
    if (!administratorName || !teamName || !teamHandle || !projectName || !workArea || pending) {
      return;
    }
    setPending(true);
    setError('');
    try {
      const teamId = stableSlugId('team', teamHandle);
      const principalId = stableSlugId('user', `${teamHandle}-${administratorName}`);
      const projectId = stableSlugId('project', `${teamHandle}-${projectName}`);
      const next = await httpJson<BootstrapOperationProgressDto>('/bootstrap/team', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: idempotencyKey.current,
          principalId,
          principalDisplayName: administratorName,
          teamId,
          teamName,
          teamHandle,
          projectId,
          projectName,
          workAreaIds: [stableSlugId('area', workArea)],
        }),
        cache: 'no-store',
        errorMessage: '팀과 첫 프로젝트를 준비하지 못했습니다.',
      });
      setOperation(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '팀과 첫 프로젝트를 준비하지 못했습니다.');
    } finally {
      setPending(false);
    }
  }

  async function complete() {
    if (!operation || operation.state !== 'prepared' || pending) return;
    setPending(true);
    setError('');
    try {
      const result = await httpJson<BootstrapCompletionDto>('/bootstrap/complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId: operation.operationId,
          expectedRevision: operation.revision,
        }),
        cache: 'no-store',
        errorMessage: '초기 설정을 완료하지 못했습니다.',
      });
      onSetupComplete({ result, invitationDrafts });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '초기 설정을 완료하지 못했습니다.');
    } finally {
      setPending(false);
    }
  }

  async function resume() {
    if (!operation || operation.state !== 'failed' || !operation.failure?.retryable || pending) {
      return;
    }
    setPending(true);
    setError('');
    try {
      const next = await httpJson<BootstrapOperationProgressDto>('/bootstrap/team/resume', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationId: operation.operationId,
          expectedRevision: operation.revision,
        }),
        cache: 'no-store',
        errorMessage: '중단된 저장소 준비를 다시 시도하지 못했습니다.',
      });
      setOperation(next);
      await queryClient.invalidateQueries({ queryKey: bootstrapSetupQueryKey });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : '중단된 저장소 준비를 다시 시도하지 못했습니다.',
      );
    } finally {
      setPending(false);
    }
  }

  if (operation?.state === 'prepared' && !invitationsAccepted) {
    return (
      <InitialInvitationMembers
        drafts={invitationDrafts}
        createDraft={() => {
          nextDraftId.current += 1;
          return {
            localId: `initial-invitation-${nextDraftId.current}`,
            prospectiveUserId: '',
            displayName: '',
            title: '',
            role: 'member',
          };
        }}
        onChange={setInvitationDrafts}
        onAccept={drafts => {
          setInvitationDrafts(drafts);
          setInvitationsAccepted(true);
        }}
      />
    );
  }

  if (operation?.state === 'prepared') {
    return (
      <StartupShell
        step="5 / 5 · 검토"
        title="첫 워크스페이스를 열 준비가 됐습니다"
        description={`${provider === 'notion' ? 'Notion' : 'Obsidian'} 저장소와 팀 디렉터리 준비가 모두 확인되었습니다.`}
        component="setup-review"
        state={pending ? 'pending' : error ? 'retryable-error' : 'idle'}
        setupStep={5}
      >
        <div className={styles.reviewGrid} data-slot="team-summary">
          <strong>{teamName}</strong>
          <span>{administratorName} 님을 첫 소유자로 등록합니다.</span>
        </div>
        <div className={styles.reviewGrid} data-slot="project-summary">
          <strong>{projectName}</strong>
          <span>첫 프로젝트와 작업 영역 {workArea} 준비를 완료했습니다.</span>
        </div>
        <div className={styles.reviewGrid} data-slot="storage-summary">
          <strong>{provider === 'notion' ? 'Notion' : 'Obsidian'} 저장소</strong>
          <span>연결 테스트와 표준 스키마 범위 확인을 완료했습니다.</span>
        </div>
        <div className={styles.reviewGrid} data-slot="invitation-summary">
          <strong>초기 초대 {invitationDrafts.length}명</strong>
          <span>초기 설정을 완료해 일반 관리자 세션을 게시한 뒤, 초대를 하나씩 발급합니다.</span>
          <button
            className={styles.inlineButton}
            type="button"
            disabled={pending}
            onClick={() => setInvitationsAccepted(false)}
            data-slot="edit-invitations-action"
          >
            초대 목록 수정
          </button>
        </div>
        {error && <SetupError id={errorId}>{error}</SetupError>}
        <button
          className={styles.primaryButton}
          type="button"
          disabled={pending}
          onClick={() => void complete()}
          data-slot="complete-action"
        >
          {pending ? '완료하는 중...' : '설정 완료하고 워크스페이스 열기'}
        </button>
        {pending && (
          <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
            초기 설정을 완료하고 있습니다.
          </p>
        )}
      </StartupShell>
    );
  }

  if (operation?.state === 'failed') {
    return (
      <StartupShell
        step="3 / 5 · 복구"
        title="저장소 준비가 중단되었습니다"
        description={
          operation.failure?.reconciliationRequired
            ? '외부 저장소에 일부 변경이 남아 있을 수 있습니다. 같은 작업을 안전하게 재개하거나 관리자에게 상관관계 ID를 전달하세요.'
            : '완료된 단계는 다시 실행하지 않고 중단된 단계부터 재개할 수 있습니다.'
        }
        component="setup-recovery-state"
        state={
          pending ? 'pending' : operation.failure?.retryable ? 'retryable-error' : 'terminal-error'
        }
        setupStep={3}
      >
        <div
          className={styles.pendingPanel}
          data-slot="setup-recovery"
          data-visual-sensitive="true"
        >
          <strong>오류 코드: {operation.failure?.code ?? 'internal'}</strong>
          <span>상관관계 ID: {operation.failure?.correlationId ?? operation.operationId}</span>
        </div>
        {error && <SetupError id={errorId}>{error}</SetupError>}
        {operation.failure?.retryable ? (
          <>
            <button
              className={styles.primaryButton}
              type="button"
              disabled={pending}
              onClick={() => void resume()}
              data-slot="recover-action"
            >
              {pending ? '재개하는 중...' : '중단된 단계부터 다시 시도'}
            </button>
            {pending && (
              <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
                중단된 저장소 준비 단계를 재개하고 있습니다.
              </p>
            )}
          </>
        ) : (
          <p className={styles.notice} role="status">
            자동 재시도가 허용되지 않는 상태입니다. 외부 저장소의 생성 결과를 확인한 뒤 복구 절차를
            진행해 주세요.
          </p>
        )}
      </StartupShell>
    );
  }

  return (
    <StartupShell
      step="3 / 5 · 팀과 프로젝트"
      title="첫 관리자와 프로젝트를 등록하세요"
      description="이 관리자는 팀 소유자이자 최초 저장소 관리자가 됩니다. 저장소 권한은 설정 완료 시 서버에서 부여됩니다."
      component="team-project-form"
      state={pending ? 'pending' : error || operation?.failure ? 'retryable-error' : 'idle'}
      setupStep={3}
    >
      <div className={styles.fieldGroup} data-slot="administrator-fields">
        <label className={styles.field} htmlFor={administratorNameId}>
          <span>관리자 표시 이름</span>
          <input
            value={administratorName}
            id={administratorNameId}
            data-slot="administrator-name-field"
            disabled={pending}
            autoComplete="name"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={event => setAdministratorName(event.target.value)}
          />
        </label>
      </div>
      <div className={styles.fieldGroup} data-slot="team-fields">
        <label className={styles.field} htmlFor={teamNameId}>
          <span>팀 이름</span>
          <input
            value={teamName}
            id={teamNameId}
            data-slot="team-name-field"
            disabled={pending}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={event => setTeamName(event.target.value)}
          />
        </label>
        <label className={styles.field} htmlFor={teamHandleId}>
          <span>팀 핸들</span>
          <input
            value={teamHandle}
            id={teamHandleId}
            data-slot="team-handle-field"
            disabled={pending}
            placeholder="product-team"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={event => setTeamHandle(event.target.value)}
          />
        </label>
      </div>
      <div className={styles.fieldGroup} data-slot="project-fields">
        <label className={styles.field} htmlFor={projectNameId}>
          <span>첫 프로젝트 이름</span>
          <input
            value={projectName}
            id={projectNameId}
            data-slot="project-name-field"
            disabled={pending}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={event => setProjectName(event.target.value)}
          />
        </label>
        <label className={styles.field} htmlFor={workAreaId}>
          <span>첫 작업 영역</span>
          <input
            value={workArea}
            id={workAreaId}
            data-slot="work-area-field"
            disabled={pending}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={event => setWorkArea(event.target.value)}
          />
        </label>
      </div>
      {operation?.failure && (
        <SetupError id={errorId}>저장소 준비가 중단되었습니다. 복구 단계로 이동합니다.</SetupError>
      )}
      {error && <SetupError id={errorId}>{error}</SetupError>}
      <button
        className={styles.primaryButton}
        type="button"
        disabled={
          !administratorName || !teamName || !teamHandle || !projectName || !workArea || pending
        }
        onClick={() => void provision()}
        data-slot="primary-action"
      >
        {pending ? '저장소 준비 중...' : '팀과 프로젝트 준비'}
      </button>
      {pending && (
        <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
          팀과 프로젝트를 준비하고 있습니다.
        </p>
      )}
    </StartupShell>
  );
}

interface InvitationDraftErrors {
  readonly prospectiveUserId?: string;
  readonly displayName?: string;
}

function InitialInvitationMembers({
  drafts,
  createDraft,
  onChange,
  onAccept,
}: {
  readonly drafts: readonly InitialInvitationDraft[];
  readonly createDraft: () => InitialInvitationDraft;
  readonly onChange: (drafts: readonly InitialInvitationDraft[]) => void;
  readonly onAccept: (drafts: readonly InitialInvitationDraft[]) => void;
}) {
  const [showErrors, setShowErrors] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const idPrefix = useId().replace(/:/g, '');
  const errors = invitationDraftErrors(drafts);
  const hasErrors = errors.some(row => row.prospectiveUserId || row.displayName);

  useEffect(() => {
    if (showErrors && hasErrors) errorRef.current?.focus();
  }, [hasErrors, showErrors]);

  function fieldId(draft: InitialInvitationDraft, field: string) {
    return `${idPrefix}-${draft.localId}-${field}`;
  }

  function updateDraft(localId: string, patch: Partial<InitialInvitationDraft>) {
    onChange(drafts.map(draft => (draft.localId === localId ? { ...draft, ...patch } : draft)));
  }

  return (
    <StartupShell
      step="4 / 5 · 초기 초대"
      title="함께 시작할 멤버를 추가하세요"
      description="이 단계는 선택 사항입니다. 제출하지 않은 행은 이 컴포넌트의 메모리에만 머물며, 비밀 값이 아닙니다. 초대 코드는 초기 설정 완료 후 새 관리자 세션으로 발급됩니다."
      component="invitation-member-list"
      state={
        showErrors && hasErrors
          ? 'retryable-error'
          : drafts.length === 0
            ? 'empty'
            : hasErrors
              ? 'idle'
              : 'success'
      }
      setupStep={4}
    >
      {showErrors && hasErrors && (
        <div
          ref={errorRef}
          className={styles.error}
          role="alert"
          tabIndex={-1}
          data-slot="error-summary"
        >
          <strong>초대 행을 확인해 주세요.</strong>
          <ul className={styles.errorLinks}>
            {errors.flatMap((row, index) => {
              const draft = drafts[index];
              if (!draft) return [];
              return (
                [
                  row.prospectiveUserId
                    ? {
                        id: fieldId(draft, 'user-id'),
                        label: `${index + 1}번 행 사용자 ID: ${row.prospectiveUserId}`,
                      }
                    : undefined,
                  row.displayName
                    ? {
                        id: fieldId(draft, 'display-name'),
                        label: `${index + 1}번 행 표시 이름: ${row.displayName}`,
                      }
                    : undefined,
                ] as const
              )
                .filter((item): item is { readonly id: string; readonly label: string } =>
                  Boolean(item),
                )
                .map(item => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={event => {
                        event.preventDefault();
                        document.getElementById(item.id)?.focus();
                      }}
                    >
                      {item.label}
                    </a>
                  </li>
                ));
            })}
          </ul>
        </div>
      )}

      {drafts.length === 0 ? (
        <div className={styles.emptyState} data-slot="empty-state" data-state="empty">
          초기 초대 멤버가 없습니다. 초대 없이 검토를 계속해도 됩니다.
        </div>
      ) : (
        <div className={styles.memberList} data-slot="member-list">
          {drafts.map((draft, index) => {
            const rowErrors = errors[index] ?? {};
            const userIdErrorId = fieldId(draft, 'user-id-error');
            const displayNameErrorId = fieldId(draft, 'display-name-error');
            return (
              <fieldset
                key={draft.localId}
                className={styles.memberRow}
                data-slot="member-row"
                data-state={
                  showErrors && (rowErrors.prospectiveUserId || rowErrors.displayName)
                    ? 'retryable-error'
                    : 'idle'
                }
                data-visual-sensitive="true"
              >
                <legend>초대 멤버 {index + 1}</legend>
                <label className={styles.field} htmlFor={fieldId(draft, 'user-id')}>
                  <span>예정 사용자 ID</span>
                  <input
                    id={fieldId(draft, 'user-id')}
                    value={draft.prospectiveUserId}
                    autoComplete="off"
                    aria-invalid={showErrors && Boolean(rowErrors.prospectiveUserId)}
                    aria-describedby={
                      showErrors && rowErrors.prospectiveUserId ? userIdErrorId : undefined
                    }
                    onChange={event =>
                      updateDraft(draft.localId, { prospectiveUserId: event.target.value })
                    }
                    data-slot="prospective-user-id-field"
                    data-visual-sensitive="true"
                  />
                  {showErrors && rowErrors.prospectiveUserId && (
                    <small id={userIdErrorId} className={styles.fieldError}>
                      {rowErrors.prospectiveUserId}
                    </small>
                  )}
                </label>
                <label className={styles.field} htmlFor={fieldId(draft, 'display-name')}>
                  <span>표시 이름</span>
                  <input
                    id={fieldId(draft, 'display-name')}
                    value={draft.displayName}
                    autoComplete="name"
                    aria-invalid={showErrors && Boolean(rowErrors.displayName)}
                    aria-describedby={
                      showErrors && rowErrors.displayName ? displayNameErrorId : undefined
                    }
                    onChange={event =>
                      updateDraft(draft.localId, { displayName: event.target.value })
                    }
                    data-slot="display-name-field"
                    data-visual-sensitive="true"
                  />
                  {showErrors && rowErrors.displayName && (
                    <small id={displayNameErrorId} className={styles.fieldError}>
                      {rowErrors.displayName}
                    </small>
                  )}
                </label>
                <label className={styles.field} htmlFor={fieldId(draft, 'title')}>
                  <span>직함 (선택)</span>
                  <input
                    id={fieldId(draft, 'title')}
                    value={draft.title}
                    autoComplete="organization-title"
                    onChange={event => updateDraft(draft.localId, { title: event.target.value })}
                    data-slot="title-field"
                    data-visual-sensitive="true"
                  />
                </label>
                <label className={styles.field} htmlFor={fieldId(draft, 'role')}>
                  <span>역할</span>
                  <select
                    id={fieldId(draft, 'role')}
                    value={draft.role}
                    onChange={event =>
                      updateDraft(draft.localId, {
                        role: event.target.value as InvitationRoleDto,
                      })
                    }
                    data-slot="role-field"
                  >
                    <option value="member">멤버</option>
                    <option value="observer">옵저버</option>
                  </select>
                </label>
                <button
                  className={styles.inlineButton}
                  type="button"
                  onClick={() => {
                    onChange(drafts.filter(candidate => candidate.localId !== draft.localId));
                    queueMicrotask(() => addButtonRef.current?.focus());
                  }}
                  data-slot="remove-action"
                >
                  이 행 제거
                </button>
              </fieldset>
            );
          })}
        </div>
      )}

      <div className={styles.actionRow}>
        <button
          ref={addButtonRef}
          className={styles.secondaryButton}
          type="button"
          onClick={() => {
            const draft = createDraft();
            onChange([...drafts, draft]);
            queueMicrotask(() => document.getElementById(fieldId(draft, 'user-id'))?.focus());
          }}
          data-slot="add-action"
        >
          초대 멤버 추가
        </button>
        <button
          className={styles.primaryButton}
          type="button"
          onClick={() => {
            if (hasErrors) {
              setShowErrors(true);
              return;
            }
            onAccept(drafts.map(normalizeInvitationDraft));
          }}
          data-slot="primary-action"
        >
          {drafts.length === 0 ? '초대 없이 검토 계속' : `${drafts.length}명 초대를 검토에 포함`}
        </button>
      </div>
    </StartupShell>
  );
}

interface StorageAdministrationDto {
  readonly state: 'healthy' | 'degraded' | 'unavailable';
  readonly provider?: 'notion' | 'obsidian';
  readonly configured: boolean;
  readonly configurationRevision?: number;
  readonly resource?: {
    readonly kind: 'notion-parent' | 'notion-database' | 'obsidian-vault';
    readonly resourceId: string;
  };
  readonly credentialStored: boolean;
}

interface BootstrapCompletionDto {
  readonly session: Extract<AuthSessionDto, { readonly authenticated: true }>;
  readonly recoveryCode: string;
}

function bootstrapIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `bootstrap-${crypto.randomUUID()}`
    : `bootstrap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-local`;
}

function stableSlugId(prefix: string, value: string): string {
  const slug = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${prefix}-${slug || 'first'}`;
}

function invitationDraftErrors(
  drafts: readonly InitialInvitationDraft[],
): readonly InvitationDraftErrors[] {
  const counts = new Map<string, number>();
  for (const draft of drafts) {
    const userId = draft.prospectiveUserId.trim().toLocaleLowerCase();
    if (userId) counts.set(userId, (counts.get(userId) ?? 0) + 1);
  }
  return drafts.map(draft => {
    const userId = draft.prospectiveUserId.trim();
    return {
      prospectiveUserId: !userId
        ? '예정 사용자 ID를 입력해 주세요.'
        : (counts.get(userId.toLocaleLowerCase()) ?? 0) > 1
          ? '같은 사용자 ID를 두 번 초대할 수 없습니다.'
          : undefined,
      displayName: draft.displayName.trim() ? undefined : '표시 이름을 입력해 주세요.',
    };
  });
}

function normalizeInvitationDraft(draft: InitialInvitationDraft): InitialInvitationDraft {
  return {
    ...draft,
    prospectiveUserId: draft.prospectiveUserId.trim(),
    displayName: draft.displayName.trim(),
    title: draft.title.trim(),
  };
}

function invitationRequest(draft: InitialInvitationDraft): IssueInvitationRequestDto {
  return {
    prospectiveUserId: draft.prospectiveUserId,
    displayName: draft.displayName,
    title: draft.title || undefined,
    role: draft.role,
  };
}

function teamInvitationAuthority(
  session: Extract<AuthSessionDto, { readonly authenticated: true }>,
): string | undefined {
  return session.capabilities.teams.find(capability =>
    capability.values.includes('team:invitations:manage'),
  )?.teamId;
}

function invitationStateLabel(state: InvitationIssueState): string {
  switch (state) {
    case 'pending':
      return '대기';
    case 'issuing':
      return '발급 중';
    case 'issued':
      return '발급 완료';
    case 'failed':
      return '확인 필요';
  }
}

interface StartupMessageProps {
  readonly title: string;
  readonly description?: string;
  readonly busy?: boolean;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly tone?: 'neutral' | 'warning' | 'danger';
  readonly component?: string;
}

export function StartupMessage({
  title,
  description,
  busy = false,
  actionLabel,
  onAction,
  tone = 'neutral',
  component = 'startup-message',
}: StartupMessageProps) {
  return (
    <StartupShell
      step="Collab.AI"
      title={title}
      component={component}
      state={
        busy
          ? 'pending'
          : tone === 'danger'
            ? 'retryable-error'
            : tone === 'warning'
              ? 'terminal-error'
              : 'success'
      }
    >
      <div
        className={styles.status}
        data-tone={tone}
        data-slot="status"
        role={tone === 'danger' ? 'alert' : 'status'}
        aria-live={busy ? 'polite' : undefined}
      >
        {busy && <span className={styles.spinner} aria-hidden="true" />}
        <span>{busy ? '잠시만 기다려 주세요.' : description}</span>
      </div>
      {actionLabel && onAction && (
        <button
          className={styles.primaryButton}
          type="button"
          onClick={onAction}
          data-slot={component === 'storage-error-state' ? 'return-action' : 'primary-action'}
        >
          {actionLabel}
        </button>
      )}
    </StartupShell>
  );
}

function StartupShell({
  step,
  title,
  description,
  children,
  component = 'onboarding-step',
  state = 'idle',
  setupStep,
}: {
  readonly step: string;
  readonly title: string;
  readonly description?: string;
  readonly children?: ReactNode;
  readonly component?: string;
  readonly state?: string;
  readonly setupStep?: number;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [title]);

  return (
    <main className={styles.canvas} data-component="onboarding-shell" data-state={state}>
      <section
        className={styles.card}
        data-component={component}
        data-state={state}
        data-slot="route"
      >
        <Brand />
        {setupStep && <SetupStepper current={setupStep} />}
        <header className={styles.header}>
          <p className={styles.eyebrow}>{step}</p>
          <h1 ref={headingRef} tabIndex={-1} data-slot="heading">
            {title}
          </h1>
          {description && (
            <p className={styles.description} data-slot="description">
              {description}
            </p>
          )}
        </header>
        <div className={styles.content}>{children}</div>
      </section>
    </main>
  );
}

function SetupStepper({ current }: { readonly current: number }) {
  return (
    <nav className={styles.stepper} aria-label="초기 설정 진행" data-component="setup-stepper">
      <p className={styles.progressSummary} data-slot="progress-summary">
        {current} / {SETUP_STEPS.length} · {SETUP_STEPS[current - 1]}
      </p>
      <ol data-slot="step-list">
        {SETUP_STEPS.map((label, index) => {
          const stepNumber = index + 1;
          const state =
            stepNumber === current ? 'current' : stepNumber < current ? 'visited' : 'upcoming';
          return (
            <li
              key={label}
              data-slot={stepNumber === current ? 'current-step' : 'step'}
              data-state={state}
              aria-current={stepNumber === current ? 'step' : undefined}
            >
              <span aria-hidden="true">{stepNumber}</span>
              <small>{label}</small>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function SetupError({ id, children }: { readonly id?: string; readonly children: ReactNode }) {
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    errorRef.current?.focus();
  }, [children]);

  return (
    <p
      ref={errorRef}
      className={styles.error}
      id={id}
      role="alert"
      tabIndex={-1}
      data-slot="error-summary"
    >
      {children}
    </p>
  );
}

function Brand() {
  return (
    <div className={styles.brand} aria-label="Collab.AI">
      Collab<span>.AI</span>
    </div>
  );
}
