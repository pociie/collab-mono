import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import type { RuntimeExecutionStep } from '@/lib/chat-client/runtime-activity';
import styles from '@/pages/workspace/workspace.module.css';

export function ReasoningTimelineItem({
  text,
  active,
  label = '추론',
  ordered = false,
  executionSteps = [],
}: {
  text: string;
  active: boolean;
  label?: string;
  ordered?: boolean;
  executionSteps?: readonly RuntimeExecutionStep[];
}) {
  const steps = text
    .split(/\r?\n/)
    .map(step => step.trim())
    .filter(Boolean);

  return (
    <div
      className={`${styles.chatTraceReasoningItem} ${active ? styles.chatTraceReasoningItemActive : ''}`}
      data-kind={ordered ? 'route' : 'reasoning'}
      data-state={active ? 'active' : 'completed'}
    >
      <div className={styles.chatTraceReasoningHeader}>
        <span className={styles.chatTraceReasoningIcon} aria-hidden="true">
          {ordered ? '↳' : '✦'}
        </span>
        <span>{label}</span>
        <em>{active ? '진행 중' : '완료'}</em>
      </div>
      {ordered && steps.length > 1 ? (
        <ol className={styles.chatTraceReasoningSteps}>
          {steps.map((step, index) => (
            <li key={`${index}-${step}`}>
              {step}
              {active && index === steps.length - 1 && <span className={styles.chatTraceCursor} />}
            </li>
          ))}
        </ol>
      ) : (
        text && (
          <div className={styles.chatTraceReasoningText}>
            <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>{text}</ReactMarkdown>
            {active && <span className={styles.chatTraceCursor} />}
          </div>
        )
      )}
      {executionSteps.length > 0 && (
        <section className={styles.chatTraceExecutionPath} aria-label="실제 실행 경로">
          <header>
            <span aria-hidden="true">↳</span>
            <strong>실행 경로</strong>
            <small>/chat runtime stream</small>
          </header>
          <ol>
            {executionSteps.map(step => (
              <li key={step.id} data-state={step.status}>
                <span className={styles.chatTraceExecutionDot} aria-hidden="true" />
                <span>
                  <strong>{step.label}</strong>
                  <small>{step.detail}</small>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
