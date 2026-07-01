import { useEffect, useState } from 'react';
import type { ContextEvidenceReport, RefactorMetricsReport } from './observer-view-model';

export function useObserverReports(): {
  refactorReport: RefactorMetricsReport | null;
  contextReport: ContextEvidenceReport | null;
  refactorError: string;
  contextError: string;
} {
  const [refactorReport, setRefactorReport] = useState<RefactorMetricsReport | null>(null);
  const [contextReport, setContextReport] = useState<ContextEvidenceReport | null>(null);
  const [refactorError, setRefactorError] = useState('');
  const [contextError, setContextError] = useState('');

  useEffect(() => {
    fetch('/metrics/refactor-coupling-report.json', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error(`Metrics report unavailable (${response.status})`);
        return response.json() as Promise<RefactorMetricsReport>;
      })
      .then(report => {
        setRefactorReport(report);
        setRefactorError('');
      })
      .catch(err => {
        setRefactorReport(null);
        setRefactorError(err instanceof Error ? err.message : 'Metrics report unavailable.');
      });
  }, []);

  useEffect(() => {
    fetch('/metrics/context-evidence-report.json', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error(`Context evidence report unavailable (${response.status})`);
        return response.json() as Promise<ContextEvidenceReport>;
      })
      .then(report => {
        setContextReport(report);
        setContextError('');
      })
      .catch(err => {
        setContextReport(null);
        setContextError(err instanceof Error ? err.message : 'Context evidence report unavailable.');
      });
  }, []);

  return {
    refactorReport,
    contextReport,
    refactorError,
    contextError,
  };
}
