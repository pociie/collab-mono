import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DesignConversationPanel } from './DesignConversationPanel';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('DesignConversationPanel interrupted turn recovery', () => {
  it('exposes a keyboard button for an interrupted queued turn', async () => {
    const recover = vi.fn();
    await act(async () => {
      root.render(
        <DesignConversationPanel
          messages={[
            {
              id: 'user-a',
              role: 'user',
              content: '그래프를 개선해줘',
              state: 'completed',
            },
            {
              id: 'assistant-a',
              role: 'assistant',
              content: '',
              state: 'queued',
            },
          ]}
          draft=""
          transportState="idle"
          generationState="idle"
          onDraftChange={() => undefined}
          onSendMessage={() => undefined}
          onGenerateConcepts={() => undefined}
          interruptedRecoveryAvailable
          onRecoverInterrupted={recover}
        />,
      );
    });
    const button = [...document.querySelectorAll('button')].find(
      candidate => candidate.textContent?.trim() === '중단된 대화 다시 시도',
    );
    expect(button).toBeInstanceOf(HTMLButtonElement);
    await act(async () => button?.click());
    expect(recover).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="log"]')?.getAttribute('aria-busy')).toBe('true');
  });

  it('disables repeated recovery while the durable command is pending', async () => {
    await act(async () => {
      root.render(
        <DesignConversationPanel
          messages={[]}
          draft=""
          transportState="idle"
          generationState="idle"
          onDraftChange={() => undefined}
          onSendMessage={() => undefined}
          onGenerateConcepts={() => undefined}
          interruptedRecoveryAvailable
          recoveryPending
          onRecoverInterrupted={() => undefined}
        />,
      );
    });
    const button = [...document.querySelectorAll('button')].find(
      candidate => candidate.textContent?.trim() === '중단된 대화 정리 중…',
    ) as HTMLButtonElement | undefined;
    expect(button?.disabled).toBe(true);
  });
});
