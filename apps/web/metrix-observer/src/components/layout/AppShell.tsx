import type { ReactNode } from 'react';
import { Button } from '../primitives/Button';

type CommandBarProps = {
  status: string;
  busy?: string | null;
  onInspect: () => void;
  inspectDisabled: boolean;
};

type RiskOverviewItem = {
  href: string;
  label: string;
  value: ReactNode;
};

type WorkspaceItem = {
  href: string;
  title: string;
  detail: string;
};

export function AppFrame({
  status,
  workspacePath,
  children,
}: {
  status: string;
  workspacePath: string;
  children: ReactNode;
}) {
  return (
    <main className="appFrame">
      <aside className="sideNav" aria-label="Metrix Observer navigation">
        <div className="brandMark">
          <span>MO</span>
          <div>
            <strong>Metrix</strong>
            <small>Observer</small>
          </div>
        </div>
        <nav className="sideNavLinks">
          <a href="#global-status">Overview</a>
          <a href="#context-engineering">Context</a>
          <a href="#coordination-approval">Coordination</a>
          <a href="#refactor-metrics">Refactor</a>
          <a href="#runtime-trace">Runtime</a>
          <a href="#validation">Validation</a>
        </nav>
        <div className="sideNavFooter">
          <span className={`statusPill ${status}`}><span />{status}</span>
          <small>{workspacePath}</small>
        </div>
      </aside>

      <section className="appShell">{children}</section>
    </main>
  );
}

export function CommandBar({ status, busy, onInspect, inspectDisabled }: CommandBarProps) {
  return (
    <header className="topbar commandBar">
      <div className="commandTitle">
        <p className="eyebrow">Collab Runtime Operations</p>
        <h1>Runtime Command Center</h1>
        <p>Context evidence, coordination state, refactor risk, and runtime traces in one operating surface.</p>
      </div>
      <div className="headerActions">
        <div className={`statusPill ${status}`}>
          <span />
          {status}
        </div>
        <Button variant="primary" onClick={onInspect} disabled={inspectDisabled}>
          {busy === 'inspect' ? 'Inspecting...' : 'Inspect Runtime'}
        </Button>
      </div>
    </header>
  );
}

export function RiskOverviewNav({ items }: { items: RiskOverviewItem[] }) {
  return (
    <nav className="summaryRail riskOverview" aria-label="Risk overview navigation">
      {items.map(item => (
        <a key={item.href} href={item.href}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </a>
      ))}
    </nav>
  );
}

export function WorkspaceSwitcher({ items }: { items: WorkspaceItem[] }) {
  return (
    <nav className="purposeNav workspaceSwitcher" aria-label="Investigation workspace navigation">
      {items.map(item => (
        <a key={item.href} href={item.href}>
          <strong>{item.title}</strong>
          <span>{item.detail}</span>
        </a>
      ))}
    </nav>
  );
}
