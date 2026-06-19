# API Gateway v2 — 설계 및 구현 계획

> **작성자:** 박성호 (Platform Lead)  
> **상태:** 리뷰 중  
> **목표 완료:** 2026-07-31

---

## 개요

Pebble v2의 성장에 따라 현재 단일 Express 애플리케이션으로 운영 중인 API 레이어를  
**목적별로 분리된 API Gateway**로 전환합니다. v2 Gateway는 다음 세 가지 핵심 역할을 담당합니다.

1. **인증/인가** — JWT 검증, OAuth 토큰 교환, API Key 관리
2. **트래픽 제어** — Rate Limiting, Circuit Breaker, 로드 밸런싱
3. **관찰 가능성** — 분산 추적, 지표 수집, 요청/응답 로깅

---

## 1. 현재 아키텍처 문제점

<!-- collab:anchor id="src-current-issues" -->

### 1.1 단일 진입점 한계

```
현재:
  모든 요청 → Express.js 단일 프로세스
    ├── 인증 미들웨어
    ├── Rate Limit (메모리 기반, 다중 인스턴스 비일관)
    ├── 라우팅
    └── 비즈니스 로직

문제:
  1. 인스턴스 간 Rate Limit 공유 안 됨
  2. 인증 로직이 비즈니스 로직과 결합
  3. 서비스별 독립 배포 불가
  4. Observability 파편화
```

### 1.2 지표로 보는 문제

| 지표 | 현재 값 | 목표 |
|---|---|---|
| API 평균 응답시간 | 340ms | ≤ 100ms |
| Rate Limit 정확도 | ~65% (인스턴스별 독립) | ≥ 99% |
| 인증 실패 감지 시간 | 수 분 (수동 확인) | < 30초 (자동) |
| 서비스별 배포 시간 | 15분 (전체 재배포) | < 2분 (독립 배포) |

---

## 2. 신규 게이트웨이 아키텍처

<!-- collab:anchor id="src-gateway-architecture" -->

### 2.1 전체 구조

```
인터넷
  │
  ▼
┌──────────────────────────────────────────────────────┐
│                  Cloudflare WAF + CDN                 │
│  DDoS 방어 │ Bot 차단 │ 정적 자산 서빙               │
└─────────────────────┬────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────────┐
│                 API Gateway v2                        │
│                                                      │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │ Auth Layer │  │Traffic Layer │  │Observability│  │
│  │ JWT 검증   │  │ Rate Limit   │  │ Tracing     │  │
│  │ RBAC       │  │ Circuit Brkr │  │ Metrics     │  │
│  │ API Key    │  │ Load Balance │  │ Logging     │  │
│  └────────────┘  └──────────────┘  └─────────────┘  │
│                                                      │
└──────────┬─────────────┬────────────────┬───────────┘
           │             │                │
           ▼             ▼                ▼
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │ User Service │ │  Auth Service│ │Payment Svc   │
  └──────────────┘ └──────────────┘ └──────────────┘
```

### 2.2 기술 스택 선택

| 구성 요소 | 선택 | 대안 검토 | 선택 이유 |
|---|---|---|---|
| Gateway Runtime | **Fastify + 커스텀** | Kong, Nginx + Lua | TS 네이티브, 팀 친숙도 |
| Rate Limiting | **Redis + Sliding Window** | Nginx limit_req | 다중 인스턴스 일관성 |
| Circuit Breaker | **Opossum** | Resilience4j (Java) | Node.js 생태계 |
| Service Discovery | **Consul** | etcd, Kubernetes DNS | 헬스체크 통합 |
| 분산 추적 | **OpenTelemetry** | Datadog APM | 벤더 독립성 |

---

## 3. Rate Limiting 설계

<!-- collab:anchor id="src-rate-limiting" -->

### 3.1 Rate Limit 알고리즘

```
비교: Fixed Window vs Sliding Window vs Token Bucket

Fixed Window:
  장점: 구현 단순, 메모리 효율
  단점: 창 경계에서 2배 요청 가능 (Burst 취약)

Sliding Window (선택):
  장점: 정확한 제한, Burst 방지
  단점: Redis 연산 다소 복잡
  구현: ZADD + ZREMRANGEBYSCORE + ZCOUNT

Token Bucket:
  장점: 자연스러운 Burst 허용
  단점: 구현 복잡, 상태 관리 어려움
```

### 3.2 구현

```typescript
class SlidingWindowRateLimiter {
  constructor(
    private redis: Redis,
    private keyPrefix: string,
  ) {}

  async check(key: string, limit: number, windowMs: number): Promise<{
    allowed: boolean;
    remaining: number;
    resetAt: number;
  }> {
    const now = Date.now();
    const windowStart = now - windowMs;
    const fullKey = `${this.keyPrefix}:${key}`;

    const pipeline = this.redis.pipeline();
    // 만료된 항목 제거
    pipeline.zremrangebyscore(fullKey, '-inf', windowStart);
    // 현재 항목 추가
    pipeline.zadd(fullKey, now, `${now}-${Math.random()}`);
    // 윈도우 내 항목 수 조회
    pipeline.zcard(fullKey);
    // TTL 설정 (윈도우 크기 + 1초)
    pipeline.pexpire(fullKey, windowMs + 1000);

    const results = await pipeline.exec();
    const count = results![2][1] as number;

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAt: now + windowMs,
    };
  }
}

// Rate Limit 규칙
interface RateLimitRule {
  key: (req: Request) => string;    // Rate Limit 키 생성
  limit: number;
  windowMs: number;
  skipIf?: (req: Request) => boolean; // 특정 조건 제외
}

const RATE_LIMIT_RULES: Record<string, RateLimitRule[]> = {
  '/api/v2/auth/login': [
    { key: (req) => req.ip, limit: 10, windowMs: 15 * 60 * 1000 },
    { key: (req) => req.body.email, limit: 20, windowMs: 60 * 60 * 1000 },
  ],
  '/api/v2/payments/*': [
    {
      key: (req) => req.user.id,
      limit: 5,
      windowMs: 60 * 1000,
      skipIf: (req) => req.user.plan === 'enterprise',
    },
  ],
  'default': [
    { key: (req) => req.user?.id ?? req.ip, limit: 100, windowMs: 60 * 1000 },
  ],
};
```

### 3.3 Rate Limit 응답

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1717430400
Retry-After: 58

{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.",
    "retryAfter": 58
  }
}
```

---

## 4. Circuit Breaker 설계

<!-- collab:anchor id="src-circuit-breaker" -->

### 4.1 상태 전이

```
  정상 상태            장애 상태           반-열린 상태
  (CLOSED)   →→→→→    (OPEN)    →→→→→→   (HALF-OPEN)
                                               │
                              성공 ←←←←←←←←←←┘
                              실패 → OPEN
```

### 4.2 구현

```typescript
import CircuitBreaker from 'opossum';

const createServiceBreaker = (
  serviceName: string,
  action: (...args: any[]) => Promise<any>,
): CircuitBreaker => {
  const breaker = new CircuitBreaker(action, {
    timeout: 3000,              // 3초 이상 응답 없으면 실패
    errorThresholdPercentage: 50, // 50% 이상 실패 시 Open
    resetTimeout: 30000,        // 30초 후 Half-Open 시도
    volumeThreshold: 10,        // 최소 10번 호출 후 평가
    rollingCountTimeout: 10000, // 10초 슬라이딩 윈도우
  });

  breaker.on('open', () => {
    logger.error(`[Circuit Breaker] ${serviceName}: OPEN`);
    metrics.increment(`circuit_breaker.open.${serviceName}`);
    // Slack 알림 발송
    alerts.send({
      channel: '#platform-incidents',
      message: `🔴 Circuit Breaker OPEN: ${serviceName}`,
    });
  });

  breaker.on('halfOpen', () => {
    logger.info(`[Circuit Breaker] ${serviceName}: HALF-OPEN`);
    metrics.increment(`circuit_breaker.half_open.${serviceName}`);
  });

  breaker.on('close', () => {
    logger.info(`[Circuit Breaker] ${serviceName}: CLOSED (recovered)`);
    metrics.increment(`circuit_breaker.closed.${serviceName}`);
  });

  breaker.fallback(() => ({
    error: { code: 'SERVICE_UNAVAILABLE', message: `${serviceName} is temporarily unavailable` },
  }));

  return breaker;
};
```

---

## 5. 분산 추적 (OpenTelemetry)

<!-- collab:anchor id="src-observability" -->

### 5.1 추적 전략

```typescript
import { NodeSDK } from '@opentelemetry/sdk-node';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'pebble-api-gateway',
    [SemanticResourceAttributes.SERVICE_VERSION]: '2.0.0',
    [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV,
  }),
  traceExporter: new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
  }),
  instrumentations: [
    new HttpInstrumentation({
      requestHook: (span, request) => {
        // 민감 헤더 제거
        span.setAttribute('http.request.header.authorization', '[REDACTED]');
      },
    }),
    new ExpressInstrumentation(),
  ],
});

sdk.start();
```

### 5.2 커스텀 스팬

```typescript
import { trace, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('api-gateway', '2.0.0');

// Rate Limit 체크 스팬
const rateLimitSpan = tracer.startSpan('rate_limit.check', {
  attributes: {
    'rate_limit.key': rateLimitKey,
    'rate_limit.limit': limit,
    'rate_limit.window_ms': windowMs,
  },
});

try {
  const result = await rateLimiter.check(rateLimitKey, limit, windowMs);
  rateLimitSpan.setAttribute('rate_limit.remaining', result.remaining);
  rateLimitSpan.setAttribute('rate_limit.allowed', result.allowed);
  rateLimitSpan.setStatus({ code: SpanStatusCode.OK });
} catch (err) {
  rateLimitSpan.recordException(err as Error);
  rateLimitSpan.setStatus({ code: SpanStatusCode.ERROR });
} finally {
  rateLimitSpan.end();
}
```

### 5.3 핵심 메트릭

```typescript
import { MeterProvider } from '@opentelemetry/sdk-metrics';

const meter = meterProvider.getMeter('api-gateway');

// 요청 카운터
const requestCounter = meter.createCounter('api.requests.total', {
  description: 'Total number of API requests',
});

// 응답 시간 히스토그램
const responseTimeHistogram = meter.createHistogram('api.response.duration_ms', {
  description: 'API response time in milliseconds',
  boundaries: [10, 50, 100, 200, 500, 1000, 2000, 5000],
});

// Rate Limit 이벤트 카운터
const rateLimitCounter = meter.createCounter('api.rate_limit.exceeded', {
  description: 'Number of rate limit exceeded events',
});

// Circuit Breaker 게이지
const circuitBreakerGauge = meter.createObservableGauge('api.circuit_breaker.state', {
  description: 'Circuit breaker state (0=closed, 1=half-open, 2=open)',
});
```

---

## 6. 인증/인가 미들웨어

<!-- collab:anchor id="src-auth-middleware" -->

### 6.1 토큰 검증 파이프라인

```typescript
// 인증 미들웨어 파이프라인
const authPipeline = compose(
  extractBearerToken,      // Authorization 헤더 추출
  validateTokenFormat,      // JWT 형식 검증
  verifyTokenSignature,     // RS256 서명 검증
  checkTokenExpiry,         // 만료 시간 확인
  checkTokenRevocation,     // Redis 블랙리스트 확인
  loadUserContext,          // 사용자 정보 로드
  checkRequiredScopes,      // 요청 스코프 확인
);

// 역할 기반 접근 제어 (RBAC)
interface PermissionRule {
  resource: string;         // '/api/v2/teams/:teamId/*'
  actions: string[];        // ['read', 'write', 'admin']
  condition?: (req: Request, user: User) => boolean;
}

const PERMISSION_RULES: PermissionRule[] = [
  {
    resource: '/api/v2/teams/:teamId/members',
    actions: ['write'],
    condition: (req, user) => user.teamRole === 'admin',
  },
  {
    resource: '/api/v2/admin/*',
    actions: ['read', 'write'],
    condition: (req, user) => user.isSystemAdmin,
  },
];
```

### 6.2 API Key 관리

```typescript
interface ApiKey {
  id: string;
  userId: string;
  teamId?: string;
  name: string;
  prefix: string;             // pk_live_ 또는 pk_test_
  hashedKey: string;          // bcrypt 해시
  scopes: string[];           // ['payments:read', 'webhooks:write']
  createdAt: Date;
  lastUsedAt?: Date;
  expiresAt?: Date;
  ipWhitelist?: string[];
  metadata: Record<string, string>;
}

// API Key 형식: pk_{env}_{32바이트 random hex}
// 예: pk_live_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
const generateApiKey = (): { key: string; prefix: string; hashedKey: string } => {
  const prefix = `pk_${process.env.NODE_ENV === 'production' ? 'live' : 'test'}_`;
  const rawKey = crypto.randomBytes(32).toString('hex');
  const fullKey = prefix + rawKey;
  return {
    key: fullKey,
    prefix: fullKey.slice(0, 12),   // 로그/UI용 앞부분만
    hashedKey: bcrypt.hashSync(fullKey, 10),
  };
};
```

---

## 7. 배포 계획

<!-- collab:anchor id="src-deploy-gateway" -->

### 7.1 인프라 구성

```yaml
# Kubernetes Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway-v2
  namespace: pebble-prod
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api-gateway
      version: v2
  template:
    spec:
      containers:
        - name: gateway
          image: pebble/api-gateway:2.0.0
          ports:
            - containerPort: 3000
          resources:
            requests:
              cpu: 250m
              memory: 256Mi
            limits:
              cpu: 1000m
              memory: 512Mi
          livenessProbe:
            httpGet:
              path: /health/live
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 5
          env:
            - name: REDIS_URL
              valueFrom:
                secretKeyRef:
                  name: gateway-secrets
                  key: redis-url
```

### 7.2 헬스체크 엔드포인트

```typescript
// /health/live — Kubernetes liveness probe
// 프로세스가 살아있는지만 확인
router.get('/health/live', (req, res) => {
  res.json({ status: 'alive', timestamp: new Date().toISOString() });
});

// /health/ready — Kubernetes readiness probe
// 실제로 트래픽 처리 가능한지 확인
router.get('/health/ready', async (req, res) => {
  const checks = await Promise.allSettled([
    redis.ping(),
    checkConsulConnectivity(),
  ]);

  const allHealthy = checks.every(c => c.status === 'fulfilled');

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'ready' : 'not_ready',
    checks: {
      redis: checks[0].status,
      consul: checks[1].status,
    },
  });
});
```

---

## 8. 성능 테스트 계획

<!-- collab:anchor id="src-gateway-perf-test" -->

### 8.1 테스트 목표

| 시나리오 | 목표 TPS | p99 응답시간 | 에러율 |
|---|---|---|---|
| 기본 인증 + 프록시 | 1,000 | < 50ms | < 0.01% |
| Rate Limit 포함 | 500 | < 100ms | < 0.01% |
| Circuit Breaker 활성 | 200 | < 150ms | < 5% (의도적) |
| 전체 파이프라인 | 300 | < 200ms | < 0.1% |

### 8.2 테스트 스크립트

```javascript
// k6 부하 테스트
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const errorRate = new Rate('errors');
const gatewayLatency = new Trend('gateway_latency');

export const options = {
  stages: [
    { duration: '2m', target: 100 },   // 워밍업
    { duration: '5m', target: 500 },   // 정상 부하
    { duration: '2m', target: 1000 },  // 피크 부하
    { duration: '2m', target: 100 },   // 쿨다운
  ],
};

export default function () {
  const headers = {
    Authorization: `Bearer ${__ENV.TEST_TOKEN}`,
    'Content-Type': 'application/json',
  };

  const start = Date.now();
  const res = http.get('https://gateway.pebble.app/api/v2/users/me', { headers });
  gatewayLatency.add(Date.now() - start);

  errorRate.add(res.status !== 200);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 200ms': (r) => r.timings.duration < 200,
    'has correlation-id': (r) => r.headers['X-Correlation-Id'] !== undefined,
  });

  sleep(0.1);
}
```

---

## 부록

### A. 마이그레이션 체크리스트

- [ ] Redis Cluster 구성 완료
- [ ] Consul 서비스 등록 완료
- [ ] OpenTelemetry Collector 배포 완료
- [ ] 기존 Rate Limit 로직 제거
- [ ] API Gateway v2 → v1 트래픽 점진적 전환 (Canary)
- [ ] 모니터링 대시보드 구성
- [ ] 롤백 절차 검증

### B. 관련 ADR

- [ADR-012] API Gateway 기술 스택 선택
- [ADR-013] Rate Limiting 알고리즘 선택
- [ADR-014] OpenTelemetry 도입 결정
