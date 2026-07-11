export type ToolInterfaceReadinessStatus = 'ready' | 'needs-configuration' | 'not-running' | 'unsupported' | 'blocked';

export type ToolInterfaceReadiness = {
  interfaceId: string;
  label: string;
  status: ToolInterfaceReadinessStatus;
  message: string;
  actionId?: string;
};

export type ToolLaunchTarget = {
  toolId: string;
  surfaceId?: string;
  url?: string;
  external: boolean;
  requiredInterfaces: ToolInterfaceReadiness[];
};
