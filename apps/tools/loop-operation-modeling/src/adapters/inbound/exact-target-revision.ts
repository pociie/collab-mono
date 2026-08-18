const exactGitObjectPattern = /^git-object:[0-9a-f]{40}(?:[0-9a-f]{24})?$/u;

export const parseExactTargetRevisionRef = (value: unknown): string => {
  if (typeof value !== 'string' || !exactGitObjectPattern.test(value)) {
    throw new Error('targetRevisionRef must be an exact 40- or 64-hex git-object reference');
  }
  return value;
};
