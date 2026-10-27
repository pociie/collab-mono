export function userOwnedContextGaps(values: readonly string[]): readonly string[] {
  return values
    .map(value => value.trim())
    .filter(Boolean)
    .filter(value => !isTechnicalContextEvidence(value))
    .slice(0, 8);
}

export function isTechnicalContextEvidence(value: string): boolean {
  return (
    /(?:^|\s)(?:[./~]|[A-Za-z]:\\)[^\s]*/u.test(value) ||
    /(?:git|schema|checker|worktree|provider|runtime|manifest|파일 경로|워크스페이스 경로|소스 파일|로그|빌드 결과)/iu.test(
      value,
    )
  );
}
