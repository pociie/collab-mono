import { CHAT_PROMPT_CLI_USAGE } from './adapters/inbound/cli/chat-prompt-cli-request.js';
import { rejectCliWithoutOboAuthority } from './adapters/inbound/cli/cli-obo-authority-policy.js';

function main(): void {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(CHAT_PROMPT_CLI_USAGE);
    return;
  }
  process.exitCode = rejectCliWithoutOboAuthority(process.stderr);
}

main();
