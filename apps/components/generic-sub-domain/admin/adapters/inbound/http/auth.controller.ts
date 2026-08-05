import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { AdminSecurityApplicationService } from '../../../application/security-control/admin-security-application.service.js';
import type {
  AuthSessionDto,
  AuthUserDto,
  DevPickerLoginRequestDto,
} from '../../../application/security-control/security-http.contracts.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { safeHttpException } from './security/safe-http-error.js';
import {
  clearNormalSessionCookies,
  NORMAL_SESSION_COOKIE,
  readCookie,
  setNormalSessionCookie,
} from './security/security-cookies.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { hasExactTrustedOrigin } from './security/trusted-origin.js';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AdminSecurityApplicationService)
    private readonly security: AdminSecurityApplicationService,
    @Inject(SecurityHttpPolicy) private readonly policy: SecurityHttpPolicy,
  ) {}

  @Get('users')
  async listUsers(
    @Res({ passthrough: true }) response?: SecurityHttpResponse,
  ): Promise<{ readonly users: readonly AuthUserDto[] }> {
    this.requireDevPicker();
    response?.setHeader('Cache-Control', 'private, no-store');
    return { users: await this.security.listDevPickerUsers() };
  }

  @Get('session')
  async getSession(
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<AuthSessionDto> {
    response.setHeader('Cache-Control', 'private, no-store');
    const token = readCookie(request.headers.cookie, NORMAL_SESSION_COOKIE);
    const projection = await this.security.readSession(token);
    if (!projection.authenticated && token) {
      clearNormalSessionCookies(response, { secure: this.policy.secureCookies });
    }
    return projection;
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: DevPickerLoginRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<AuthSessionDto> {
    this.requireDevPicker();
    this.requireTrustedOrigin(request);
    response.setHeader('Cache-Control', 'private, no-store');
    const userId = body?.userId?.trim();
    if (!userId) {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }

    const issued = await this.security.issueDevPickerSession(userId);
    if (!issued) this.throwNotFound();
    setNormalSessionCookie(response, issued.token, issued.expiresAt, {
      secure: this.policy.secureCookies,
    });
    return issued.projection;
  }

  @Post('logout')
  @HttpCode(200)
  logout(
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): AuthSessionDto {
    this.requireTrustedOrigin(request);
    const token = readCookie(request.headers.cookie, NORMAL_SESSION_COOKIE);
    this.security.revokeSession(token);
    clearNormalSessionCookies(response, { secure: this.policy.secureCookies });
    return { authenticated: false };
  }

  private requireDevPicker(): void {
    if (this.policy.authMode !== 'dev-picker') this.throwNotFound();
  }

  private requireTrustedOrigin(request: SecurityHttpRequest): void {
    if (!hasExactTrustedOrigin(request, this.policy.trustedOrigins)) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
  }

  private throwNotFound(): never {
    throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  }
}
