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
  Patch,
  Req,
  Res,
} from '@nestjs/common';
import {
  MemberAdministrationService,
  type MemberAdministrationFailure,
} from '../../../application/security-control/member-administration.service.js';
import type {
  ChangeMemberRoleRequestDto,
  TeamMembersAdministrationDto,
} from '../../../application/security-control/security-http.contracts.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { safeHttpException } from './security/safe-http-error.js';
import { NORMAL_SESSION_COOKIE, readCookie } from './security/security-cookies.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { hasExactTrustedOrigin } from './security/trusted-origin.js';

@Controller('admin/teams/:teamId/members')
export class MemberAdministrationController {
  constructor(
    @Inject(MemberAdministrationService)
    private readonly members: MemberAdministrationService,
    @Inject(SecurityHttpPolicy) private readonly policy: SecurityHttpPolicy,
  ) {}

  @Get()
  async list(
    @Param('teamId') teamId: string,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<TeamMembersAdministrationDto> {
    noStore(response);
    const result = await this.members.list(sessionToken(request), teamId);
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  @Patch(':userId')
  @HttpCode(200)
  async changeRole(
    @Param('teamId') teamId: string,
    @Param('userId') userId: string,
    @Body() body: ChangeMemberRoleRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<TeamMembersAdministrationDto> {
    this.requireTrustedOrigin(request);
    noStore(response);
    const result = await this.members.changeRole(sessionToken(request), teamId, userId, body?.role);
    if (result.outcome !== 'available') fail(result.outcome);
    return result.value;
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('teamId') teamId: string,
    @Param('userId') userId: string,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<void> {
    this.requireTrustedOrigin(request);
    noStore(response);
    const result = await this.members.remove(sessionToken(request), teamId, userId);
    if (result.outcome !== 'available') fail(result.outcome);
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

function fail(outcome: MemberAdministrationFailure): never {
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
    throw safeHttpException(HttpStatus.CONFLICT, 'member.conflict');
  }
  throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'internal.unavailable', true);
}
