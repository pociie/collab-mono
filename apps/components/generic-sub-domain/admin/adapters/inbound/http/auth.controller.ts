import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
  Inject,
} from '@nestjs/common';
import { TeamStorageSession } from '../../outbound/storage/team-storage-session.js';
import {
  authenticatedUserId,
  createAuthSessionCookie,
  createExpiredAuthSessionCookie,
  type CookieHeaderRequest,
} from './auth-session.js';

interface HeaderResponse {
  setHeader(name: string, value: string | string[]): void;
}

interface LoginBody {
  userId?: string;
}

export interface AuthUserDto {
  userId: string;
  displayName: string;
  activeTeamIds: string[];
}

export type AuthSessionDto = { authenticated: true; user: AuthUserDto } | { authenticated: false };

@Controller('auth')
export class AuthController {
  constructor(@Inject(TeamStorageSession) private readonly teamSession: TeamStorageSession) {}

  @Get('users')
  async listUsers(): Promise<{ users: AuthUserDto[] }> {
    return { users: await this.users() };
  }

  @Get('session')
  async getSession(@Req() request: CookieHeaderRequest): Promise<AuthSessionDto> {
    const userId = authenticatedUserId(request);
    if (!userId) return { authenticated: false };

    const user = await this.findUser(userId);
    if (!user) return { authenticated: false };

    return { authenticated: true, user };
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: LoginBody,
    @Res({ passthrough: true }) response: HeaderResponse,
  ): Promise<AuthSessionDto> {
    const userId = body?.userId?.trim();
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }

    const user = await this.findUser(userId);
    if (!user) {
      throw new HttpException(`user "${userId}" is not available`, HttpStatus.NOT_FOUND);
    }

    response.setHeader('Set-Cookie', createAuthSessionCookie(user.userId));
    return { authenticated: true, user };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) response: HeaderResponse): AuthSessionDto {
    response.setHeader('Set-Cookie', createExpiredAuthSessionCookie());
    return { authenticated: false };
  }

  private async users(): Promise<AuthUserDto[]> {
    await this.teamSession.ensureFresh();
    const byUser = new Map<string, AuthUserDto>();

    for (const team of this.teamSession.allTeams()) {
      for (const member of team.members) {
        const existing = byUser.get(member.userId);
        if (existing) {
          existing.activeTeamIds.push(team.id);
          continue;
        }

        byUser.set(member.userId, {
          userId: member.userId,
          displayName: member.displayName,
          activeTeamIds: [team.id],
        });
      }
    }

    const developmentUserId = process.env.COLLAB_DEVELOPMENT_USER_ID?.trim();
    if (developmentUserId && process.env.NODE_ENV !== 'production' && !byUser.has(developmentUserId)) {
      byUser.set(developmentUserId, {
        userId: developmentUserId,
        displayName: process.env.COLLAB_DEVELOPMENT_USER_NAME?.trim() || 'Local Developer',
        activeTeamIds: [],
      });
    }

    return [...byUser.values()].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  private async findUser(userId: string): Promise<AuthUserDto | undefined> {
    const users = await this.users();
    return users.find(user => user.userId === userId);
  }
}
