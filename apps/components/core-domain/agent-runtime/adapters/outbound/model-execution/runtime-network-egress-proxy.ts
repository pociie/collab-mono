import { lookup } from 'node:dns/promises';
import {
  Agent,
  createServer,
  request as httpRequest,
} from 'node:http';
import type {
  ClientRequest,
  IncomingHttpHeaders,
  IncomingMessage,
  OutgoingHttpHeaders,
  RequestOptions,
  Server,
  ServerResponse,
} from 'node:http';
import { connect as connectSocket } from 'node:net';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import {
  RuntimeHostInvocationAdmission,
  RuntimeHostInvocationAdmissionError,
} from '../../../application/runtime-host-invocation-admission.js';
import type {
  RuntimeAdmittedNetworkTarget,
} from '../../../application/runtime-host-invocation-admission.js';
import {
  parseRuntimeNetworkUrl,
  runtimeNetworkAddressIdentity,
} from '../../../domain/tooling/runtime-host-invocation-policy.js';

export interface RuntimeNetworkEgressProxyAuthority {
  readonly serverUrl: string;
}

export interface RuntimeNetworkEgressProxy {
  readonly authority: RuntimeNetworkEgressProxyAuthority;
  admitUrl(url: string): Promise<RuntimeAdmittedNetworkTarget>;
  observeUrl(url: string): Promise<RuntimeAdmittedNetworkTarget>;
  hasObservedUrl(url: string): boolean;
  failure(): RuntimeHostInvocationAdmissionError | undefined;
  close(): Promise<void>;
}

export interface RuntimeNetworkEgressProxyOptions {
  readonly admission?: RuntimeHostInvocationAdmission;
  readonly connect?: (
    target: RuntimeAdmittedNetworkTarget,
  ) => Promise<Socket>;
  readonly maxConnections?: number;
  readonly maxRequestBytes?: number;
  readonly maxResponseBytes?: number;
  readonly maxTunnelBytes?: number;
  readonly idleTimeoutMs?: number;
  readonly connectionTimeoutMs?: number;
  readonly leaseTimeoutMs?: number;
  readonly cleanupTimeoutMs?: number;
}

interface PendingConnection {
  cancelled: boolean;
}

const activeAuthorities = new WeakSet<object>();
const DEFAULT_MAX_CONNECTIONS = 16;
const DEFAULT_MAX_REQUEST_BYTES = 1_000_000;
const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;
const DEFAULT_MAX_TUNNEL_BYTES = 4_000_000;
const DEFAULT_IDLE_TIMEOUT_MS = 10_000;
const DEFAULT_CONNECTION_TIMEOUT_MS = 10_000;
const DEFAULT_LEASE_TIMEOUT_MS = 30_000;
const DEFAULT_CLEANUP_TIMEOUT_MS = 1_000;
const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'proxy-connection',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);
const HEADER_TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

function stableNetworkFailure(
  reasonCode:
    | 'malformed_material'
    | 'unsupported_url'
    | 'proxy_authority_denied'
    | 'network_connection_denied',
): RuntimeHostInvocationAdmissionError {
  return new RuntimeHostInvocationAdmissionError({
    profile: 'curl_public_fetch',
    category: reasonCode === 'proxy_authority_denied' ? 'proxy' : 'network',
    reasonCode,
    findingCount: 1,
  });
}

function defaultAdmission(): RuntimeHostInvocationAdmission {
  return new RuntimeHostInvocationAdmission(
    {
      canonicalize: async () => {
        throw stableNetworkFailure('malformed_material');
      },
      resolveExecutable: async () => {
        throw stableNetworkFailure('malformed_material');
      },
    },
    { snapshot: () => ({}) },
    {
      resolveAll: async hostname => {
        const answers = await lookup(hostname, { all: true, verbatim: true });
        return answers.map(answer => ({
          address: answer.address,
          family: answer.family as 4 | 6,
        }));
      },
    },
  );
}

function defaultConnect(target: RuntimeAdmittedNetworkTarget): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = connectSocket({
      host: target.selectedAddress,
      port: target.port,
      family: target.addressFamily,
    });
    const onError = () => {
      socket.destroy();
      reject(stableNetworkFailure('network_connection_denied'));
    };
    socket.once('error', onError);
    socket.once('connect', () => {
      socket.off('error', onError);
      socket.on('error', () => {
        socket.destroy();
      });
      resolve(socket);
    });
  });
}

function targetKey(
  target: Pick<RuntimeAdmittedNetworkTarget, 'protocol' | 'hostname' | 'port'>,
): string {
  return `${target.protocol}//${target.hostname}:${target.port}`;
}

function strictConnectUrl(authority: string): string | undefined {
  if (!authority || /[\s@/?#\\]/.test(authority)) return undefined;
  const bracketed = authority.match(/^\[([0-9A-Fa-f:.]+)\]:(\d{1,5})$/);
  const named = authority.match(/^([^:[\]]+):(\d{1,5})$/);
  const hostname = bracketed?.[1] ?? named?.[1];
  const portText = bracketed?.[2] ?? named?.[2];
  if (!hostname || !portText) return undefined;
  const port = Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return undefined;
  const formattedHost = bracketed ? `[${hostname}]` : hostname;
  return `https://${formattedHost}:${port}/`;
}

function strictAbsoluteHttpUrl(value: string): string | undefined {
  if (
    !value.startsWith('http://')
    || /[\s\\#]/.test(value)
    || value.includes('@')
  ) {
    return undefined;
  }
  const parsed = parseRuntimeNetworkUrl(value);
  return parsed.decision === 'allow' && parsed.target.protocol === 'http:'
    ? parsed.target.normalizedUrl
    : undefined;
}

function headerConnectionTokens(headers: IncomingHttpHeaders): ReadonlySet<string> {
  const values = headers.connection;
  const tokens = (Array.isArray(values) ? values : [values])
    .filter((value): value is string => typeof value === 'string')
    .flatMap(value => value.split(','))
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.some(token => !HEADER_TOKEN.test(token))) {
    throw stableNetworkFailure('malformed_material');
  }
  return new Set(tokens);
}

function sanitizedHeaders(
  headers: IncomingHttpHeaders,
  target?: RuntimeAdmittedNetworkTarget,
): OutgoingHttpHeaders {
  const removed = new Set([
    ...HOP_BY_HOP_HEADERS,
    ...headerConnectionTokens(headers),
  ]);
  const selected: OutgoingHttpHeaders = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined || removed.has(key.toLowerCase())) continue;
    selected[key] = value;
  }
  if (target) {
    const hostname = target.hostname.includes(':')
      ? `[${target.hostname}]`
      : target.hostname;
    const defaultPort = target.protocol === 'https:' ? 443 : 80;
    selected.host = target.port === defaultPort
      ? hostname
      : `${hostname}:${target.port}`;
    selected.connection = 'close';
  }
  return selected;
}

function hasRequestBody(headers: IncomingHttpHeaders): boolean {
  if (headers['transfer-encoding'] !== undefined) return true;
  const length = headers['content-length'];
  if (length === undefined) return false;
  const value = Array.isArray(length) ? length.join(',') : length;
  return value !== '0';
}

function closeServerBounded(server: Server, timeoutMs: number): Promise<void> {
  return new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    timer.unref?.();
    try {
      server.close(finish);
      server.closeAllConnections?.();
    } catch {
      finish();
    }
  });
}

class NodeRuntimeNetworkEgressProxy implements RuntimeNetworkEgressProxy {
  readonly authority: RuntimeNetworkEgressProxyAuthority;
  private readonly admittedTargets = new Map<string, RuntimeAdmittedNetworkTarget>();
  private readonly observedUrls = new Set<string>();
  private readonly inboundSockets = new Set<Socket>();
  private readonly outboundSockets = new Set<Socket>();
  private readonly pendingConnections = new Set<PendingConnection>();
  private readonly maxConnections: number;
  private readonly maxRequestBytes: number;
  private readonly maxResponseBytes: number;
  private readonly maxTunnelBytes: number;
  private readonly idleTimeoutMs: number;
  private readonly connectionTimeoutMs: number;
  private readonly cleanupTimeoutMs: number;
  private readonly leaseTimer: ReturnType<typeof setTimeout>;
  private blockedFailure: RuntimeHostInvocationAdmissionError | undefined;
  private closePromise: Promise<void> | undefined;
  private closed = false;

  private constructor(
    private readonly server: Server,
    private readonly admission: RuntimeHostInvocationAdmission,
    private readonly connector: (
      target: RuntimeAdmittedNetworkTarget,
    ) => Promise<Socket>,
    port: number,
    options: RuntimeNetworkEgressProxyOptions,
  ) {
    this.authority = Object.freeze({ serverUrl: `http://127.0.0.1:${port}/` });
    this.maxConnections = options.maxConnections ?? DEFAULT_MAX_CONNECTIONS;
    this.maxRequestBytes = options.maxRequestBytes ?? DEFAULT_MAX_REQUEST_BYTES;
    this.maxResponseBytes = options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;
    this.maxTunnelBytes = options.maxTunnelBytes ?? DEFAULT_MAX_TUNNEL_BYTES;
    this.idleTimeoutMs = options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
    this.connectionTimeoutMs = options.connectionTimeoutMs
      ?? DEFAULT_CONNECTION_TIMEOUT_MS;
    this.cleanupTimeoutMs = options.cleanupTimeoutMs ?? DEFAULT_CLEANUP_TIMEOUT_MS;
    this.leaseTimer = setTimeout(() => {
      this.recordFailure(stableNetworkFailure('network_connection_denied'));
      void this.close();
    }, options.leaseTimeoutMs ?? DEFAULT_LEASE_TIMEOUT_MS);
    this.leaseTimer.unref?.();
    activeAuthorities.add(this.authority);
  }

  static async open(
    initialUrl: string,
    options: RuntimeNetworkEgressProxyOptions = {},
  ): Promise<NodeRuntimeNetworkEgressProxy> {
    const admission = options.admission ?? defaultAdmission();
    const initialTarget = await admission.admitNetworkUrl(initialUrl);
    const state: { instance?: NodeRuntimeNetworkEgressProxy } = {};
    const server = createServer({
      maxHeaderSize: 32 * 1024,
      requestTimeout: 20_000,
      headersTimeout: 10_000,
    }, (request, response) => {
      void state.instance?.handleHttpRequest(request, response).catch(() => {
        state.instance?.recordFailure(
          stableNetworkFailure('network_connection_denied'),
        );
        if (!response.headersSent) response.writeHead(502);
        response.end();
      });
    });
    server.on('connect', (request, client, head) => {
      void state.instance?.handleConnect(request, client, head).catch(() => {
        state.instance?.recordFailure(
          stableNetworkFailure('network_connection_denied'),
        );
        client.destroy();
      });
    });
    server.on('connection', socket => {
      state.instance?.acceptInbound(socket);
    });
    server.on('clientError', (_error, socket) => {
      state.instance?.recordFailure(stableNetworkFailure('malformed_material'));
      try {
        socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
      } catch {
        socket.destroy();
      }
    });

    await new Promise<void>((resolve, reject) => {
      const onError = () => reject(stableNetworkFailure('network_connection_denied'));
      server.once('error', onError);
      server.listen(0, '127.0.0.1', () => {
        server.off('error', onError);
        resolve();
      });
    });
    const address = server.address();
    if (!address || typeof address === 'string') {
      await closeServerBounded(server, DEFAULT_CLEANUP_TIMEOUT_MS);
      throw stableNetworkFailure('network_connection_denied');
    }
    const instance = new NodeRuntimeNetworkEgressProxy(
      server,
      admission,
      options.connect ?? defaultConnect,
      address.port,
      options,
    );
    state.instance = instance;
    server.on('error', () => {
      instance.recordFailure(stableNetworkFailure('network_connection_denied'));
      void instance.close();
    });
    instance.admittedTargets.set(targetKey(initialTarget), initialTarget);
    return instance;
  }

  async admitUrl(url: string): Promise<RuntimeAdmittedNetworkTarget> {
    this.assertOpen();
    const target = await this.admission.admitNetworkUrl(url);
    this.assertOpen();
    this.admittedTargets.set(targetKey(target), target);
    return target;
  }

  async observeUrl(url: string): Promise<RuntimeAdmittedNetworkTarget> {
    const target = await this.admitUrl(url);
    this.observedUrls.add(target.normalizedUrl);
    return target;
  }

  hasObservedUrl(url: string): boolean {
    const parsed = parseRuntimeNetworkUrl(url);
    return parsed.decision === 'allow'
      && this.observedUrls.has(parsed.target.normalizedUrl);
  }

  failure(): RuntimeHostInvocationAdmissionError | undefined {
    return this.blockedFailure;
  }

  close(): Promise<void> {
    if (this.closePromise) return this.closePromise;
    this.closePromise = this.closeOwnedResources();
    return this.closePromise;
  }

  private async closeOwnedResources(): Promise<void> {
    this.closed = true;
    clearTimeout(this.leaseTimer);
    activeAuthorities.delete(this.authority);
    for (const pending of this.pendingConnections) pending.cancelled = true;
    for (const socket of [...this.inboundSockets, ...this.outboundSockets]) {
      socket.destroy();
    }
    this.inboundSockets.clear();
    this.outboundSockets.clear();
    await closeServerBounded(this.server, this.cleanupTimeoutMs);
  }

  private assertOpen(): void {
    if (this.closed) throw stableNetworkFailure('proxy_authority_denied');
  }

  private acceptInbound(socket: Socket): void {
    socket.on('error', () => {
      this.recordFailure(stableNetworkFailure('network_connection_denied'));
      socket.destroy();
    });
    socket.once('close', () => {
      this.inboundSockets.delete(socket);
    });
    socket.setTimeout(this.idleTimeoutMs, () => {
      this.recordFailure(stableNetworkFailure('network_connection_denied'));
      socket.destroy();
    });
    if (this.closed || this.inboundSockets.size >= this.maxConnections) {
      this.recordFailure(stableNetworkFailure('network_connection_denied'));
      socket.destroy();
      return;
    }
    this.inboundSockets.add(socket);
  }

  private recordFailure(error: unknown): RuntimeHostInvocationAdmissionError {
    const stable = error instanceof RuntimeHostInvocationAdmissionError
      ? error
      : stableNetworkFailure('network_connection_denied');
    this.blockedFailure ??= stable;
    return stable;
  }

  private recordObservation(target: RuntimeAdmittedNetworkTarget): void {
    this.observedUrls.add(target.normalizedUrl);
  }

  private async targetFor(url: string): Promise<RuntimeAdmittedNetworkTarget> {
    const parsed = parseRuntimeNetworkUrl(url);
    if (parsed.decision === 'block') {
      throw new RuntimeHostInvocationAdmissionError(parsed.evidence);
    }
    const cached = this.admittedTargets.get(targetKey(parsed.target));
    const target = cached
      ? Object.freeze({
          ...cached,
          normalizedUrl: parsed.target.normalizedUrl,
          requestPath: parsed.target.requestPath,
        })
      : await this.admitUrl(url);
    this.recordObservation(target);
    return target;
  }

  private async pinnedSocket(
    target: RuntimeAdmittedNetworkTarget,
    pending: PendingConnection,
  ): Promise<Socket> {
    if (
      this.closed
      || this.pendingConnections.size >= this.maxConnections
      || this.outboundSockets.size >= this.maxConnections
    ) {
      throw stableNetworkFailure('network_connection_denied');
    }
    this.pendingConnections.add(pending);
    let late = false;
    const connectorPromise = Promise.resolve().then(() => this.connector(target));
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      const timer = setTimeout(() => {
        late = true;
        reject(stableNetworkFailure('network_connection_denied'));
      }, this.connectionTimeoutMs);
      timer.unref?.();
      void connectorPromise.finally(() => clearTimeout(timer)).catch(() => undefined);
    });
    let socket: Socket;
    try {
      socket = await Promise.race([connectorPromise, timeoutPromise]);
    } catch {
      late = true;
      void connectorPromise.then(candidate => candidate.destroy()).catch(() => undefined);
      throw stableNetworkFailure('network_connection_denied');
    } finally {
      this.pendingConnections.delete(pending);
    }
    socket.on('error', () => {
      this.recordFailure(stableNetworkFailure('network_connection_denied'));
      socket.destroy();
    });
    if (late || pending.cancelled || this.closed) {
      socket.destroy();
      throw stableNetworkFailure('network_connection_denied');
    }
    const actual = runtimeNetworkAddressIdentity(
      socket.remoteAddress,
      target.addressFamily,
    );
    const expected = runtimeNetworkAddressIdentity(
      target.selectedAddress,
      target.addressFamily,
    );
    if (!actual || actual !== expected) {
      socket.destroy();
      throw stableNetworkFailure('network_connection_denied');
    }
    socket.setTimeout(this.idleTimeoutMs, () => {
      this.recordFailure(stableNetworkFailure('network_connection_denied'));
      socket.destroy();
    });
    this.outboundSockets.add(socket);
    socket.once('close', () => {
      this.outboundSockets.delete(socket);
    });
    return socket;
  }

  private async handleHttpRequest(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const pending: PendingConnection = { cancelled: false };
    let socket: Socket | undefined;
    let pinnedAgent: Agent | undefined;
    let outbound: ClientRequest | undefined;
    let terminal = false;
    const terminate = (error?: unknown, writeFailure = false) => {
      if (terminal) return;
      terminal = true;
      pending.cancelled = true;
      if (error !== undefined) this.recordFailure(error);
      outbound?.destroy();
      pinnedAgent?.destroy();
      socket?.destroy();
      if (
        !writeFailure
        || response.destroyed
        || response.writableEnded
      ) {
        return;
      }
      try {
        if (!response.headersSent) response.writeHead(502);
        response.end();
      } catch {
        response.destroy();
      }
    };
    const cancel = () => {
      terminate(stableNetworkFailure('network_connection_denied'));
    };
    request.once('aborted', cancel);
    response.once('close', () => {
      if (!response.writableEnded) cancel();
    });
    try {
      if (
        !request.url
        || !request.method
        || !ALLOWED_METHODS.has(request.method)
        || request.headers['proxy-authorization'] !== undefined
        || request.headers.upgrade !== undefined
        || hasRequestBody(request.headers)
      ) {
        throw stableNetworkFailure('malformed_material');
      }
      const absoluteUrl = strictAbsoluteHttpUrl(request.url);
      if (!absoluteUrl) throw stableNetworkFailure('malformed_material');
      const target = await this.targetFor(absoluteUrl);
      if (target.protocol !== 'http:') {
        throw stableNetworkFailure('unsupported_url');
      }
      socket = await this.pinnedSocket(target, pending);
      if (terminal || pending.cancelled || this.closed) {
        socket.destroy();
        throw stableNetworkFailure('network_connection_denied');
      }
      const verifiedSocket = socket;
      let unexpectedRequestBytes = 0;
      request.on('data', chunk => {
        if (terminal) return;
        unexpectedRequestBytes += Buffer.byteLength(chunk);
        if (
          unexpectedRequestBytes > this.maxRequestBytes
          || unexpectedRequestBytes > 0
        ) {
          terminate(stableNetworkFailure('network_connection_denied'));
          request.destroy();
        }
      });

      pinnedAgent = new Agent({ keepAlive: false });
      pinnedAgent.createConnection = (_options, connected) => {
        connected?.(null, verifiedSocket);
        return verifiedSocket;
      };
      const requestOptions: RequestOptions = {
        method: request.method,
        hostname: target.hostname,
        port: target.port,
        path: target.requestPath,
        headers: sanitizedHeaders(request.headers, target),
        agent: pinnedAgent,
      };
      outbound = httpRequest(requestOptions, outboundResponse => {
        if (terminal) {
          outboundResponse.destroy();
          return;
        }
        const chunks: Buffer[] = [];
        let responseBytes = 0;
        outboundResponse.on('error', () => {
          if (terminal) return;
          terminate(stableNetworkFailure('network_connection_denied'), true);
        });
        outboundResponse.on('data', chunk => {
          if (terminal) return;
          const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          responseBytes += buffer.byteLength;
          if (responseBytes > this.maxResponseBytes) {
            outboundResponse.destroy();
            terminate(stableNetworkFailure('network_connection_denied'), true);
            return;
          }
          chunks.push(buffer);
        });
        outboundResponse.once('end', () => {
          if (terminal) return;
          try {
            const body = Buffer.concat(chunks);
            const headers = sanitizedHeaders(outboundResponse.headers);
            delete headers['content-length'];
            headers['content-length'] = String(body.byteLength);
            response.writeHead(outboundResponse.statusCode ?? 502, headers);
            response.end(request.method === 'HEAD' ? undefined : body);
            terminate();
          } catch {
            terminate(stableNetworkFailure('network_connection_denied'), true);
          }
        });
      });
      outbound.on('error', () => {
        if (terminal) return;
        terminate(stableNetworkFailure('network_connection_denied'), true);
      });
      outbound.end();
    } catch (error) {
      if (terminal) return;
      terminate(error, true);
    }
  }

  private async handleConnect(
    request: IncomingMessage,
    client: Duplex,
    head: Buffer,
  ): Promise<void> {
    const pending: PendingConnection = { cancelled: false };
    const cancelPending = () => {
      pending.cancelled = true;
    };
    client.once('close', cancelPending);
    client.once('error', cancelPending);
    try {
      if (
        request.method !== 'CONNECT'
        || !request.url
        || request.headers['proxy-authorization'] !== undefined
        || request.headers.upgrade !== undefined
      ) {
        throw stableNetworkFailure('malformed_material');
      }
      const url = strictConnectUrl(request.url);
      if (!url) throw stableNetworkFailure('malformed_material');
      const target = await this.targetFor(url);
      const outbound = await this.pinnedSocket(target, pending);
      if (pending.cancelled || this.closed) {
        outbound.destroy();
        throw stableNetworkFailure('network_connection_denied');
      }

      let terminated = false;
      let tunnelBytes = 0;
      let idleTimer: ReturnType<typeof setTimeout>;
      const totalTimer = setTimeout(
        () => terminate(true),
        this.connectionTimeoutMs,
      );
      const terminate = (record = false) => {
        if (terminated) return;
        terminated = true;
        clearTimeout(idleTimer);
        clearTimeout(totalTimer);
        if (record) {
          this.recordFailure(stableNetworkFailure('network_connection_denied'));
        }
        client.destroy();
        outbound.destroy();
      };
      const resetIdle = () => {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => terminate(true), this.idleTimeoutMs);
        idleTimer.unref?.();
      };
      const forward = (source: Duplex, destination: Duplex, chunk: Buffer) => {
        if (terminated) return;
        tunnelBytes += chunk.byteLength;
        if (tunnelBytes > this.maxTunnelBytes) {
          terminate(true);
          return;
        }
        try {
          if (!destination.write(chunk)) {
            source.pause();
            destination.once('drain', () => {
              if (!terminated) source.resume();
            });
          }
          resetIdle();
        } catch {
          terminate(true);
        }
      };
      client.on('error', () => terminate(true));
      outbound.on('error', () => terminate(true));
      client.once('end', () => terminate());
      outbound.once('end', () => terminate());
      client.once('close', () => terminate());
      outbound.once('close', () => terminate());
      client.on('data', chunk => forward(client, outbound, Buffer.from(chunk)));
      outbound.on('data', chunk => forward(outbound, client, Buffer.from(chunk)));
      idleTimer = setTimeout(() => terminate(true), this.idleTimeoutMs);
      idleTimer.unref?.();
      totalTimer.unref?.();

      if (head.byteLength > this.maxTunnelBytes) {
        terminate(true);
        return;
      }
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head.byteLength > 0) forward(client, outbound, head);
    } catch (error) {
      this.recordFailure(error);
      try {
        client.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
      } catch {
        client.destroy();
      }
    }
  }
}

export function isActiveRuntimeNetworkEgressProxyAuthority(
  authority: unknown,
  serverUrl?: string,
): authority is RuntimeNetworkEgressProxyAuthority {
  if (
    !authority
    || typeof authority !== 'object'
    || !activeAuthorities.has(authority)
  ) {
    return false;
  }
  try {
    const descriptor = Object.getOwnPropertyDescriptor(authority, 'serverUrl');
    return Boolean(
      descriptor
      && 'value' in descriptor
      && typeof descriptor.value === 'string'
      && (serverUrl === undefined || descriptor.value === serverUrl),
    );
  } catch {
    return false;
  }
}

export async function openRuntimeNetworkEgressProxy(
  initialUrl: string,
  options: RuntimeNetworkEgressProxyOptions = {},
): Promise<RuntimeNetworkEgressProxy> {
  return NodeRuntimeNetworkEgressProxy.open(initialUrl, options);
}
