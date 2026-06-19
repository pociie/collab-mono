import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import type { IconName } from '@/features/display/ui/Icon';
import styles from '@/features/display/ui/layout-placeholder.module.css';

export type PlaceholderVariant =
  | 'list'
  | 'document'
  | 'canvas'
  | 'form'
  | 'chat'
  | 'board'
  | 'report'
  | 'timeline';

interface LayoutPlaceholderProps {
  slotId: string;
  title: string;
  description: string;
  variant?: PlaceholderVariant;
  rows?: number;
  icon?: IconName;
  children?: ReactNode;
}

const SkeletonRows = ({ rows = 5 }: { rows?: number }) => (
  <div className={styles.rows}>
    {Array.from({ length: rows }).map((_, index) => (
      <div className={styles.row} key={index}>
        <span className={styles.rowGlyph} />
        <span className={styles.rowLine} style={{ width: `${58 + (index % 3) * 12}%` }} />
        <span className={styles.rowMeta} />
      </div>
    ))}
  </div>
);

const Preview = ({ variant, rows }: { variant: PlaceholderVariant; rows: number }) => {
  if (variant === 'canvas') {
    return (
      <div className={styles.canvas}>
        {Array.from({ length: 7 }).map((_, index) => (
          <span
            className={styles.node}
            key={index}
            style={{
              left: `${12 + (index % 4) * 23}%`,
              top: `${18 + Math.floor(index / 4) * 46 + (index % 2) * 8}%`,
            }}
          />
        ))}
        <span className={styles.connectionA} />
        <span className={styles.connectionB} />
      </div>
    );
  }

  if (variant === 'document' || variant === 'report') {
    return (
      <div className={`${styles.document} ${variant === 'report' ? styles.report : ''}`}>
        <span className={styles.documentTitle} />
        <span className={styles.documentLead} />
        {Array.from({ length: rows }).map((_, index) => (
          <span
            className={styles.documentLine}
            key={index}
            style={{ width: `${94 - (index % 4) * 9}%` }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'board') {
    return (
      <div className={styles.board}>
        {Array.from({ length: 3 }).map((_, column) => (
          <div className={styles.boardColumn} key={column}>
            <span className={styles.boardTitle} />
            {Array.from({ length: 2 + column }).map((__, card) => (
              <span className={styles.boardCard} key={card} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'form') {
    return (
      <div className={styles.form}>
        {Array.from({ length: Math.min(rows, 5) }).map((_, index) => (
          <label className={styles.field} key={index}>
            <span />
            <i />
          </label>
        ))}
      </div>
    );
  }

  if (variant === 'chat') {
    return (
      <div className={styles.chat}>
        <span className={styles.messageLeft} />
        <span className={styles.messageRight} />
        <span className={styles.messageLeft} />
        <span className={styles.composer} />
      </div>
    );
  }

  if (variant === 'timeline') {
    return (
      <div className={styles.timeline}>
        {Array.from({ length: rows }).map((_, index) => (
          <div className={styles.timelineItem} key={index}>
            <span />
            <i style={{ width: `${42 + (index % 3) * 18}%` }} />
          </div>
        ))}
      </div>
    );
  }

  return <SkeletonRows rows={rows} />;
};

export const LayoutPlaceholder = ({
  slotId,
  title,
  description,
  variant = 'list',
  rows = 5,
  icon = 'grid',
  children,
}: LayoutPlaceholderProps) => (
  <section className={styles.panel}>
    <header className={styles.header}>
      <span className={styles.icon}><Icon name={icon} size={14} /></span>
      <div className={styles.heading}>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <code>{slotId}</code>
    </header>
    <div className={styles.body}>
      {children ?? <Preview variant={variant} rows={rows} />}
    </div>
  </section>
);

interface PageHeaderProps {
  title: string;
  description: string;
  eyebrow?: string;
  actions?: ReactNode;
}

export const PageHeader = ({
  title,
  description,
  eyebrow,
  actions,
}: PageHeaderProps) => (
  <header className={styles.pageHeader}>
    <div>
      {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </header>
);

interface LayoutTabsProps<T extends string> {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function LayoutTabs<T extends string>({
  items,
  value,
  onChange,
}: LayoutTabsProps<T>) {
  return (
    <div className={styles.tabs} role="tablist">
      {items.map(item => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className={value === item.id ? styles.tabActive : ''}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export const LayoutAction = ({
  children,
  primary = false,
  onClick,
}: {
  children: ReactNode;
  primary?: boolean;
  onClick?: () => void;
}) => (
  <button
    type="button"
    className={`${styles.action} ${primary ? styles.actionPrimary : ''}`}
    onClick={onClick}
  >
    {children}
  </button>
);
