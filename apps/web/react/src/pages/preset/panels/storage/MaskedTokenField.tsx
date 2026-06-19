import { Icon } from '@/features/display/ui/Icon';

function maskToken(token: string): string {
  if (!token) return '';
  const visibleLen = Math.min(10, Math.floor(token.length * 0.35));
  const dotCount   = Math.min(20, Math.max(6, token.length - visibleLen));
  return token.slice(0, visibleLen) + '•'.repeat(dotCount);
}

interface MaskedTokenFieldProps {
  token:   string;
  onReset: () => void;
}

export function MaskedTokenField({ token, onReset }: MaskedTokenFieldProps) {
  return (
    <div className="stm-masked-token">
      <Icon name="check" size={12} className="stm-masked-token-icon" />
      <code className="stm-masked-token-value">{maskToken(token)}</code>
      <button
        type="button"
        className="stm-setup-btn stm-setup-btn--secondary"
        onClick={onReset}
      >
        재설정
      </button>
    </div>
  );
}
