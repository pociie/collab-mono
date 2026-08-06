import 'reflect-metadata';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import { InvitationRedemptionService } from '../../../application/security-control/invitation-redemption.service.js';
import type {
  RedeemInvitationAcceptedDto,
  RedeemInvitationRequestDto,
} from '../../../application/security-control/security-http.contracts.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { safeHttpException } from './security/safe-http-error.js';
import { setNormalSessionCookie } from './security/security-cookies.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { hasExactTrustedOrigin } from './security/trusted-origin.js';

@Controller('auth/invitations')
export class InvitationRedemptionController {
  constructor(
    @Inject(InvitationRedemptionService)
    private readonly invitations: InvitationRedemptionService,
    @Inject(SecurityHttpPolicy) private readonly policy: SecurityHttpPolicy,
  ) {}

  @Post('redeem')
  @HttpCode(200)
  async redeem(
    @Body() body: RedeemInvitationRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<RedeemInvitationAcceptedDto> {
    response.setHeader('Cache-Control', 'private, no-store');
    if (!hasExactTrustedOrigin(request, this.policy.trustedOrigins)) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }

    const result = await this.invitations.redeem(body?.code, clientKey(request));
    if (result.outcome !== 'accepted') {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'invitation.redeem-failed', true);
    }
    setNormalSessionCookie(response, result.session.token, result.session.expiresAt, {
      secure: this.policy.secureCookies,
    });
    return { outcome: 'accepted' };
  }
}

function clientKey(request: SecurityHttpRequest): string {
  const candidate = request.ip ?? request.socket?.remoteAddress ?? 'unknown-client';
  return candidate.slice(0, 256);
}
