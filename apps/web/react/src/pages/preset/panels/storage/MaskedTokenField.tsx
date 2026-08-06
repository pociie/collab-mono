import { Icon } from '@/features/display/ui/Icon';
import styles from './storage-panel.module.css';

function maskToken(token: string): string {
  if (!token) return '';
  const visibleLen = Math.min(10, Math.floor(token.length * 0.35));
  const dotCount = Math.min(20, Math.max(6, token.length - visibleLen));
  return token.slice(0, visibleLen) + '•'.repeat(dotCount);
}

interface MaskedTokenFieldProps {
  token: string;
  onReset: () => void;
}

export function MaskedTokenField({ token, onReset }: MaskedTokenFieldProps) {
  return (
    <div className={styles.maskedToken}>
      <Icon name="check" size={12} className={styles.maskedTokenIcon} />
      <code className={styles.maskedTokenValue}>{maskToken(token)}</code>
      <button
        type="button"
        className={`${styles.button} ${styles.secondaryButton}`}
        onClick={onReset}
      >
        재설정
      </button>
    </div>
  );
}
