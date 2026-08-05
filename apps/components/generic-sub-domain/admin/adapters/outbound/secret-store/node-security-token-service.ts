import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type {
  IssuedSecurityToken,
  SecurityTokenService,
} from '../../../application/security-control/ports/security-token-service.js';

export class NodeSecurityTokenService implements SecurityTokenService {
  issueOpaqueToken(): IssuedSecurityToken {
    const token = randomBytes(32).toString('base64url');
    return { token, digest: this.digest(token) };
  }

  digest(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('base64url');
  }

  issueIdentifier(prefix: string): string {
    return `${prefix}_${randomUUID()}`;
  }
}
