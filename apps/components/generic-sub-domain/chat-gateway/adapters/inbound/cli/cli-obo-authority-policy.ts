export const CLI_OBO_AUTHORITY_REQUIRED_EXIT_CODE = 3;
export const CLI_OBO_AUTHORITY_REQUIRED_MESSAGE =
  'auth.unauthenticated: a verified browser OBO session is required; CLI execution is disabled.\n';

export interface CliAuthorityPolicyOutput {
  write(message: string): unknown;
}

export function rejectCliWithoutOboAuthority(output: CliAuthorityPolicyOutput): number {
  output.write(CLI_OBO_AUTHORITY_REQUIRED_MESSAGE);
  return CLI_OBO_AUTHORITY_REQUIRED_EXIT_CODE;
}
