import { Icon } from '@/features/display/ui/Icon';
import { TOPBAR_TITLES } from '@shared/navigation/nav';
import { useNavigator } from '@/features/route/navigator';

interface TopbarProps {
  onOpenSettings?: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const Topbar = ({ onOpenSettings: _ }: TopbarProps) => {
  const { view } = useNavigator();
  const [crumb] = TOPBAR_TITLES[view] ?? [''];

  const missionContext = (view === 'workspace' || view === 'subagent')
    ? 'M-1042 · 결제 모듈 PRD'
    : null;

  return (
    <header className="topbar">
      <div className="crumb">
        Project
        <span className="sep">/</span>
        <span className="here">{crumb}</span>
      </div>

      {missionContext && (
        <div className="mission-chip" title="현재 미션">
          <span className="glyph"><Icon name="sparkles" size={11} /></span>
          {missionContext}
        </div>
      )}

      <div className="search">
        <Icon name="search" size={14} />
        <span>검색 · Team / Workspace / Output…</span>
        <kbd>⌘</kbd>
      </div>
    </header>
  );
};
