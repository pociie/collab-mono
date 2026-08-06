/**
 * Avatar — 이니셜 원형 아바타 + 상태 점
 *
 * 원본: workspace/Collab/ds-primitives.jsx Avatar
 */

interface AvatarProps {
  initials: string;
  color?: string;
  size?: number;
  status?: 'active' | 'busy';
}

export const Avatar = ({ initials, color = 'var(--primary)', size = 28, status }: AvatarProps) => {
  const foreground = color === 'var(--primary)' ? 'var(--fg-on-primary)' : '#fff';
  const statusColor =
    status === 'active' ? 'var(--success)' : status === 'busy' ? 'var(--warn)' : 'var(--fg-subtle)';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: color,
          color: foreground,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 600,
          fontSize: size * 0.4,
        }}
      >
        {initials}
      </div>
      {status && (
        <div
          style={{
            position: 'absolute',
            bottom: -1,
            right: -1,
            width: size * 0.35,
            height: size * 0.35,
            borderRadius: '50%',
            background: statusColor,
            border: '2px solid var(--bg-elev-1)',
          }}
        />
      )}
    </div>
  );
};
