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

const SESSION_COOKIE = 'collab_user_id';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

interface HeaderRequest {
  headers: {
    cookie?: string | string[];
  };
}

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

function parseCookie(header: string | string[] | undefined, key: string): string | undefined {
  const raw = Array.isArray(header) ? header.join(';') : header;
  if (!raw) return undefined;

  for (const part of raw.split(';')) {
    const [name, ...valueParts] = part.trim().split('=');
    if (name !== key) continue;
    const value = valueParts.join('=');
    return value ? decodeURIComponent(value) : undefined;
  }
  return undefined;
}

function sessionCookie(userId: string): string {
  return [
    `${SESSION_COOKIE}=${encodeURIComponent(userId)}`,
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    'SameSite=Lax',
    'HttpOnly',
  ].join('; ');
}

function expiredSessionCookie(): string {
  return [`${SESSION_COOKIE}=`, 'Path=/', 'Max-Age=0', 'SameSite=Lax', 'HttpOnly'].join('; ');
}

@Controller('auth')
export class AuthController {
  constructor(@Inject(TeamStorageSession) private readonly teamSession: TeamStorageSession) {}

  @Get('users')
  async listUsers(): Promise<{ users: AuthUserDto[] }> {
    return { users: await this.users() };
  }

  @Get('session')
  async getSession(@Req() request: HeaderRequest): Promise<AuthSessionDto> {
    const userId = parseCookie(request.headers.cookie, SESSION_COOKIE);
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

    response.setHeader('Set-Cookie', sessionCookie(user.userId));
    return { authenticated: true, user };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) response: HeaderResponse): AuthSessionDto {
    response.setHeader('Set-Cookie', expiredSessionCookie());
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

    return [...byUser.values()].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  private async findUser(userId: string): Promise<AuthUserDto | undefined> {
    const users = await this.users();
    return users.find(user => user.userId === userId);
  }
}
