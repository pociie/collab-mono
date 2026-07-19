export type MissionMode = 'draft' | 'saved';

export type MissionStatus = 'discuss' | 'progress' | 'deployed' | 'paused' | 'closed';

export type MissionPhase = 'before_deploy' | 'deploying' | 'deployed' | 'done';

export type MissionArtifact = {
  id: string;
  kind: 'image' | 'link' | 'code';
  label?: string;
  ref?: string;
};

export type MissionGoal = {
  id: string;
  title: string;
  category?: string;
  status?: string;
  owner?: string;
  dod?: string;
  workflowId?: string;
  artifacts: MissionArtifact[];
};

export type MissionSource = {
  documentId: string;
  documentTitle?: string;
  icon?: string;
  anchorId?: string;
  headingPath: string[];
  excerpt?: string;
};

export type Mission = {
  mode: MissionMode;
  id?: string;
  title: string;
  status: MissionStatus;
  phase: MissionPhase;
  owner?: string;
  due?: string;
  team?: string;
  source: MissionSource;
  goals: MissionGoal[];
  collaborators: string[];
  reviewers: string[];
  previous: string[];
  next: string[];
};

export type MissionDraftSeed = MissionSource & {
  title?: string;
  category?: string;
  team?: string;
};

export type MissionCandidate = {
  anchorId: string;
  reason?: string;
  agents?: string[];
  due?: string;
};
