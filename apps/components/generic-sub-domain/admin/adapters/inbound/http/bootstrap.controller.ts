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
  BootstrapCompletionDto,
  BootstrapDirectoryRequestDto,
  BootstrapOperationProgressDto,
  BootstrapStorageTestRequestDto,
  BootstrapStatusDto,
  BootstrapUnlockRequestDto,
  CompleteBootstrapRequestDto,
  ResumeBootstrapOperationRequestDto,
  SetupProgressDto,
  StorageAdministrationDto,
} from '../../../application/security-control/security-http.contracts.js';
import type { SecurityHttpRequest, SecurityHttpResponse } from './security/http-types.js';
import { safeHttpException } from './security/safe-http-error.js';
import {
  clearSetupSessionCookie,
  readCookie,
  SETUP_SESSION_COOKIE,
  setBootstrapCompletionCookies,
  setSetupSessionCookie,
} from './security/security-cookies.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { hasExactTrustedOrigin } from './security/trusted-origin.js';

@Controller('bootstrap')
export class BootstrapController {
  constructor(
    @Inject(AdminSecurityApplicationService)
    private readonly security: AdminSecurityApplicationService,
    @Inject(SecurityHttpPolicy) private readonly policy: SecurityHttpPolicy,
  ) {}

  @Get('status')
  getStatus(@Res({ passthrough: true }) response?: SecurityHttpResponse): BootstrapStatusDto {
    response?.setHeader('Cache-Control', 'no-store');
    try {
      return this.security.readBootstrapStatus();
    } catch {
      throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'internal.unavailable', true);
    }
  }

  @Post('unlock')
  @HttpCode(200)
  unlock(
    @Body() body: BootstrapUnlockRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): SetupProgressDto {
    this.requireTrustedOrigin(request);
    const result = this.security.claimBootstrap(body?.bootstrapToken ?? '');
    if (result.outcome === 'phase-conflict') {
      throw safeHttpException(HttpStatus.CONFLICT, 'bootstrap.phase-conflict');
    }
    if (result.outcome === 'token-rejected') {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'bootstrap.token-rejected');
    }

    setSetupSessionCookie(response, result.setupToken, result.setupExpiresAt, {
      secure: this.policy.secureCookies,
    });
    return result.progress;
  }

  @Get('setup')
  getSetup(
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): SetupProgressDto {
    const token = readCookie(request.headers.cookie, SETUP_SESSION_COOKIE);
    const result = this.security.lookupSetup(token);
    if (result.outcome === 'available') return result.progress;

    clearSetupSessionCookie(response, { secure: this.policy.secureCookies });
    if (result.outcome === 'phase-conflict') {
      throw safeHttpException(HttpStatus.CONFLICT, 'bootstrap.phase-conflict');
    }
    throw safeHttpException(HttpStatus.UNAUTHORIZED, 'bootstrap.setup-expired');
  }

  @Post('team')
  @HttpCode(200)
  async provisionDirectory(
    @Body() body: BootstrapDirectoryRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<BootstrapOperationProgressDto> {
    this.requireTrustedOrigin(request);
    const setupToken = readCookie(request.headers.cookie, SETUP_SESSION_COOKIE);
    const result = await this.security.provisionBootstrapDirectory(setupToken, body ?? {});
    if (result.outcome === 'available') return result.progress;
    if (result.outcome === 'expired') {
      clearSetupSessionCookie(response, { secure: this.policy.secureCookies });
      throw safeHttpException(HttpStatus.UNAUTHORIZED, 'bootstrap.setup-expired');
    }
    if (result.outcome === 'unavailable') {
      throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'storage.unavailable', true);
    }
    throw safeHttpException(HttpStatus.CONFLICT, 'bootstrap.phase-conflict');
  }

  @Post('team/resume')
  @HttpCode(200)
  async resumeDirectory(
    @Body() body: ResumeBootstrapOperationRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<BootstrapOperationProgressDto> {
    this.requireTrustedOrigin(request);
    const operationId = body?.operationId?.trim();
    const expectedRevision = body?.expectedRevision;
    if (!operationId || !Number.isSafeInteger(expectedRevision) || (expectedRevision ?? -1) < 1) {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }
    const setupToken = readCookie(request.headers.cookie, SETUP_SESSION_COOKIE);
    const result = await this.security.resumeBootstrapDirectory(
      setupToken,
      operationId,
      expectedRevision as number,
    );
    if (result.outcome === 'available') return result.progress;
    if (result.outcome === 'expired') {
      clearSetupSessionCookie(response, { secure: this.policy.secureCookies });
      throw safeHttpException(HttpStatus.UNAUTHORIZED, 'bootstrap.setup-expired');
    }
    if (result.outcome === 'unavailable') {
      throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'storage.unavailable', true);
    }
    throw safeHttpException(HttpStatus.CONFLICT, 'bootstrap.phase-conflict');
  }

  @Post('storage/test')
  @HttpCode(200)
  async testStorage(
    @Body() body: BootstrapStorageTestRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<StorageAdministrationDto> {
    this.requireTrustedOrigin(request);
    const setupToken = readCookie(request.headers.cookie, SETUP_SESSION_COOKIE);
    const result = await this.security.testAndSaveBootstrapStorage(setupToken, body ?? {});
    if (result.outcome === 'saved') return result.storage;
    if (result.outcome === 'expired') {
      clearSetupSessionCookie(response, { secure: this.policy.secureCookies });
      throw safeHttpException(HttpStatus.UNAUTHORIZED, 'bootstrap.setup-expired');
    }
    if (result.outcome === 'invalid') {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }
    if (result.outcome === 'unavailable') {
      throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'storage.unavailable', true);
    }
    throw safeHttpException(HttpStatus.BAD_GATEWAY, 'storage.unavailable', true);
  }

  @Post('complete')
  @HttpCode(200)
  async complete(
    @Body() body: CompleteBootstrapRequestDto,
    @Req() request: SecurityHttpRequest,
    @Res({ passthrough: true }) response: SecurityHttpResponse,
  ): Promise<BootstrapCompletionDto> {
    this.requireTrustedOrigin(request);
    response.setHeader('Cache-Control', 'private, no-store');
    const operationId = body?.operationId?.trim();
    const expectedRevision = body?.expectedRevision;
    if (!operationId || !Number.isSafeInteger(expectedRevision) || (expectedRevision ?? -1) < 0) {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }

    const setupToken = readCookie(request.headers.cookie, SETUP_SESSION_COOKIE);
    const result = await this.security.completeBootstrap(
      setupToken,
      operationId,
      expectedRevision as number,
    );
    if (result.outcome === 'expired') {
      clearSetupSessionCookie(response, { secure: this.policy.secureCookies });
      throw safeHttpException(HttpStatus.UNAUTHORIZED, 'bootstrap.setup-expired');
    }
    if (result.outcome === 'conflict') {
      throw safeHttpException(HttpStatus.CONFLICT, 'bootstrap.phase-conflict');
    }

    setBootstrapCompletionCookies(response, result.session.token, result.session.expiresAt, {
      secure: this.policy.secureCookies,
    });
    response.setHeader('Cache-Control', 'no-store');
    return {
      session: result.session.projection,
      recoveryCode: result.recoveryCode,
    };
  }

  private requireTrustedOrigin(request: SecurityHttpRequest): void {
    if (!hasExactTrustedOrigin(request, this.policy.trustedOrigins)) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
  }
}
