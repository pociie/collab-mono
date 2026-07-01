export type TrackingLinkType =
  | 'contains'
  | 'derived_from'
  | 'follows'
  | 'uses_prompt'
  | 'raised_during'
  | 'responds_to'
  | 'resolved_by'
  | 'produced'
  | 'published_as';

export type TrackingLink = {
  type: TrackingLinkType;
  from: string;
  to: string;
};
