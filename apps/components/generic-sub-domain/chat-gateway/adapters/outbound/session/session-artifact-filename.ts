export function sessionArtifactFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120) || 'handoff';
}

export function sessionProjectionSegment(value: string): string {
  return encodeURIComponent(value.trim() || 'unknown').replace(/\./g, '%2E');
}
