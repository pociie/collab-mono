export type TrackingDiagnostic = {
  level: 'warning' | 'error';
  code: string;
  message: string;
};

export const trackingDiagnostic = (
  level: TrackingDiagnostic['level'],
  code: string,
  message: string,
): TrackingDiagnostic => ({ level, code, message });
