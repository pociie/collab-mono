import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ChatGateway } from './adapters/inbound/websocket/chat.gateway.js';
import {
  CHAT_PROMPT_PAIRED_EVIDENCE_USAGE,
  runChatPromptPairedEvidenceCli,
} from './adapters/inbound/cli/chat-prompt-paired-evidence-runner.js';

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(CHAT_PROMPT_PAIRED_EVIDENCE_USAGE);
    return;
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    abortOnError: false,
    logger: false,
  });

  try {
    const gateway = app.get(ChatGateway);
    const exitCode = await runChatPromptPairedEvidenceCli({
      argv: process.argv.slice(2),
      io: {
        cwd: process.cwd(),
        env: process.env,
        stdin: process.stdin,
        stdout: process.stdout,
        stderr: process.stderr,
      },
      gateway,
    });
    process.exitCode = exitCode;
  } finally {
    await app.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
