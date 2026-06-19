# 보안 감사 대응 계획 — 2026 Q2

> **작성자:** 유현아 (Security Lead)  
> **감사 기관:** 외부 보안 컨설팅 (2026-05-10~16)  
> **상태:** 패치 진행 중

---

## 1. 감사 결과 요약

<!-- collab:anchor id="src-audit-findings" -->

### 1.1 심각도별 발견 사항

| 심각도 | 건수 | 패치 기한 |
|---|---|---|
| 🔴 Critical | 2 | 즉시 (7일 이내) |
| 🟠 High | 5 | 30일 이내 |
| 🟡 Medium | 8 | 90일 이내 |
| 🟢 Low | 12 | 180일 이내 |

### 1.2 Critical 취약점

#### CVE-2026-P001: SQL Injection (Admin Panel)

```sql
-- 취약한 코드
const query = `SELECT * FROM users WHERE email = '${userInput}'`;

-- 공격 예시
-- userInput = "' OR '1'='1'; DROP TABLE users; --"
-- 결과: 인증 우회 + 데이터 손실

-- 패치
const query = 'SELECT * FROM users WHERE email = $1';
const result = await db.query(query, [userInput]);
```

**영향 범위:** Admin Panel API 3개 엔드포인트  
**패치 완료:** 2026-05-20 ✅

#### CVE-2026-P002: IDOR (사용자 데이터 접근)

```typescript
// 취약한 코드 — 권한 확인 없음
router.get('/api/users/:userId', async (req, res) => {
  const user = await userRepo.findById(req.params.userId);
  res.json(user);  // 다른 사용자 데이터 접근 가능
});

// 패치 — 본인 또는 관리자만 접근
router.get('/api/users/:userId', auth, async (req, res) => {
  if (req.user.id !== req.params.userId && !req.user.isAdmin) {
    return res.status(403).json({ error: 'FORBIDDEN' });
  }
  const user = await userRepo.findById(req.params.userId);
  res.json(sanitizeUser(user));  // 민감 필드 제거
});
```

**패치 완료:** 2026-05-22 ✅

---

## 2. High 취약점 대응

<!-- collab:anchor id="src-high-vulnerabilities" -->

### 2.1 XSS (Cross-Site Scripting)

```typescript
// 취약: 사용자 입력을 dangerouslySetInnerHTML에 직접 전달
const MissionDescription = ({ html }) => (
  <div dangerouslySetInnerHTML={{ __html: html }} />
);

// 패치: DOMPurify로 sanitize
import DOMPurify from 'dompurify';

const MissionDescription = ({ html }) => (
  <div
    dangerouslySetInnerHTML={{
      __html: DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ['p', 'b', 'i', 'em', 'strong', 'ul', 'ol', 'li', 'code', 'pre'],
        ALLOWED_ATTR: ['class'],
      }),
    }}
  />
);
```

### 2.2 의존성 취약점

```bash
# 취약한 의존성 목록 (npm audit 결과)
HIGH: lodash < 4.17.21 — Prototype Pollution (GHSA-p6mc-m468-83gw)
HIGH: axios < 1.6.0 — SSRF (GHSA-4w2v-q235-vp99)
MEDIUM: moment < 2.29.4 — Path Traversal (GHSA-8hfj-j24r-96c4)

# 패치 명령
npm update lodash axios moment
# 또는 특정 버전 고정
npm install lodash@4.17.21 axios@1.7.0 moment@2.29.4
```

---

## 3. 보안 강화 조치

<!-- collab:anchor id="src-security-hardening" -->

### 3.1 보안 헤더 강화

```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'nonce-{generated}'", 'https://cdn.pebble.app'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.pebble.app'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  hsts: {
    maxAge: 31536000,      // 1년
    includeSubDomains: true,
    preload: true,
  },
  xFrameOptions: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
```

### 3.2 입력 검증 강화

```typescript
import { z } from 'zod';

// 모든 API 입력에 Zod 스키마 적용
const CreateMissionSchema = z.object({
  title: z.string()
    .min(1, '제목은 필수입니다')
    .max(200, '제목은 200자 이하여야 합니다')
    .trim()
    .regex(/^[^<>'"]*$/, 'HTML 특수문자는 사용할 수 없습니다'),
  description: z.string()
    .max(10000, '설명은 10,000자 이하여야 합니다')
    .optional(),
  teamId: z.string().uuid('올바른 팀 ID 형식이 아닙니다'),
});

const validateBody = <T>(schema: z.ZodSchema<T>) =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: result.error.flatten(),
      });
    }
    req.body = result.data;
    next();
  };
```

### 3.3 보안 로깅

```typescript
// 보안 감사 로그 (모든 인증 이벤트)
const securityLogger = {
  loginSuccess: (userId: string, ip: string, userAgent: string) => {
    logger.info({
      event: 'AUTH_LOGIN_SUCCESS',
      userId, ip, userAgent,
      timestamp: new Date().toISOString(),
    });
  },

  loginFailed: (email: string, ip: string, reason: string) => {
    logger.warn({
      event: 'AUTH_LOGIN_FAILED',
      email: maskEmail(email),  // 이메일 마스킹
      ip, reason,
      timestamp: new Date().toISOString(),
    });
  },

  suspiciousActivity: (userId: string, activity: string, details: object) => {
    logger.error({
      event: 'SECURITY_SUSPICIOUS_ACTIVITY',
      userId, activity, details,
      timestamp: new Date().toISOString(),
    });
    // PagerDuty 알림
    pagerduty.trigger({ severity: 'error', summary: `Suspicious: ${activity}` });
  },
};
```

---

## 4. 정기 보안 점검 체계

<!-- collab:anchor id="src-security-process" -->

### 4.1 자동화 보안 스캔

```yaml
# GitHub Actions — 보안 스캔
name: Security Scan

on:
  push:
    branches: [main, develop]
  schedule:
    - cron: '0 2 * * 1'  # 매주 월요일 02:00

jobs:
  dependency-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: npm audit
        run: npm audit --audit-level=high
      - name: Snyk scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}

  sast-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: CodeQL Analysis
        uses: github/codeql-action/analyze@v3
        with:
          languages: javascript, typescript

  secret-scan:
    runs-on: ubuntu-latest
    steps:
      - name: Gitleaks
        uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### 4.2 침투 테스트 일정

| 테스트 유형 | 주기 | 담당 | 마지막 실시 |
|---|---|---|---|
| 외부 침투 테스트 | 연 1회 | 외부 업체 | 2026-05-16 ✅ |
| 내부 취약점 스캔 | 분기 1회 | 보안팀 | 2026-04-01 |
| 의존성 감사 | 주 1회 (자동) | CI/CD | 지속 |
| 코드 정적 분석 | 모든 PR | CI/CD | 지속 |

---

## 부록

### A. 보안 연락처

```
긴급 보안 신고: security@pebble.app
버그 바운티: https://pebble.app/security/bounty
PGP 키: https://pebble.app/.well-known/security.txt
```

### B. 준수 기준

- [ ] OWASP Top 10 2021 전체 대응 완료
- [ ] GDPR Art. 32 기술적 보안 조치
- [ ] SOC2 Type II CC6 (논리적 접근 제어)
- [ ] ISO 27001 A.12 (운영 보안)
