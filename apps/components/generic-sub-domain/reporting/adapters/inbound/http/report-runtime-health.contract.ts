export const REPORT_RUNTIME_ACCEPTANCE = Symbol('REPORT_RUNTIME_ACCEPTANCE');
export const REPORT_RUNTIME_DEPENDENCY_READINESS = Symbol('REPORT_RUNTIME_DEPENDENCY_READINESS');

export interface ReportRuntimeAcceptance {
  isAcceptingRequests(): boolean;
}

export interface ReportRuntimeDependencyReadiness {
  isReady(): Promise<boolean>;
}
