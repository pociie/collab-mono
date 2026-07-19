import { SettingsPanel } from '../design-system/SettingsPanel';
import type { ValidationData } from '../mcp/toolTypes';

export function ValidationPanel({ validation }: { validation: ValidationData | null }) {
  const state = validation?.validation;
  return (
    <SettingsPanel eyebrow="Validation" title={state?.validationStatus ?? 'not loaded'}>
      <div className="metric-row">
        <strong>{state?.passedCheckCount ?? 0}</strong>
        <span>passed</span>
        <strong>{state?.failedCheckCount ?? 0}</strong>
        <span>failed</span>
        <strong>{state?.schemaFailedCount ?? 0}</strong>
        <span>schema failed</span>
      </div>
      <div className="validation-list">
        {state?.checks?.slice(0, 8).map(check => (
          <article key={check.id}>
            <strong>{check.id}</strong>
            <span>{check.status}</span>
          </article>
        ))}
        {!state?.checks?.length ? (
          <p className="empty-state">No validation checks loaded.</p>
        ) : null}
      </div>
    </SettingsPanel>
  );
}
