import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

export type ConnectionStatus = 'connecting' | 'connected' | 'error' | 'closed';

export function useRuntimeSocket(): {
  socket: Socket | null;
  status: ConnectionStatus;
  error: string;
} {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const nextSocket = io('/chat', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    setSocket(nextSocket);

    nextSocket.on('connect', () => {
      setStatus('connected');
      setError('');
      nextSocket.emit('open_session', {
        id: 'metrix-observer',
        mode: 'sequential',
        participantIds: ['metrix.observer'],
        workflowRef: 'metrix-observer',
      });
    });
    nextSocket.on('connect_error', err => {
      setStatus('error');
      setError(err.message);
    });
    nextSocket.on('disconnect', () => setStatus('closed'));

    return () => {
      nextSocket.removeAllListeners();
      nextSocket.close();
    };
  }, []);

  return { socket, status, error };
}
