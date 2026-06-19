/**
 * Collab.AI — 공유 타입 re-export
 *
 * 프레임워크 구현체는 여기서 모든 공유 타입을 임포트합니다.
 */

export type { RouteDefinition, RouteId } from '../navigation/routes';
export { ROUTES, ROUTE_LIST, DEFAULT_ROUTE } from '../navigation/routes';

export type { NavItem, NavGroup } from '../navigation/nav';
export { NAV, TOPBAR_TITLES } from '../navigation/nav';

export type { FrameSlot } from '../layout/frame';
export { FRAME_CSS, FRAME_GRID, FRAME_BLEED_STYLE, FRAME_SLOTS } from '../layout/frame';

export type { WorkspaceVariant, WorkspaceVariantId } from '../workspace/variants';
export { WORKSPACE_VARIANTS, WORKSPACE_VARIANT_LIST, DEFAULT_WORKSPACE_VARIANT } from '../workspace/variants';

export type { Team, TeamMember, Project } from '../team/accounts';
export { TEAM_ACCOUNTS, PROJECTS, DEFAULT_TEAM_ID } from '../team/accounts';

export type { DisplayPrefs, AccentTokens, DensityLevel, ThemeMode } from '../display/prefs';
export { DISPLAY_DEFAULTS, ACCENT_PALETTES, ACCENT_COLORS, DENSITY_SPACING } from '../display/prefs';
