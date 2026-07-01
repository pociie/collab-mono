import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'good' | 'warn' | 'fail';
export type BadgeVariant = 'score' | 'route' | 'layer';

const variantClass: Record<BadgeVariant, string> = {
  score: 'scoreBadge',
  route: 'routeBadge',
  layer: 'layerBadge',
};

export function Badge({
  children,
  tone = 'neutral',
  variant = 'score',
  className = '',
}: {
  children: ReactNode;
  tone?: BadgeTone;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span className={`${variantClass[variant]} ${tone} ${className}`.trim()}>
      {children}
    </span>
  );
}
