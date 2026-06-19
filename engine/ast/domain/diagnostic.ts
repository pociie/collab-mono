export type DiagnosticLevel = 'info' | 'warning' | 'error';

export type Diagnostic = {
  level: DiagnosticLevel;
  code: string;
  message: string;
  path?: string;
};

export const diagnostic = (
  level: DiagnosticLevel,
  code: string,
  message: string,
  path?: string,
): Diagnostic => ({ level, code, message, path });
