import 'reflect-metadata';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  InvitationAdministrationService,
  type InvitationAdministrationFailure,
} from '../../../application/security-control/invitation-administration.service.js';
import type {
  IssueInvitationRequestDto,
  InvitationRecoveryResultDto,
  OneTimeInvitationCodeDto,
  RevisionGuardDto,
  TeamInvitationAdministrationItemDto,
  TeamInvitationsAdministrationDto,
} from '../../../application/security-control/security-http.contracts.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { safeHttpException } from './security/safe-http-error.js';
import { NORMAL_SESSION_COOKIE, readCookie } from './security/security-cookies.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { hasExactTrustedOrigin } from './security/trusted-origin.js';

@Controller('admin/teams/:teamId/invitations')
export class InvitationAdministrationController {
  constructor(
    @Inject(InvitationAdministrationService)
    private readonly invitations: InvitationAdministrationService,
    @Inject(SecurityHttpPolicy) private readonly policy: SecurityHttpPolicy,
  ) {}

  @Get()
  async list(
    @Param('teamId') teamId: string,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<TeamInvitationsAdministrationDto> {
    noStore(response);
    const result = await this.invitations.list(sessionToken(request), teamId);
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  @Post()
  @HttpCode(200)
  async issue(
    @Param('teamId') teamId: string,
    @Body() body: IssueInvitationRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<OneTimeInvitationCodeDto> {
    this.requireTrustedOrigin(request);
    noStore(response);
    const result = await this.invitations.issue(sessionToken(request), teamId, body ?? {});
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  @Post(':inviteId/rotate')
  @HttpCode(200)
  async rotate(
    @Param('teamId') teamId: string,
    @Param('inviteId') inviteId: string,
    @Body() body: RevisionGuardDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<OneTimeInvitationCodeDto> {
    this.requireTrustedOrigin(request);
    noStore(response);
    const result = await this.invitations.rotate(
      sessionToken(request),
      teamId,
      inviteId,
      body?.expectedRevision ?? -1,
    );
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  @Delete(':inviteId')
  @HttpCode(200)
  async revoke(
    @Param('teamId') teamId: string,
    @Param('inviteId') inviteId: string,
    @Body() body: RevisionGuardDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<TeamInvitationAdministrationItemDto> {
    this.requireTrustedOrigin(request);
    noStore(response);
    const result = await this.invitations.revoke(
      sessionToken(request),
      teamId,
      inviteId,
      body?.expectedRevision ?? -1,
    );
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  @Post(':inviteId/recover')
  @HttpCode(200)
  async recover(
    @Param('teamId') teamId: string,
    @Param('inviteId') inviteId: string,
    @Body() body: RevisionGuardDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<InvitationRecoveryResultDto> {
    this.requireTrustedOrigin(request);
    noStore(response);
    const result = await this.invitations.recover(
      sessionToken(request),
      teamId,
      inviteId,
      body?.expectedRevision ?? -1,
    );
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  private requireTrustedOrigin(request: SecurityHttpRequest): void {
    if (!hasExactTrustedOrigin(request, this.policy.trustedOrigins)) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
  }
}

function sessionToken(request: SecurityHttpRequest): string | undefined {
  return readCookie(request.headers.cookie, NORMAL_SESSION_COOKIE);
}

function noStore(response: SecurityHttpResponse): void {
  response.setHeader('Cache-Control', 'private, no-store');
}

function fail(outcome: InvitationAdministrationFailure): never {
  if (outcome === 'unauthenticated') {
    throw safeHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
  }
  if (outcome === 'forbidden') {
    throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
  }
  if (outcome === 'not-found') {
    throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  }
  if (outcome === 'invalid') {
    throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
  }
  if (outcome === 'conflict') {
    throw safeHttpException(HttpStatus.CONFLICT, 'invitation.conflict');
  }
  throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'internal.unavailable', true);
}
