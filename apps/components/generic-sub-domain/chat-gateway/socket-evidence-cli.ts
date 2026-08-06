import { CHAT_PROMPT_SOCKET_EVIDENCE_USAGE } from './adapters/inbound/cli/chat-prompt-socket-evidence-runner.js';
import { rejectCliWithoutOboAuthority } from './adapters/inbound/cli/cli-obo-authority-policy.js';

function main(): void {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(CHAT_PROMPT_SOCKET_EVIDENCE_USAGE);
    return;
  }
  process.exitCode = rejectCliWithoutOboAuthority(process.stderr);
}

main();
