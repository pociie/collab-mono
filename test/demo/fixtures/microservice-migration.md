# 모놀리스 → 마이크로서비스 전환 계획

> **작성자:** 박성호 (CTO)  
> **상태:** 승인됨  
> **기간:** 2026 Q3-Q4 (6개월)

---

## 개요

Pebble 모놀리스 애플리케이션을 **점진적으로** 마이크로서비스로 분리합니다.  
Big Bang 방식을 피하고, Strangler Fig 패턴을 적용하여 서비스 연속성을 보장합니다.

> *"Always be shipping"* — 분리 작업 중에도 신규 기능 개발이 중단되지 않아야 합니다.

---

## 1. 현재 모놀리스 구조 분석

<!-- collab:anchor id="src-monolith-analysis" -->

### 1.1 도메인 경계 지도

```
pebble-monolith/
  src/
    auth/           ← 독립 분리 대상 (1순위)
    payments/       ← 독립 분리 대상 (1순위)
    users/          ← auth와 결합도 높음
    teams/          ← users와 결합도 높음
    missions/       ← 핵심 도메인
    goals/          ← missions와 결합도 높음
    notifications/  ← 독립 분리 용이 (2순위)
    files/          ← 단순, 분리 용이 (2순위)
    analytics/      ← 읽기 전용, 분리 용이
```

### 1.2 결합도 분석 매트릭스

| 서비스 | Auth | Payment | User | Team | Mission | Goal | Notification |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Auth** | — | ❌ | 🔴 | 🟡 | ❌ | ❌ | 🟡 |
| **Payment** | 🔴 | — | 🔴 | 🟡 | ❌ | ❌ | 🔴 |
| **User** | 🔴 | 🔴 | — | 🔴 | 🟡 | ❌ | 🟡 |
| **Mission** | 🟡 | ❌ | 🟡 | 🔴 | — | 🔴 | 🟡 |

> 🔴 강결합 (직접 DB 조회) | 🟡 약결합 (이벤트/API) | ❌ 무결합

---

## 2. Strangler Fig 패턴 적용

<!-- collab:anchor id="src-strangler-fig" -->

### 2.1 전환 전략

```
Phase 1: Facade + 신규 서비스 병행
  ┌─────────────────────────────────────────┐
  │              API Gateway                 │
  └─────────────────┬───────────────────────┘
                    │
     ┌──────────────┴──────────────┐
     │                             │
  [Auth 요청] ─────────────→ Auth Service (신규)
  [결제 요청] ─────────────→ Payment Service (신규)
  [나머지]   ────────────→ Monolith (기존)

Phase 2: 모놀리스 해당 코드 비활성화
  - Auth 코드 → 모놀리스에서 제거
  - Payment 코드 → 모놀리스에서 제거
  - 이벤트 버스로 서비스 간 통신

Phase 3: 데이터 분리
  - Auth DB → 독립 DB
  - Payment DB → 독립 DB (PCI-DSS 격리)
```

### 2.2 Feature Flag 기반 점진적 전환

```typescript
// Feature Flag로 신구 서비스 전환 제어
const authService = {
  async validateToken(token: string): Promise<User> {
    if (await featureFlags.isEnabled('use_new_auth_service', { userId: token })) {
      // 새 Auth Service 호출
      return await newAuthServiceClient.validateToken(token);
    }
    // 기존 모놀리스 로직
    return await legacyAuthValidator.validate(token);
  },
};

// 트래픽 점진적 전환
// 1주차: 개발팀 계정만
// 2주차: 베타 사용자 10%
// 3주차: 전체 사용자 50%
// 4주차: 전체 사용자 100%
```

---

## 3. 서비스별 분리 계획

<!-- collab:anchor id="src-service-decomposition" -->

### 3.1 Auth Service 분리 (Phase 1)

```yaml
# Auth Service 독립 배포 구성
service:
  name: pebble-auth-service
  port: 8001
  replicas: 3

database:
  host: auth-db.internal
  name: pebble_auth
  # 모놀리스 DB에서 사용자 인증 테이블만 마이그레이션

dependencies:
  - redis (세션 저장소)
  - kafka (auth.events 토픽 발행)

api:
  grpc: true    # 내부 서비스 간
  rest: true    # 외부 클라이언트
```

### 3.2 데이터 마이그레이션 전략

```sql
-- 단계별 데이터 마이그레이션

-- Step 1: 새 Auth DB에 테이블 복제 (읽기 전용)
-- pg_logical 복제 사용
CREATE PUBLICATION auth_migration FOR TABLE users, sessions, oauth_accounts;

-- Step 2: 신규 데이터는 양쪽에 기록 (이중 기록)
-- Auth Service에서 모놀리스 DB도 업데이트하는 기간

-- Step 3: 모놀리스 → Auth Service로 읽기 전환 (Feature Flag)

-- Step 4: 모놀리스에서 auth 관련 테이블 삭제
-- (확인 후 2주 후 실행)
```

---

## 4. 서비스 간 통신

<!-- collab:anchor id="src-service-communication" -->

### 4.1 동기 통신 (gRPC)

```protobuf
// auth.proto
syntax = "proto3";

package pebble.auth.v1;

service AuthService {
  rpc ValidateToken(ValidateTokenRequest) returns (ValidateTokenResponse);
  rpc GetUser(GetUserRequest) returns (GetUserResponse);
  rpc CheckPermission(CheckPermissionRequest) returns (CheckPermissionResponse);
}

message ValidateTokenRequest {
  string token = 1;
  repeated string required_scopes = 2;
}

message ValidateTokenResponse {
  bool valid = 1;
  string user_id = 2;
  string team_id = 3;
  repeated string scopes = 4;
  int64 expires_at = 5;
}
```

### 4.2 비동기 통신 (Apache Kafka)

```typescript
// 이벤트 토픽 구성
const KAFKA_TOPICS = {
  // Auth Service 발행
  'auth.user.registered': 'pebble.auth.events.v1',
  'auth.user.mfa_enabled': 'pebble.auth.events.v1',

  // Payment Service 발행
  'payment.completed': 'pebble.payment.events.v1',
  'subscription.renewed': 'pebble.payment.events.v1',

  // Mission Service 발행
  'mission.deployed': 'pebble.mission.events.v1',
  'goal.completed': 'pebble.mission.events.v1',
} as const;

// 이벤트 컨슈머 예시 (Notification Service)
class NotificationEventConsumer {
  @KafkaConsumer({ topics: ['pebble.payment.events.v1'] })
  async handlePaymentEvent(message: KafkaMessage): Promise<void> {
    const event = JSON.parse(message.value.toString());

    switch (event.type) {
      case 'payment.completed':
        await this.notificationService.send({
          type: 'payment.completed',
          userId: event.data.userId,
          data: event.data,
        });
        break;
    }
  }
}
```

---

## 5. 관찰 가능성 전략

<!-- collab:anchor id="src-observability-strategy" -->

### 5.1 분산 추적

```typescript
// 서비스 간 trace context 전파
// HTTP 헤더: W3C Trace Context (traceparent, tracestate)
// gRPC metadata: 자동 전파 (OpenTelemetry gRPC 인스트루멘테이션)

// 비즈니스 이벤트에 trace ID 포함
const paymentEvent = {
  type: 'payment.completed',
  data: { ... },
  trace: {
    traceId: context.activeSpan?.spanContext().traceId,
    spanId: context.activeSpan?.spanContext().spanId,
  },
};
```

### 5.2 서비스 메시 (Istio)

```yaml
# VirtualService — 트래픽 가중치 조절
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: auth-service
spec:
  hosts:
    - auth-service
  http:
    - match:
        - headers:
            x-feature-flag:
              exact: 'new-auth-service'
      route:
        - destination:
            host: auth-service-v2
    - route:
        - destination:
            host: auth-service-v1
          weight: 90
        - destination:
            host: auth-service-v2
          weight: 10  # 10% 카나리 배포
```

---

## 6. 리스크 관리

<!-- collab:anchor id="src-migration-risks" -->

### 6.1 식별된 리스크

| 리스크 | 가능성 | 영향 | 완화 전략 |
|---|:---:|:---:|---|
| 데이터 일관성 손실 (이중 기록 중) | 중간 | 높음 | 트랜잭션 outbox 패턴 |
| gRPC 지연으로 API 성능 저하 | 낮음 | 중간 | 캐싱 + 타임아웃 설정 |
| Kafka 장애 시 이벤트 누락 | 낮음 | 높음 | DLQ + 재처리 로직 |
| 팀 학습 곡선 (k8s, gRPC 등) | 높음 | 중간 | 교육 + Pair 프로그래밍 |

### 6.2 롤백 계획

```
각 서비스 분리 단계별 롤백 기준:
  - 에러율 > 1% 상승
  - p99 응답시간 > 기존 대비 50% 악화
  - 데이터 불일치 감지

롤백 절차:
  1. Feature Flag 즉시 비활성화 (< 1분)
  2. Istio 트래픽 100% 구 서비스로 전환
  3. 원인 분석 후 재시도 일정 결정
```

---

## 부록

### A. 마이크로서비스 준비도 평가

```
체크리스트: (각 서비스 분리 전)
  □ 독립 배포 파이프라인 구성
  □ 독립 DB 프로비저닝
  □ 헬스체크 엔드포인트 구현
  □ 그레이스풀 셧다운 구현
  □ 분산 추적 설정
  □ 구조화된 로깅 적용
  □ SLO/SLA 정의
  □ 알림 및 대시보드 구성
  □ 부하 테스트 수행
  □ 재해 복구 테스트 수행
```

### B. 기술 스택 표준

| 구분 | 기술 | 비고 |
|---|---|---|
| 런타임 | Node.js 22 LTS | 모든 서비스 통일 |
| 컨테이너 | Docker | 멀티스테이지 빌드 |
| 오케스트레이션 | Kubernetes 1.30 | EKS |
| 서비스 메시 | Istio 1.22 | 트래픽 관리 |
| 동기 통신 | gRPC (protobuf) | 내부 서비스 간 |
| 비동기 통신 | Apache Kafka 3.7 | 이벤트 버스 |
| 추적 | OpenTelemetry | Jaeger UI |
| 메트릭 | Prometheus + Grafana | — |
