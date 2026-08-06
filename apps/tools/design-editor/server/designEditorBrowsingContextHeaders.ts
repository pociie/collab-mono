import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';

/**
 * Isolation headers for the dedicated Design Editor origin. COOP severs the
 * opener browsing-context group after the pre-opened popup navigates here;
 * launch settings and display preferences have already been supplied in the
 * validated, non-secret launch URL.
 */
export function createDesignEditorBrowsingContextHeadersMiddleware(): Connect.HandleFunction {
  return (_req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
    res.setHeader(
      'Content-Security-Policy',
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
    );
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    );
    res.setHeader('Origin-Agent-Cluster', '?1');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    next();
  };
}
