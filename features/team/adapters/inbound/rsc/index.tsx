import type { TeamDashboardReader } from '../../../application/ports/outbound/team-dashboard-reader.js';
import type { TeamNavigationReader } from '../../../application/ports/outbound/team-navigation-reader.js';
import type { StorageConfigReader } from '../../../application/ports/outbound/storage-config-reader.js';
import { ProjectList, SidebarCurrentUser, TeamMemberList, TeamNavigation } from '../react/index.js';
import { StorageSelector } from '../react/storage-selector.js';

const MEMBER_CLASS_NAMES = {
  list: 'rsc-team-dashboard__list',
  empty: 'rsc-team-dashboard__empty',
  root: 'rsc-team-dashboard__member',
  avatar: 'rsc-team-dashboard__avatar',
  body: 'rsc-team-dashboard__body',
  name: 'rsc-team-dashboard__name',
  title: 'rsc-team-dashboard__title',
  meta: 'rsc-team-dashboard__meta',
  roleBadge: 'rsc-team-dashboard__role',
  statList: 'rsc-team-dashboard__stats',
  statItem: 'rsc-team-dashboard__stat',
  statValue: 'rsc-team-dashboard__value',
  statLabel: 'rsc-team-dashboard__stat-label',
};

const PROJECT_CLASS_NAMES = {
  list: 'rsc-project-dashboard__list',
  empty: 'rsc-project-dashboard__empty',
  root: 'rsc-project-dashboard__project',
  colorBar: 'rsc-project-dashboard__color',
  body: 'rsc-project-dashboard__body',
  header: 'rsc-project-dashboard__header',
  name: 'rsc-project-dashboard__name',
  statusBadge: 'rsc-project-dashboard__status',
  description: 'rsc-project-dashboard__description',
  statList: 'rsc-project-dashboard__stats',
  statItem: 'rsc-project-dashboard__stat',
  statValue: 'rsc-project-dashboard__value',
  statLabel: 'rsc-project-dashboard__stat-label',
};

export interface TeamRscDependencies {
  dashboardReader: TeamDashboardReader;
  navigationReader: TeamNavigationReader;
  storageConfigReader?: StorageConfigReader;
  adminBaseUrl?: string;
  synchronizedAdminUrls?: string[];
}

export function createTeamRscComponents({
  dashboardReader,
  navigationReader,
  storageConfigReader,
  adminBaseUrl = '',
  synchronizedAdminUrls = [],
}: TeamRscDependencies) {
  async function TeamNavigationServer({
    activeTeamId,
  }: {
    activeTeamId?: string;
  }) {
    const data = await navigationReader.read(activeTeamId);
    return <TeamNavigation navigation={data} />;
  }

  async function TeamDashboardServer({ teamId }: { teamId: string }) {
    const data = await dashboardReader.read(teamId);
    return (
      <>
        <TeamMemberList members={data.members} classNames={MEMBER_CLASS_NAMES} />
        <ProjectList projects={data.projects} classNames={PROJECT_CLASS_NAMES} />
      </>
    );
  }

  async function TeamMembersServer({ teamId }: { teamId: string }) {
    const data = await dashboardReader.read(teamId);
    return <TeamMemberList members={data.members} classNames={MEMBER_CLASS_NAMES} />;
  }

  async function TeamProjectsServer({ teamId }: { teamId: string }) {
    const data = await dashboardReader.read(teamId);
    return <ProjectList projects={data.projects} classNames={PROJECT_CLASS_NAMES} />;
  }

  async function TeamMemberProfileServer({ teamId, userId }: { teamId: string; userId: string }) {
    const data = await navigationReader.read(teamId);
    const member = data.members.find(m => m.userId === userId) ?? data.members[0];
    if (!member) return null;
    return <SidebarCurrentUser member={member} />;
  }

  async function StorageSelectorServer() {
    if (!storageConfigReader) {
      return (
        <div className="rsc-storage-selector rsc-storage-selector--unavailable">
          저장소 설정 기능을 사용하려면 storageConfigReader를 주입하세요.
        </div>
      );
    }
    const status = await storageConfigReader.read();
    return (
      <StorageSelector
        status={status}
        adminUrl={adminBaseUrl}
        synchronizedAdminUrls={synchronizedAdminUrls}
      />
    );
  }

  return {
    TeamNavigationServer,
    TeamDashboardServer,
    TeamMembersServer,
    TeamProjectsServer,
    TeamMemberProfileServer,
    StorageSelectorServer,
  };
}
