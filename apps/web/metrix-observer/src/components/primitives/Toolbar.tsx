import type { ReactNode } from 'react';

export function Toolbar({
  children,
  meta,
  className = '',
}: {
  children: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`toolbar ${className}`.trim()}>
      <div className="toolbarControls">{children}</div>
      {meta ? <div className="toolbarMeta">{meta}</div> : null}
    </div>
  );
}
