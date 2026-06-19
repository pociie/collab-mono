# 인증 시스템 재설계 — OAuth 2.0 + MFA

> **문서 상태:** 승인됨  
> **담당 팀:** Platform Engineering  
> **작성자:** 박성호 (Tech Lead)  
> **작성일:** 2026-05-20  
> **목표 버전:** Pebble v2.2

---

## 목차

1. [현재 인증 시스템 분석](#1-현재-인증-시스템-분석)
2. [보안 취약점 및 문제점](#2-보안-취약점-및-문제점)
3. [신규 인증 아키텍처](#3-신규-인증-아키텍처)
4. [OAuth 2.0 통합](#4-oauth-20-통합)
5. [MFA 구현](#5-mfa-구현)
6. [세션 관리 전략](#6-세션-관리-전략)
7. [API 설계](#7-api-설계)
8. [마이그레이션 계획](#8-마이그레이션-계획)
9. [보안 감사 체크리스트](#9-보안-감사-체크리스트)
10. [테스트 전략](#10-테스트-전략)

---

## 1. 현재 인증 시스템 분석

### 1.1 현재 스택

```
인증 방식: 이메일 + 비밀번호 (bcrypt hashing)
세션: JWT (HS256, 만료 24시간)
리프레시: Rolling refresh token (Redis 저장)
소셜 로그인: Google OAuth 2.0 (부분 구현)
MFA: 미구현
비밀번호 정책: 최소 8자, 특수문자 없음
```

### 1.2 사용자 세그먼트별 인증 현황

| 세그먼트 | 비율 | 주요 이슈 |
|---|---|---|
| 이메일+비밀번호 | 67% | 비밀번호 재사용, 약한 정책 |
| Google SSO | 31% | 계정 연결 관리 복잡 |
| GitHub SSO | 2% | 제한적 지원 |

---

## 2. 보안 취약점 및 문제점

<!-- collab:anchor id="src-security-issues" -->

### 2.1 확인된 취약점

> ⚠️ **보안 민감 문서** — 배포 범위를 팀 내로 제한합니다.

#### CVE 분류 기준 취약점

```
HIGH:
  [AUTH-001] JWT secret이 환경변수로만 관리됨 (Key rotation 미지원)
  [AUTH-002] 리프레시 토큰 탈취 시 즉시 무효화 불가
  [AUTH-003] 로그인 실패 횟수 제한 없음 (브루트포스 취약)

MEDIUM:
  [AUTH-004] Google OAuth state 파라미터 검증 미흡 (CSRF 가능)
  [AUTH-005] 비밀번호 정책 약함 (사전 공격 취약)
  [AUTH-006] 세션 고정 공격(Session Fixation) 방어 없음

LOW:
  [AUTH-007] 로그인 이벤트 감사 로그 불충분
  [AUTH-008] 비활성 세션 자동 만료 없음
```

### 2.2 사용자 영향

```
비밀번호 재사용 비율 (추정): ~43%
비밀번호 분실로 인한 CS 문의: 월 평균 89건
의심스러운 로그인 감지 실패: 복수 IP 동시 로그인 미탐지
```

### 2.3 규정 준수 미달 항목

- [ ] SOC2 Type II: MFA 강제화 요구사항 미충족
- [ ] GDPR Art. 32: 적절한 기술적 보안 조치 미비
- [ ] ISO 27001 A.9.4.3: 비밀번호 관리 정책 미비

---

## 3. 신규 인증 아키텍처

<!-- collab:anchor id="src-new-architecture" -->

### 3.1 설계 원칙

1. **Zero Trust** — 모든 요청은 검증한다
2. **최소 권한** — 필요한 범위의 권한만 부여
3. **Defense in Depth** — 단일 실패점 없음
4. **감사 가능성** — 모든 인증 이벤트 추적 가능

### 3.2 전체 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                        클라이언트                             │
│   Browser / Mobile App / CLI                                 │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Gateway                              │
│   Rate Limiting │ WAF │ SSL Termination                      │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼────────────────┐
         ▼               ▼                ▼
  ┌─────────────┐ ┌─────────────┐ ┌─────────────────┐
  │ Auth Service│ │ User Service│ │  MFA Service    │
  │  (새로 설계)│ │             │ │ (TOTP/WebAuthn) │
  └──────┬──────┘ └─────────────┘ └────────┬────────┘
         │                                  │
         ▼                                  ▼
  ┌─────────────────────────────────────────────────┐
  │              Token Store (Redis Cluster)         │
  │  Access Token │ Refresh Token │ MFA Challenge    │
  └─────────────────────────────────────────────────┘
```

### 3.3 토큰 전략

#### Access Token (JWT RS256)

```json
{
  "header": {
    "alg": "RS256",
    "typ": "JWT",
    "kid": "key-2026-06-01"
  },
  "payload": {
    "sub": "user_abc123",
    "iss": "https://auth.pebble.app",
    "aud": ["https://api.pebble.app"],
    "exp": 1717430400,
    "iat": 1717426800,
    "jti": "jwt_unique_id",
    "scope": "read write",
    "tid": "team_xyz",
    "mfa": true,
    "session_id": "sess_abcdef"
  }
}
```

> **변경 사항:** HS256 → RS256  
> **이유:** 공개키로 검증 가능, Key rotation 지원, 감사 용이성

#### Refresh Token

```typescript
interface RefreshToken {
  id: string;                    // UUID v4
  userId: string;
  sessionId: string;
  familyId: string;              // Refresh Token Rotation 추적용
  createdAt: Date;
  expiresAt: Date;               // 30일
  lastUsedAt: Date;
  deviceInfo: {
    userAgent: string;
    ip: string;
    fingerprint: string;
  };
  revoked: boolean;
  revokedReason?: 'LOGOUT' | 'SUSPICIOUS' | 'ADMIN' | 'EXPIRED';
}
```

### 3.4 Refresh Token Rotation

```
1. Client: POST /auth/refresh { refreshToken: "rt_old" }
2. Server: rt_old 검증
   - 유효하면: 새 rt_new 생성 + rt_old 무효화
   - rt_old가 이미 사용된 기록이 있으면: Family 전체 무효화 (탈취 감지)
3. Server: { accessToken, refreshToken: "rt_new" } 반환
4. Client: rt_new 저장
```

```mermaid
sequenceDiagram
  Client->>Auth: POST /auth/refresh (rt_old)
  Auth->>Redis: rt_old 존재 여부 확인
  alt rt_old 유효
    Auth->>Redis: rt_new 저장, rt_old 무효화
    Auth->>Client: { accessToken, refreshToken: rt_new }
  else rt_old 이미 사용됨 (탈취 감지)
    Auth->>Redis: familyId 전체 무효화
    Auth->>Client: 401 + 재로그인 요구
    Auth->>Slack: 보안 알림 발송
  end
```

---

## 4. OAuth 2.0 통합

<!-- collab:anchor id="src-oauth-integration" -->

### 4.1 지원 Identity Provider

| IDP | 방식 | 우선순위 | 상태 |
|---|---|---|---|
| Google Workspace | OIDC | 1차 | 구현 예정 |
| GitHub | OAuth 2.0 | 1차 | 개선 예정 |
| Microsoft Azure AD | OIDC | 2차 | 계획됨 |
| SAML 2.0 (Enterprise) | SAML | 3차 | 장기 계획 |

### 4.2 PKCE 플로우 (Authorization Code with PKCE)

```
[브라우저]                    [Pebble Backend]              [Google]
    |                               |                           |
    |-- 로그인 클릭 (Google 선택) -->|                           |
    |<-- code_verifier 생성 요청 ---|                           |
    |   code_verifier = random(32)  |                           |
    |   code_challenge = SHA256(cv) |                           |
    |-- GET /oauth/authorize ------>|                           |
    |   ?provider=google            |                           |
    |   &code_challenge=...         |                           |
    |<-- redirect to Google --------|                           |
    |                               |                           |
    |-- Google Auth request ---------------------------------------->|
    |<-- Google consent screen ------------------------------------|
    |-- User approves -------------------------------------------->|
    |<-- authorization_code (short-lived) -------------------------|
    |                               |                           |
    |-- GET /oauth/callback -------->|                           |
    |   ?code=auth_code             |                           |
    |   &state=csrf_token           |                           |
    |   &code_verifier=cv           |                           |
    |                          [검증: state, code_verifier]      |
    |                               |-- POST /token ----------->|
    |                               |   { code, cv, client_id } |
    |                               |<-- { access_token, id_token }
    |                               |                           |
    |                          [id_token 검증]                  |
    |                          [사용자 조회/생성]                |
    |                          [Pebble JWT 발급]                 |
    |<-- Set-Cookie: session --------|                           |
    |<-- redirect to dashboard ------|                           |
```

### 4.3 State 파라미터 검증 강화

```typescript
// State: nonce + CSRF 토큰 조합
interface OAuthState {
  nonce: string;           // 64바이트 random hex
  returnUrl: string;       // 로그인 후 리다이렉트 URL
  provider: string;
  timestamp: number;       // 만료 체크용 (5분)
}

const generateState = (returnUrl: string, provider: string): string => {
  const state: OAuthState = {
    nonce: crypto.randomBytes(32).toString('hex'),
    returnUrl: sanitizeUrl(returnUrl),  // Open Redirect 방지
    provider,
    timestamp: Date.now(),
  };
  // Redis에 nonce 저장 (TTL: 5분)
  return Buffer.from(JSON.stringify(state)).toString('base64url');
};

const verifyState = async (receivedState: string): Promise<OAuthState> => {
  const state = JSON.parse(Buffer.from(receivedState, 'base64url').toString()) as OAuthState;

  // 1. 타임스탬프 검증 (5분 이내)
  if (Date.now() - state.timestamp > 5 * 60 * 1000) {
    throw new AuthError('STATE_EXPIRED', 'OAuth state has expired');
  }

  // 2. nonce 검증 (Redis 조회 + 삭제, 1회성)
  const exists = await redis.getdel(`oauth:nonce:${state.nonce}`);
  if (!exists) {
    throw new AuthError('STATE_INVALID', 'OAuth state nonce invalid or reused');
  }

  return state;
};
```

### 4.4 계정 연결 로직

```typescript
type AccountLinkStrategy =
  | 'AUTO_LINK_BY_EMAIL'    // 같은 이메일이면 자동 연결
  | 'REQUIRE_PASSWORD'       // 비밀번호 확인 후 연결
  | 'ALWAYS_CREATE_NEW';     // 항상 새 계정 생성

interface AccountLinkResult {
  action: 'LINKED' | 'CREATED' | 'EXISTING';
  userId: string;
  provider: string;
  providerAccountId: string;
}

// 연결 전략 우선순위
// 1. 기존 연결된 계정이 있으면 → 해당 계정으로 로그인 (EXISTING)
// 2. 같은 이메일의 계정이 있으면 → AUTO_LINK_BY_EMAIL (verified email만)
// 3. 없으면 → 새 계정 생성 (CREATED)
```

---

## 5. MFA 구현

<!-- collab:anchor id="src-mfa-implementation" -->

### 5.1 지원 MFA 방식

| 방식 | 보안 수준 | 사용 편의성 | 구현 복잡도 | 우선순위 |
|---|---|---|---|---|
| TOTP (Google Authenticator) | 높음 | 보통 | 낮음 | **1차** |
| WebAuthn (Passkey/FIDO2) | 매우 높음 | 높음 | 높음 | **1차** |
| SMS OTP | 낮음~중간 | 높음 | 중간 | 2차 |
| 이메일 OTP | 낮음~중간 | 높음 | 낮음 | 2차 |
| Backup Codes | 보조 | 낮음 | 낮음 | **1차 (보조)** |

### 5.2 TOTP 구현

```typescript
import { authenticator } from 'otplib';
import * as qrcode from 'qrcode';

class TotpService {
  generateSecret(userId: string): TotpSetup {
    const secret = authenticator.generateSecret(20);
    const issuer = 'Pebble';
    const account = `user:${userId}`;

    const otpauthUrl = authenticator.keyuri(account, issuer, secret);

    return {
      secret,
      otpauthUrl,
      qrCodeDataUrl: qrcode.toDataURL(otpauthUrl),
      backupCodes: this.generateBackupCodes(8),
    };
  }

  verifyToken(secret: string, token: string): boolean {
    // 현재 시간 기준 ±1 스텝(30초) 허용 (시계 오차 대응)
    return authenticator.check(token, secret, { window: 1 });
  }

  generateBackupCodes(count: number): string[] {
    return Array.from({ length: count }, () =>
      // 형식: XXXX-XXXX-XXXX (12자리 숫자)
      Array.from({ length: 3 }, () =>
        Math.floor(Math.random() * 10000).toString().padStart(4, '0')
      ).join('-')
    );
  }
}
```

### 5.3 WebAuthn (Passkey) 구현

```typescript
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';

class WebAuthnService {
  async startRegistration(userId: string): Promise<PublicKeyCredentialCreationOptionsJSON> {
    const options = await generateRegistrationOptions({
      rpName: 'Pebble',
      rpID: 'pebble.app',
      userID: userId,
      userName: await this.getUserEmail(userId),
      attestationType: 'none',         // Privacy-preserving
      authenticatorSelection: {
        residentKey: 'preferred',        // Passkey 지원
        userVerification: 'preferred',   // 생체인증/PIN 선호
      },
    });

    // challenge Redis에 임시 저장 (TTL: 5분)
    await redis.setex(`webauthn:challenge:${userId}`, 300, options.challenge);

    return options;
  }

  async verifyRegistration(
    userId: string,
    response: RegistrationResponseJSON,
  ): Promise<Authenticator> {
    const expectedChallenge = await redis.get(`webauthn:challenge:${userId}`);

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: expectedChallenge!,
      expectedOrigin: 'https://app.pebble.app',
      expectedRPID: 'pebble.app',
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw new AuthError('WEBAUTHN_REGISTRATION_FAILED');
    }

    // 인증기 정보 DB 저장
    return this.saveAuthenticator(userId, verification.registrationInfo);
  }
}
```

### 5.4 MFA 등록 플로우

```
사용자 → MFA 설정 화면
  ↓ (TOTP 선택)
QR코드 표시 + 비밀키 표시
  ↓ (사용자가 인증 앱에 등록)
검증 코드 입력 (6자리)
  ↓ (서버 검증)
백업 코드 표시 (8개) + 저장 확인
  ↓
MFA 활성화 완료

MFA 활성화 후:
  - 모든 활성 세션 무효화 (보안상)
  - "새 디바이스에서 로그인 감지" 알림 구성 유도
```

### 5.5 MFA 강제화 정책

```typescript
type MfaRequirementLevel =
  | 'NONE'           // MFA 불필요
  | 'ENCOURAGED'     // 권장 (배너 표시)
  | 'GRACE_PERIOD'   // 14일 유예 후 필수
  | 'REQUIRED';      // 즉시 필수

interface MfaPolicy {
  level: MfaRequirementLevel;
  gracePeriodDays?: number;
  exemptedEmails?: string[];   // 예외 계정 (서비스 계정 등)
}

// 플랜별 기본 정책
const MFA_POLICIES: Record<PlanTier, MfaPolicy> = {
  free:       { level: 'ENCOURAGED' },
  pro:        { level: 'ENCOURAGED' },
  team:       { level: 'GRACE_PERIOD', gracePeriodDays: 14 },
  enterprise: { level: 'REQUIRED' },
};
```

---

## 6. 세션 관리 전략

<!-- collab:anchor id="src-session-management" -->

### 6.1 세션 유형

```typescript
type SessionType =
  | 'WEB'        // 브라우저 세션 (httpOnly cookie)
  | 'MOBILE'     // 모바일 앱 세션 (secure storage)
  | 'CLI'        // CLI 세션 (긴 만료)
  | 'API'        // API 키 기반 (만료 없음)
  | 'OAUTH'      // OAuth 앱 세션;

interface Session {
  id: string;
  userId: string;
  type: SessionType;
  mfaVerified: boolean;
  createdAt: Date;
  lastActivityAt: Date;
  expiresAt: Date;
  deviceInfo: DeviceInfo;
  metadata: Record<string, string>;
}
```

### 6.2 세션 만료 정책

| 세션 유형 | Access Token TTL | Refresh Token TTL | 비활성 만료 |
|---|---|---|---|
| WEB | 15분 | 30일 | 7일 비활성 시 |
| MOBILE | 1시간 | 90일 | 30일 비활성 시 |
| CLI | 1시간 | 365일 | 90일 비활성 시 |
| API | N/A (키 기반) | N/A | 없음 |

### 6.3 동시 세션 관리

```typescript
interface ConcurrentSessionPolicy {
  maxSessions: number;             // 최대 동시 세션 수
  evictionStrategy: 'OLDEST' | 'LEAST_RECENTLY_USED' | 'DENY_NEW';
}

const SESSION_POLICIES: Record<PlanTier, ConcurrentSessionPolicy> = {
  free:       { maxSessions: 2,   evictionStrategy: 'OLDEST' },
  pro:        { maxSessions: 5,   evictionStrategy: 'LEAST_RECENTLY_USED' },
  team:       { maxSessions: 10,  evictionStrategy: 'LEAST_RECENTLY_USED' },
  enterprise: { maxSessions: 100, evictionStrategy: 'DENY_NEW' },
};
```

### 6.4 비정상 세션 감지

```typescript
interface SuspiciousActivitySignal {
  type: 'NEW_DEVICE' | 'NEW_LOCATION' | 'IMPOSSIBLE_TRAVEL' | 'BRUTE_FORCE';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  action: 'LOG' | 'NOTIFY' | 'BLOCK' | 'REVOKE_SESSION';
}

// Impossible Travel 감지
// 마지막 로그인 위치에서 현재 로그인 위치까지의 이동이
// 경과 시간 대비 불가능한 경우 감지
const detectImpossibleTravel = (
  lastLogin: { ip: string; timestamp: Date },
  currentLogin: { ip: string; timestamp: Date },
): boolean => {
  const distanceKm = calculateDistance(
    geoip.lookup(lastLogin.ip),
    geoip.lookup(currentLogin.ip),
  );
  const elapsedHours = (
    currentLogin.timestamp.getTime() - lastLogin.timestamp.getTime()
  ) / (1000 * 60 * 60);

  // 최대 이동 속도: 900km/h (비행기 기준)
  return distanceKm / elapsedHours > 900;
};
```

---

## 7. API 설계

<!-- collab:anchor id="src-auth-api" -->

### 7.1 인증 엔드포인트

#### `POST /auth/login`

```json
Request:
{
  "email": "user@example.com",
  "password": "plaintext",
  "deviceInfo": {
    "userAgent": "Mozilla/5.0...",
    "screenResolution": "1920x1080"
  }
}

Response 200 (MFA 불필요):
{
  "accessToken": "eyJ...",
  "refreshToken": "rt_...",
  "expiresIn": 900,
  "user": { "id": "user_abc", "email": "...", "name": "..." }
}

Response 200 (MFA 필요):
{
  "mfaRequired": true,
  "mfaChallenge": {
    "challengeId": "ch_xyz",
    "methods": ["TOTP", "WEBAUTHN"],
    "expiresIn": 300
  }
}

Response 401 (인증 실패):
{
  "error": { "code": "INVALID_CREDENTIALS", "attemptsRemaining": 4 }
}

Response 423 (계정 잠김):
{
  "error": {
    "code": "ACCOUNT_LOCKED",
    "lockedUntil": "2026-06-03T16:00:00Z",
    "unlockMethod": "EMAIL"
  }
}
```

#### `POST /auth/mfa/verify`

```json
Request (TOTP):
{
  "challengeId": "ch_xyz",
  "method": "TOTP",
  "code": "123456"
}

Request (WebAuthn):
{
  "challengeId": "ch_xyz",
  "method": "WEBAUTHN",
  "credential": { /* WebAuthn assertion response */ }
}

Response 200:
{
  "accessToken": "eyJ...",
  "refreshToken": "rt_...",
  "expiresIn": 900
}
```

#### `POST /auth/logout`

```json
Request:
{
  "everywhere": false  // true면 모든 세션 로그아웃
}

Response 200:
{
  "revokedSessions": 1
}
```

#### `GET /auth/sessions`

사용자의 모든 활성 세션 조회

```json
Response 200:
{
  "sessions": [
    {
      "id": "sess_abc",
      "current": true,
      "deviceInfo": {
        "browser": "Chrome 124",
        "os": "macOS 14",
        "location": "Seoul, KR"
      },
      "createdAt": "2026-06-01T09:00:00Z",
      "lastActivityAt": "2026-06-03T15:30:00Z"
    }
  ]
}
```

### 7.2 Rate Limiting

```typescript
const AUTH_RATE_LIMITS: Record<string, RateLimit> = {
  'POST /auth/login': {
    windowMs: 15 * 60 * 1000,       // 15분
    max: 10,                          // IP당 최대 10회
    keyGenerator: (req) => req.ip,
  },
  'POST /auth/login (by email)': {
    windowMs: 60 * 60 * 1000,        // 1시간
    max: 20,                          // 이메일당 최대 20회
    keyGenerator: (req) => req.body.email,
  },
  'POST /auth/mfa/verify': {
    windowMs: 5 * 60 * 1000,         // 5분
    max: 5,                           // 챌린지당 최대 5회
    keyGenerator: (req) => req.body.challengeId,
  },
  'POST /auth/refresh': {
    windowMs: 60 * 1000,             // 1분
    max: 10,
    keyGenerator: (req) => req.ip,
  },
};
```

---

## 8. 마이그레이션 계획

<!-- collab:anchor id="src-migration-plan" -->

### 8.1 단계별 전환 계획

```
Phase 1 — 인프라 준비 (1주)
  ✅ RSA 키 쌍 생성 + Key Management Service 연동
  ✅ Redis Cluster 구성
  ✅ Auth Service 스켈레톤 구현

Phase 2 — 새 인증 시스템 개발 (3주)
  □ OAuth PKCE 플로우 구현
  □ JWT RS256 발급 구현
  □ Refresh Token Rotation 구현
  □ MFA (TOTP + WebAuthn) 구현

Phase 3 — 병행 운영 (2주)
  □ Feature Flag로 신규 인증 시스템 활성화 (5% 사용자)
  □ 기존 JWT(HS256) 토큰 검증은 유지 (하위 호환)
  □ 점진적 확대: 5% → 20% → 50% → 100%

Phase 4 — 구형 시스템 폐기 (1주)
  □ HS256 JWT 검증 코드 제거
  □ 구형 세션 데이터 마이그레이션
  □ 모니터링 강화 + 이상 감지 알림 설정
```

### 8.2 하위 호환성

```typescript
// 토큰 검증 미들웨어: RS256 + HS256 동시 지원 (전환 기간 중)
const verifyToken = async (token: string): Promise<JwtPayload> => {
  const decoded = jwt.decode(token, { complete: true });

  if (!decoded || typeof decoded.payload === 'string') {
    throw new AuthError('INVALID_TOKEN');
  }

  const algorithm = (decoded.header as any).alg;

  if (algorithm === 'RS256') {
    // 신규: 공개키로 검증
    return jwt.verify(token, getPublicKey(decoded.header.kid)) as JwtPayload;
  } else if (algorithm === 'HS256') {
    // 구형: 시크릿으로 검증 (Phase 3 종료 후 제거)
    return jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
  } else {
    throw new AuthError('UNSUPPORTED_ALGORITHM');
  }
};
```

### 8.3 데이터 마이그레이션

```sql
-- 기존 users 테이블에 인증 관련 컬럼 추가
ALTER TABLE users
  ADD COLUMN mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN mfa_secret TEXT,
  ADD COLUMN backup_codes TEXT[],
  ADD COLUMN backup_codes_used TEXT[],
  ADD COLUMN password_changed_at TIMESTAMP,
  ADD COLUMN account_locked_until TIMESTAMP,
  ADD COLUMN failed_login_count INT NOT NULL DEFAULT 0;

-- 새 sessions 테이블
CREATE TABLE sessions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  type VARCHAR(20) NOT NULL,
  refresh_token_family VARCHAR(36),
  refresh_token_hash VARCHAR(64),
  mfa_verified BOOLEAN NOT NULL DEFAULT FALSE,
  device_info JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_activity_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_reason VARCHAR(50),
  revoked_at TIMESTAMP
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_refresh_token_hash ON sessions(refresh_token_hash);

-- OAuth 연결 테이블
CREATE TABLE oauth_accounts (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  provider VARCHAR(50) NOT NULL,
  provider_account_id VARCHAR(255) NOT NULL,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMP,
  raw_profile JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(provider, provider_account_id)
);

-- WebAuthn 인증기 테이블
CREATE TABLE webauthn_authenticators (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  credential_id TEXT NOT NULL UNIQUE,
  credential_public_key TEXT NOT NULL,
  counter INT NOT NULL DEFAULT 0,
  device_type VARCHAR(50),
  backed_up BOOLEAN,
  transports TEXT[],
  name VARCHAR(100),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMP
);
```

---

## 9. 보안 감사 체크리스트

<!-- collab:anchor id="src-security-audit" -->

### 9.1 구현 완료 전 체크리스트

```
인증 기본:
  □ 비밀번호 bcrypt 해싱 (cost factor ≥ 12)
  □ 비밀번호 정책 강화 (최소 12자, 대소문자+숫자+특수문자)
  □ 로그인 실패 횟수 제한 (10회 후 15분 잠금)
  □ 이메일 열거 방지 (존재 여부 노출 금지)

JWT:
  □ RS256 알고리즘 사용 확인
  □ 적절한 만료 시간 설정 (Access: 15분)
  □ jti(JWT ID)로 토큰 무효화 지원
  □ 공개 클레임에 민감 정보 미포함

OAuth:
  □ state 파라미터 검증 (CSRF 방지)
  □ code_verifier/challenge PKCE 검증
  □ redirect_uri 화이트리스트 검증
  □ id_token 서명 및 클레임 검증

세션:
  □ httpOnly + Secure + SameSite=Strict 쿠키
  □ 로그아웃 시 서버 세션 무효화 (클라이언트만 삭제 금지)
  □ 비활성 세션 자동 만료
  □ 동시 세션 수 제한

MFA:
  □ TOTP secret은 암호화 저장
  □ 백업 코드 일회성 사용 보장
  □ MFA 우회 경로 없음 확인

일반:
  □ 모든 인증 이벤트 감사 로그 저장
  □ 의심스러운 활동 알림 구현
  □ 보안 헤더 설정 (CSP, HSTS, X-Frame-Options)
```

---

## 10. 테스트 전략

<!-- collab:anchor id="src-auth-tests" -->

### 10.1 보안 테스트

```typescript
describe('인증 보안 테스트', () => {
  describe('브루트포스 방어', () => {
    it('10회 실패 후 계정이 잠긴다', async () => {
      for (let i = 0; i < 10; i++) {
        await loginRequest({ password: 'wrong_password' });
      }
      const res = await loginRequest({ password: 'correct_password' });
      expect(res.status).toBe(423);
      expect(res.body.error.code).toBe('ACCOUNT_LOCKED');
    });

    it('잠금 해제 전 올바른 비밀번호도 거절된다', async () => {
      await lockAccount('user@test.com');
      const res = await loginRequest({ password: 'correct_password' });
      expect(res.status).toBe(423);
    });
  });

  describe('이메일 열거 방지', () => {
    it('존재하지 않는 이메일과 잘못된 비밀번호의 응답이 동일하다', async () => {
      const nonExistentRes = await loginRequest({ email: 'nonexistent@test.com' });
      const wrongPasswordRes = await loginRequest({ password: 'wrong' });

      // 응답 코드와 메시지가 동일해야 함 (이메일 존재 여부 노출 금지)
      expect(nonExistentRes.status).toBe(wrongPasswordRes.status);
      expect(nonExistentRes.body.error.code).toBe(wrongPasswordRes.body.error.code);
    });
  });

  describe('JWT 변조 방지', () => {
    it('서명을 변조한 JWT는 거절된다', async () => {
      const token = await getValidToken();
      const [header, payload, sig] = token.split('.');
      const tamperedToken = `${header}.${payload}.tampered_signature`;

      const res = await protectedRoute(tamperedToken);
      expect(res.status).toBe(401);
    });

    it('만료된 JWT는 거절된다', async () => {
      jest.setSystemTime(Date.now() + 20 * 60 * 1000); // 20분 후
      const res = await protectedRoute(expiredToken);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('TOKEN_EXPIRED');
    });
  });

  describe('Refresh Token Rotation', () => {
    it('사용된 리프레시 토큰 재사용 시 Family 전체 무효화', async () => {
      const { refreshToken: rt1 } = await login();
      const { refreshToken: rt2 } = await refreshToken(rt1);

      // rt1 재사용 시도 (탈취 시뮬레이션)
      const res = await refreshToken(rt1);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('REFRESH_TOKEN_REUSE_DETECTED');

      // rt2도 무효화되어야 함 (Family 전체 무효화)
      const rt2Res = await refreshToken(rt2);
      expect(rt2Res.status).toBe(401);
    });
  });
});
```

### 10.2 TOTP 테스트

```typescript
describe('TOTP MFA', () => {
  it('유효한 TOTP 코드로 MFA 통과', async () => {
    const { secret, challengeId } = await setupMfa(testUser);
    const code = authenticator.generate(secret);

    const res = await verifyMfa({ challengeId, method: 'TOTP', code });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('만료된 TOTP 코드 거절', async () => {
    jest.setSystemTime(Date.now() + 60 * 1000); // 60초 후
    const code = authenticator.generate(secret);
    const res = await verifyMfa({ challengeId, method: 'TOTP', code });
    expect(res.status).toBe(401);
  });

  it('백업 코드로 MFA 통과 (1회성)', async () => {
    const { backupCodes } = testUser.mfa;
    const res1 = await verifyMfa({ code: backupCodes[0], method: 'BACKUP_CODE' });
    expect(res1.status).toBe(200);

    // 동일 백업 코드 재사용 불가
    const res2 = await verifyMfa({ code: backupCodes[0], method: 'BACKUP_CODE' });
    expect(res2.status).toBe(401);
  });
});
```

---

## 부록

### A. 보안 관련 의존성

```json
{
  "dependencies": {
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.0.0",
    "otplib": "^12.0.1",
    "@simplewebauthn/server": "^9.0.3",
    "qrcode": "^1.5.3",
    "geoip-lite": "^1.4.10"
  },
  "devDependencies": {
    "@types/bcrypt": "^5.0.2",
    "@types/jsonwebtoken": "^9.0.0"
  }
}
```

### B. 환경 변수

```env
# JWT
JWT_PRIVATE_KEY_PATH=/secrets/jwt-private.pem
JWT_PUBLIC_KEY_PATH=/secrets/jwt-public.pem
JWT_KEY_ID=key-2026-06-01
ACCESS_TOKEN_TTL_SECONDS=900
REFRESH_TOKEN_TTL_DAYS=30

# OAuth
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
OAUTH_REDIRECT_URI=https://app.pebble.app/auth/callback

# Security
BCRYPT_COST_FACTOR=12
MAX_LOGIN_ATTEMPTS=10
LOGIN_LOCKOUT_MINUTES=15
WEBAUTHN_RPID=pebble.app
WEBAUTHN_ORIGIN=https://app.pebble.app

# Redis
REDIS_URL=redis://redis-cluster:6379
SESSION_PREFIX=pebble:session:
```

### C. 변경 이력

| 버전 | 날짜 | 내용 |
|---|---|---|
| v1.0.0 | 2026-05-20 | 최초 설계 문서 |
| v1.1.0 | 2026-05-28 | WebAuthn 섹션 추가 |
| v1.2.0 | 2026-06-01 | 마이그레이션 계획 상세화 |
