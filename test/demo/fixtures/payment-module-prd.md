# 결제 모듈 PRD v2.1

> **문서 상태:** 검토 중  
> **작성자:** 이지수 (Product)  
> **최종 수정:** 2026-06-03  
> **버전:** 2.1.0  
> **이전 버전:** [PRD v1.8](./payment-module-prd-v1.8.md)

---

## 목차

1. [개요 및 배경](#1-개요-및-배경)
2. [문제 정의](#2-문제-정의)
3. [목표 및 성공 지표](#3-목표-및-성공-지표)
4. [사용자 스토리](#4-사용자-스토리)
5. [기능 요구사항](#5-기능-요구사항)
6. [비기능 요구사항](#6-비기능-요구사항)
7. [API 설계](#7-api-설계)
8. [에러 처리 정책](#8-에러-처리-정책)
9. [보안 요구사항](#9-보안-요구사항)
10. [테스트 계획](#10-테스트-계획)
11. [배포 계획](#11-배포-계획)
12. [미해결 사항](#12-미해결-사항)

---

## 1. 개요 및 배경

### 1.1 제품 비전

Pebble v2는 **소규모 팀을 위한 통합 업무 플랫폼**으로, 결제 모듈은 SaaS 구독과 팀별 과금의 핵심 기반입니다. v1 결제 시스템은 Stripe 단일 PG에 의존하며, 국내 사용자의 결제 성공률이 해외 사용자 대비 **23%p 낮은 문제**가 지속되어 왔습니다.

### 1.2 배경

```mermaid
graph LR
  A[사용자] -->|결제 요청| B[Pebble Frontend]
  B -->|결제 초기화| C[Payment Service]
  C -->|PG 라우팅| D{라우터}
  D -->|국내| E[토스페이먼츠]
  D -->|해외/fallback| F[Stripe]
  E & F -->|결과| C
  C -->|Webhook| G[이벤트 버스]
  G -->|구독 갱신| H[Subscription Service]
```

**v1의 한계점:**

| 문제 | 영향 | 심각도 |
|---|---|---|
| 국내 카드 성공률 낮음 | 전환율 -23%p | 🔴 Critical |
| Stripe 장애 시 결제 불가 | SLA 위반 | 🔴 Critical |
| 에러 메시지 불명확 | CS 문의 +47% | 🟠 High |
| 멱등성 처리 미흡 | 중복 결제 발생 | 🔴 Critical |
| 국제 카드 분기 로직 없음 | 사용자 혼란 | 🟡 Medium |

### 1.3 이해관계자

| 역할 | 이름 | 관심사 |
|---|---|---|
| Product Owner | 김민준 | 전환율, 수익 |
| Tech Lead | 박성호 | 안정성, 유지보수성 |
| Design Lead | 최수연 | UX, 에러 UX |
| Finance | 정재원 | 정산, 세금계산서 |
| Legal | 유현아 | PCI-DSS 준수 |

---

## 2. 문제 정의

### 2.1 사용자 불편

<!-- collab:anchor id="src-user-pain" -->

*"카드 결제를 눌렀는데 '오류가 발생했습니다'만 나와서 왜 실패했는지 모르겠어요."*  
— 사용자 인터뷰, 2026-05-15

구체적인 불편 사례:

1. **결제 실패 후 이유를 알 수 없음**
   - 에러 코드가 사용자에게 노출되지 않음
   - "다시 시도해주세요" 외 안내 없음
   - 어떤 카드/방법으로 재시도해야 하는지 불명확

2. **중복 청구 우려**
   - 결제 중 네트워크 단절 시 처리 결과 불확실
   - 새로고침 후 동일 결제가 재시도되는 경우 발생
   - 환불 요청 CS 문의가 월 평균 32건

3. **구독 갱신 실패 후 서비스 중단**
   - 자동 갱신 실패 시 즉시 서비스 중단
   - 유예 기간 없음
   - 갱신 실패 알림이 너무 늦게 전달됨

### 2.2 비즈니스 영향

```
월간 결제 시도 건수: 약 8,400건
결제 실패율: 국내 18.3%, 해외 7.2%
실패로 인한 이탈율: 61%
월 이탈 추산 매출: ₩ 14,200,000
```

> **중요:** 결제 실패의 61%는 재시도 시 성공 가능한 *일시적 실패*입니다.  
> 적절한 에러 처리와 재시도 안내만으로도 이탈률을 30%p 이상 개선할 수 있습니다.

---

## 3. 목표 및 성공 지표

### 3.1 목표

<!-- collab:anchor id="src-goals-kpi" -->

**Primary Goal:** 결제 성공률을 국내 95%+, 해외 97%+로 개선

**Secondary Goals:**
- 결제 관련 CS 문의 50% 감소
- 중복 결제 사고 Zero
- 구독 갱신 유예 기간 도입으로 비자발적 이탈 30% 감소

### 3.2 성공 지표 (KPI)

| 지표 | 현재 | 목표 | 측정 방법 |
|---|---|---|---|
| 국내 카드 결제 성공률 | 81.7% | ≥ 95% | PG 콘솔 + 자체 로깅 |
| 해외 카드 결제 성공률 | 92.8% | ≥ 97% | PG 콘솔 |
| 결제 CS 문의 건수 | 월 142건 | ≤ 71건 | Zendesk 집계 |
| 중복 결제 발생 | 월 3.2건 | 0건 | 정산 대조 |
| 자동 갱신 성공률 | 88% | ≥ 97% | Subscription Service |
| 결제 완료 p95 응답시간 | 4.2초 | ≤ 3초 | Datadog APM |

### 3.3 제외 범위 (Out of Scope)

- ~~PG사 계약 재협상~~: 인프라팀 별도 진행
- ~~가상계좌 지원~~: v2.2 예정
- ~~분할납부~~: v3.0 예정
- ~~해외 법인 세금계산서~~: Legal 별도 진행

---

## 4. 사용자 스토리

<!-- collab:anchor id="src-user-stories" -->

### 4.1 결제 진입

```
Given 구독 플랜 선택 화면에서
When 사용자가 "결제하기" 버튼을 클릭하면
Then 토스페이먼츠 결제 위젯이 즉시 렌더링되고
  And 기존 등록 카드가 있다면 선택 상태로 표시된다
  And 결제 예정 금액과 부가세가 명시된다
```

```
Given 결제 위젯이 열린 상태에서
When 사용자가 새 카드를 입력하면
Then 카드 번호 유효성이 실시간으로 검증되고
  And 카드사 로고가 자동으로 표시된다
  And 국제 카드인 경우 Stripe 처리 안내가 표시된다
```

### 4.2 결제 처리 중

```
Given 사용자가 결제 버튼을 클릭한 상태에서
When PG에 결제 요청을 전송하면
Then 스피너와 "결제를 처리하고 있습니다" 메시지가 표시되고
  And 뒤로가기 및 새로고침이 비활성화된다
  And 30초 이상 응답 없으면 "결제 상태 확인 중" 메시지로 전환된다
```

### 4.3 결제 성공

```
Given 결제가 성공적으로 완료된 상태에서
Then 성공 애니메이션과 함께 완료 화면이 표시되고
  And 영수증 이메일이 3분 이내 발송되고
  And 구독 상태가 즉시 활성화되고
  And 성공 이벤트가 이벤트 버스에 발행된다
```

### 4.4 결제 실패 — 핵심 스토리

```
Given 결제가 실패한 상태에서
When 에러 유형이 "카드 한도 초과"인 경우
Then "카드 한도가 부족합니다. 다른 카드를 사용하시거나 한도를 확인해주세요."가 표시되고
  And "다른 결제 수단으로 시도" 버튼이 표시되고
  And 결제 위젯이 유지되어 즉시 재시도 가능하다
```

```
Given 결제가 실패한 상태에서
When 에러 유형이 "일시적 오류"인 경우
Then "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요."가 표시되고
  And 자동으로 3초 후 재시도 카운트다운이 시작된다
  And 최대 2회 자동 재시도 후 수동 재시도 안내로 전환된다
```

### 4.5 구독 갱신

```
Given 구독 갱신일이 3일 남은 사용자에게
Then 갱신 예정 알림이 이메일 + 인앱으로 발송된다

Given 자동 갱신이 실패한 경우
Then 7일 유예 기간이 시작되고
  And 매일 갱신 실패 + 재결제 유도 알림이 발송되고
  And 7일 후에도 갱신 실패 시 서비스가 일시 중단된다
```

---

## 5. 기능 요구사항

<!-- collab:anchor id="src-functional-req" -->

### 5.1 PG 라우팅

#### 5.1.1 국내/해외 카드 자동 분류

```typescript
// 카드 BIN(Bank Identification Number) 기반 국가 판별
interface CardRoutingRule {
  binPrefix: string[];        // BIN 범위 예: ['423445', '453997']
  cardNetwork: 'VISA' | 'MASTERCARD' | 'AMEX' | 'JCB' | 'LOCAL';
  country: string;            // ISO 3166-1 alpha-2
  preferredPg: 'toss' | 'stripe';
  fallbackPg?: 'toss' | 'stripe';
}

interface CardRoutingResult {
  pg: 'toss' | 'stripe';
  reason: 'bin_match' | 'network_match' | 'default';
  isInternational: boolean;
}

// 라우팅 우선순위
// 1. BIN 테이블 직접 조회 (98%+ 정확도)
// 2. 카드 네트워크 추론 (JCB → 해외, LOCAL → 국내)
// 3. 기본값: 국내 → 토스, 해외 → Stripe
```

#### 5.1.2 Fallback 로직

```
결제 요청 수신
  ↓
Primary PG 요청 (토스 또는 Stripe)
  ↓
성공? → 결제 완료 처리
실패? ↓
  ├─ 네트워크 오류 / 타임아웃 → Fallback PG 시도
  ├─ 카드 거절 (PAY_DECLINED) → Fallback 없음 (사용자 재입력 필요)
  └─ PG 내부 오류 → Fallback PG 시도
        ↓
      Fallback PG 요청
        ↓
      성공? → 결제 완료 처리 (Fallback 경로 로깅)
      실패? → 최종 실패 처리
```

> ⚠️ **주의:** Fallback 시도는 반드시 **동일 `orderId`**로 요청합니다. 멱등성 키를 공유하여 중복 결제를 방지합니다.

### 5.2 결제 위젯 동작

#### 5.2.1 위젯 초기화 시퀀스

```
Client                     Payment Service         토스페이먼츠
  |                              |                       |
  |-- POST /payments/init ------>|                       |
  |                              |-- 결제 의도 생성 ---->|
  |                              |<-- paymentKey --------|
  |<-- { paymentKey, clientKey } |                       |
  |                              |                       |
  |-- 위젯 초기화 (clientKey) -->|                       |
  |<-- 위젯 렌더링 완료 ---------|                       |
```

#### 5.2.2 결제 완료 확인

```
Client                     Payment Service         토스페이먼츠
  |                              |                       |
  |-- POST /payments/confirm --->|                       |
  |   { orderId, paymentKey }    |                       |
  |                              |-- 결제 승인 확인 ---->|
  |                              |<-- 결제 결과 ---------|
  |                              |                       |
  |                              |-- 이벤트 발행 ------->|
  |<-- { status, receipt } ------|                       |
```

### 5.3 에러 코드 체계

<!-- collab:anchor id="src-error-cases" -->

#### 5.3.1 에러 분류

| 에러 코드 | 분류 | 사용자 메시지 | 재시도 가능 | CS 이관 |
|---|---|---|---|---|
| `PAY_DECLINED` | 카드 거절 | "카드가 거절되었습니다. 카드사에 문의하거나 다른 카드를 사용해주세요." | ❌ | ✅ |
| `PAY_LIMIT_EXCEEDED` | 한도 초과 | "카드 한도가 부족합니다. 한도를 확인하거나 다른 카드를 사용해주세요." | ❌ | ❌ |
| `PAY_TIMEOUT` | 타임아웃 | "결제 처리 시간이 초과되었습니다. 잠시 후 다시 시도해주세요." | ✅ | ❌ |
| `PAY_DUPLICATE` | 중복 요청 | "이미 처리된 결제입니다. 잠시 후 결제 내역을 확인해주세요." | ❌ | ✅ |
| `PAY_NETWORK` | 네트워크 오류 | "일시적인 통신 오류가 발생했습니다. 잠시 후 다시 시도해주세요." | ✅ | ❌ |
| `PAY_FRAUD` | 부정 거래 의심 | "이 결제는 처리할 수 없습니다. 고객센터에 문의해주세요." | ❌ | ✅ |
| `PAY_CARD_EXPIRED` | 만료 카드 | "카드 유효기간이 만료되었습니다. 새 카드를 등록해주세요." | ❌ | ❌ |
| `PAY_INVALID_CARD` | 잘못된 카드 정보 | "카드 정보를 다시 확인해주세요." | ❌ | ❌ |
| `PAY_3DS_FAILED` | 3D Secure 실패 | "카드 본인 인증에 실패했습니다. 다시 시도해주세요." | ✅ | ❌ |
| `PAY_SYSTEM_ERROR` | 시스템 오류 | "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요." | ✅ | ❌ |

#### 5.3.2 재시도 정책

```typescript
interface RetryPolicy {
  errorCode: string;
  maxAttempts: number;         // 최대 재시도 횟수
  delayStrategy: 'immediate' | 'exponential' | 'fixed';
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier?: number;  // exponential 전략 시 사용
}

const RETRY_POLICIES: RetryPolicy[] = [
  {
    errorCode: 'PAY_TIMEOUT',
    maxAttempts: 2,
    delayStrategy: 'fixed',
    initialDelayMs: 3000,
    maxDelayMs: 3000,
  },
  {
    errorCode: 'PAY_NETWORK',
    maxAttempts: 3,
    delayStrategy: 'exponential',
    initialDelayMs: 1000,
    maxDelayMs: 8000,
    backoffMultiplier: 2,
  },
  {
    errorCode: 'PAY_SYSTEM_ERROR',
    maxAttempts: 2,
    delayStrategy: 'exponential',
    initialDelayMs: 2000,
    maxDelayMs: 6000,
    backoffMultiplier: 1.5,
  },
];
```

### 5.4 멱등성 처리

<!-- collab:anchor id="src-idempotency" -->

#### 5.4.1 멱등성 키 생성

```typescript
// 멱등성 키: {userId}-{planId}-{billingCycle}-{timestamp-rounded-to-minute}
// 예: user_8H2K9X-plan_pro-2026-06-15
type IdempotencyKey = `${UserId}-${PlanId}-${BillingCycle}`;

interface PaymentIntent {
  orderId: string;             // 전역 고유 주문 ID
  idempotencyKey: IdempotencyKey;
  amount: number;              // 원 단위 정수
  currency: 'KRW' | 'USD';
  userId: string;
  planId: string;
  metadata: Record<string, string>;
}

// 멱등성 체크: Redis TTL 60분
// orderId → { status, paymentKey, amount } 저장
// 동일 orderId 재요청 시 저장된 결과 반환
```

#### 5.4.2 중복 결제 방지 플로우

```
1. 클라이언트가 /payments/init 호출
2. 서버가 Redis에서 orderId 확인
   - 존재 + 완료 상태: 완료 결과 즉시 반환 (중복 방지)
   - 존재 + 처리 중: 처리 중 상태 반환 (클라이언트 폴링 유도)
   - 미존재: 새 결제 의도 생성
3. PG에 결제 요청
4. 결과를 Redis에 저장 (TTL: 60분)
5. DB에 결제 기록 영구 저장
```

### 5.5 구독 갱신 자동화

<!-- collab:anchor id="src-subscription-renewal" -->

#### 5.5.1 갱신 스케줄

```
갱신일 D-3:  이메일 + 인앱 알림 발송
갱신일 D-0:  03:00 자동 갱신 시도 (배치)
              → 실패 시: 09:00, 15:00, 21:00 재시도
갱신일 D+1:  갱신 실패 알림 + 카드 업데이트 유도
갱신일 D+3:  2차 갱신 시도 + 긴급 알림
갱신일 D+7:  서비스 일시 중단 + 복구 안내
```

#### 5.5.2 갱신 실패 처리

```typescript
type RenewalFailureAction =
  | { kind: 'retry'; retryAt: Date }
  | { kind: 'notify'; channel: 'email' | 'push' | 'sms' }
  | { kind: 'suspend'; gracePeriodEndsAt: Date }
  | { kind: 'cancel' };

interface RenewalFailureState {
  userId: string;
  subscriptionId: string;
  failedAt: Date;
  attemptCount: number;
  lastErrorCode: string;
  gracePeriodEndsAt?: Date;
  nextAction: RenewalFailureAction;
}
```

---

## 6. 비기능 요구사항

<!-- collab:anchor id="src-nonfunctional-req" -->

### 6.1 성능

| 항목 | 요구사항 | 측정 기준 |
|---|---|---|
| 결제 초기화 응답 | p95 < 500ms | Datadog APM |
| PG 결제 완료 응답 | p95 < 3,000ms | Datadog APM |
| Webhook 처리 | p99 < 2,000ms | Datadog APM |
| 배치 갱신 처리 | 10,000건/시간 | 배치 모니터링 |

### 6.2 가용성 및 안정성

- **SLA:** 99.9% (월간 다운타임 43분 이하)
- **RTO:** 5분 (장애 복구 목표 시간)
- **RPO:** 0 (결제 데이터 손실 허용 없음)
- **Circuit Breaker:** PG 오류율 > 30% 시 Fallback PG 자동 전환
- **Rate Limit:** 사용자당 분당 결제 시도 5회, 글로벌 초당 200 TPS

### 6.3 확장성

```
현재 부하: 8,400건/월 (280건/일)
1년 목표: 50,000건/월 (1,667건/일)
피크 예상: 일 평균의 5배 (Black Friday 수준)

결제 서비스: Horizontal scaling (Kubernetes HPA)
DB: Read replica + Connection pooling (PgBouncer)
Redis: Cluster 구성으로 고가용성
```

### 6.4 모니터링 요구사항

**핵심 알림 조건:**

```yaml
alerts:
  - name: payment_failure_rate_high
    condition: failure_rate > 10% (5분 슬라이딩 윈도우)
    severity: critical
    channels: [slack-payments, pagerduty]

  - name: pg_latency_high
    condition: p95_latency > 5000ms
    severity: warning
    channels: [slack-payments]

  - name: duplicate_payment_detected
    condition: count > 0
    severity: critical
    channels: [slack-payments, pagerduty, email-finance]

  - name: webhook_lag_high
    condition: processing_lag > 30s
    severity: warning
    channels: [slack-payments]
```

---

## 7. API 설계

<!-- collab:anchor id="src-api-design" -->

### 7.1 엔드포인트 목록

#### `POST /api/v2/payments/init`

결제 의도를 초기화하고 PG 위젯 초기화에 필요한 정보를 반환합니다.

**Request:**
```json
{
  "planId": "plan_pro_monthly",
  "billingCycle": "monthly",
  "couponCode": "WELCOME10",
  "metadata": {
    "source": "upgrade_modal",
    "campaignId": "spring_2026"
  }
}
```

**Response (201 Created):**
```json
{
  "orderId": "ord_8H2K9X3F",
  "paymentKey": "pk_live_...",
  "clientKey": "ck_live_...",
  "amount": 29700,
  "currency": "KRW",
  "breakdown": {
    "originalAmount": 33000,
    "discount": 3300,
    "tax": 0
  },
  "expiresAt": "2026-06-03T15:30:00Z",
  "pg": "toss"
}
```

**에러 응답:**
```json
{
  "error": {
    "code": "PLAN_NOT_FOUND",
    "message": "요청한 플랜을 찾을 수 없습니다.",
    "requestId": "req_abc123"
  }
}
```

#### `POST /api/v2/payments/confirm`

PG에서 결제를 최종 승인합니다.

**Request:**
```json
{
  "orderId": "ord_8H2K9X3F",
  "paymentKey": "pk_live_...",
  "amount": 29700
}
```

**Response (200 OK):**
```json
{
  "paymentId": "pay_9K4L2M5N",
  "status": "COMPLETED",
  "amount": 29700,
  "currency": "KRW",
  "method": "CARD",
  "card": {
    "last4": "1234",
    "brand": "VISA",
    "issuer": "신한카드"
  },
  "receiptUrl": "https://receipt.pebble.app/pay_9K4L2M5N",
  "paidAt": "2026-06-03T15:22:31Z",
  "subscription": {
    "id": "sub_7G3H1I8J",
    "status": "ACTIVE",
    "nextBillingAt": "2026-07-03T00:00:00Z"
  }
}
```

#### `GET /api/v2/payments/{paymentId}`

특정 결제 상세 정보를 조회합니다.

**Response (200 OK):**
```json
{
  "paymentId": "pay_9K4L2M5N",
  "orderId": "ord_8H2K9X3F",
  "status": "COMPLETED",
  "amount": 29700,
  "currency": "KRW",
  "pg": "toss",
  "pgTransactionId": "toss_20260603152231",
  "idempotencyKey": "user_abc-plan_pro-2026-06",
  "createdAt": "2026-06-03T15:21:00Z",
  "completedAt": "2026-06-03T15:22:31Z",
  "metadata": {}
}
```

#### `POST /api/v2/payments/{paymentId}/refund`

환불을 처리합니다.

**Request:**
```json
{
  "amount": 14850,
  "reason": "CUSTOMER_REQUEST",
  "memo": "월 중도 해지 - 50% 환불"
}
```

**Response (200 OK):**
```json
{
  "refundId": "ref_2P5Q7R9S",
  "paymentId": "pay_9K4L2M5N",
  "status": "COMPLETED",
  "amount": 14850,
  "refundedAt": "2026-06-03T16:00:00Z",
  "estimatedArrival": "2026-06-05"
}
```

### 7.2 Webhook 이벤트

#### 이벤트 스키마

```typescript
interface WebhookEvent<T = unknown> {
  id: string;                  // 이벤트 고유 ID (멱등성 처리용)
  type: WebhookEventType;
  version: '2.0';
  timestamp: string;           // ISO 8601
  data: T;
  signature: string;           // HMAC-SHA256
}

type WebhookEventType =
  | 'payment.completed'
  | 'payment.failed'
  | 'payment.refunded'
  | 'subscription.renewed'
  | 'subscription.renewal_failed'
  | 'subscription.cancelled';
```

#### `payment.completed` 예시

```json
{
  "id": "evt_1A2B3C4D",
  "type": "payment.completed",
  "version": "2.0",
  "timestamp": "2026-06-03T15:22:31Z",
  "data": {
    "paymentId": "pay_9K4L2M5N",
    "orderId": "ord_8H2K9X3F",
    "userId": "user_abc123",
    "amount": 29700,
    "planId": "plan_pro_monthly",
    "subscriptionId": "sub_7G3H1I8J"
  },
  "signature": "sha256=..."
}
```

#### Webhook 처리 요구사항

1. **멱등성:** `evt_id`를 DB에 저장하여 중복 처리 방지
2. **순서 보장 불요:** Webhook은 순서 없이 도달할 수 있음
3. **재전송:** 실패 응답(5xx) 시 1분, 5분, 30분, 2시간 간격으로 최대 5회 재전송
4. **타임아웃:** 30초 내 응답 없으면 실패로 처리
5. **검증:** `X-Pebble-Signature` 헤더의 HMAC-SHA256 검증 필수

---

## 8. 에러 처리 정책

<!-- collab:anchor id="src-error-policy" -->

### 8.1 에러 UX 원칙

> **원칙 1:** 사용자는 "무엇이 잘못됐는가"와 "어떻게 해결할 수 있는가"를 항상 알아야 한다.  
> **원칙 2:** 에러 메시지에 기술 용어(에러 코드, API 응답 등)를 노출하지 않는다.  
> **원칙 3:** 사용자가 취할 수 있는 다음 행동을 명확히 제시한다.

### 8.2 에러 화면 컴포넌트

```typescript
interface PaymentErrorView {
  icon: 'warning' | 'card' | 'network' | 'lock';
  title: string;                // 짧고 명확한 에러 제목
  description: string;          // 원인 및 해결 방법 설명
  primaryAction?: {
    label: string;
    handler: () => void;
  };
  secondaryAction?: {
    label: string;
    handler: () => void;
  };
  csContactLink?: boolean;      // CS 문의 링크 표시 여부
}

// 에러 코드별 뷰 매핑
const ERROR_VIEWS: Record<string, PaymentErrorView> = {
  PAY_DECLINED: {
    icon: 'card',
    title: '카드가 거절되었습니다',
    description: '카드사에서 이 결제를 승인하지 않았습니다. 다른 카드를 사용하거나 카드사에 문의해주세요.',
    primaryAction: { label: '다른 카드로 결제', handler: resetPaymentWidget },
    secondaryAction: { label: '고객센터 문의', handler: openCS },
    csContactLink: true,
  },
  PAY_TIMEOUT: {
    icon: 'network',
    title: '결제 처리 시간이 초과되었습니다',
    description: '잠시 후 다시 시도해주세요. 결제가 완료된 경우 중복 청구되지 않습니다.',
    primaryAction: { label: '다시 시도', handler: retryPayment },
  },
  // ...
};
```

### 8.3 재시도 UI

재시도 가능한 에러의 경우 사용자에게 카운트다운을 보여줍니다:

```
결제에 일시적인 오류가 발생했습니다.
3초 후 자동으로 다시 시도합니다.
[지금 재시도]  [취소]
```

재시도 횟수 초과 시:

```
결제 재시도 한도를 초과했습니다.
잠시 후 직접 시도하거나 고객센터에 문의해주세요.
[고객센터 문의]  [나중에 결제하기]
```

---

## 9. 보안 요구사항

<!-- collab:anchor id="src-security-req" -->

### 9.1 PCI-DSS 준수

```
PCI-DSS Level 1 준수 필수 항목:

□ 카드 정보 서버 저장 금지 (PAN, CVV, PIN)
□ HTTPS 전용 통신 (TLS 1.2+)
□ 토큰화(Tokenization) 적용
□ 접근 로그 최소 12개월 보존
□ 연간 QSA 감사
□ 취약점 스캔 분기별 실시
```

### 9.2 토큰화 전략

```
사용자 → PG 위젯 (카드 정보 직접 입력)
PG → 토큰 반환 (고유 카드 토큰)
우리 서버 → 토큰만 저장 (카드 정보 절대 비저장)

재결제 시: 저장된 토큰 사용
카드 유효기간 만료 시: PG가 토큰 갱신 (Automatic Token Refresh)
```

### 9.3 Webhook 서명 검증

```typescript
// Webhook 수신 시 서명 검증 (Express.js 미들웨어)
const verifyWebhookSignature = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const signature = req.headers['x-pebble-signature'] as string;
  const rawBody = req.rawBody; // Buffer

  if (!signature || !rawBody) {
    res.status(400).json({ error: 'Missing signature or body' });
    return;
  }

  const expectedSig = `sha256=${
    crypto
      .createHmac('sha256', process.env.WEBHOOK_SECRET!)
      .update(rawBody)
      .digest('hex')
  }`;

  // Timing-safe comparison (타이밍 공격 방지)
  if (!crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSig),
  )) {
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  next();
};
```

### 9.4 IP 화이트리스트

```yaml
# PG Webhook 허용 IP (토스페이먼츠 기준)
toss_webhook_ips:
  - 103.20.0.0/14
  - 210.183.229.0/24
  # 실제 IP는 토스 Docs 참조

# Stripe Webhook 허용 IP
stripe_webhook_ips:
  - 3.18.12.63/32
  - 3.130.192.231/32
  # stripe-ip-ranges.json 파일 참조
```

---

## 10. 테스트 계획

<!-- collab:anchor id="src-test-plan" -->

### 10.1 단위 테스트

```typescript
// 에러 코드 분류 테스트
describe('PaymentErrorClassifier', () => {
  describe('토스페이먼츠 에러 코드 변환', () => {
    it.each([
      ['NOT_AVAILABLE_PAYMENT', 'PAY_DECLINED'],
      ['EXCEED_MAX_CARD_INSTALLMENT_PLAN', 'PAY_DECLINED'],
      ['INVALID_CARD_EXPIRATION', 'PAY_CARD_EXPIRED'],
      ['EXCEED_MAX_PAYMENT_AMOUNT', 'PAY_LIMIT_EXCEEDED'],
      ['CARD_PROCESSING_ERROR', 'PAY_SYSTEM_ERROR'],
      ['BELOW_MINIMUM_AMOUNT', 'PAY_INVALID_AMOUNT'],
    ])('토스 %s → %s', (tosCode, expected) => {
      expect(classifyTossError(tosCode)).toBe(expected);
    });
  });

  describe('Stripe 에러 코드 변환', () => {
    it.each([
      ['card_declined', 'PAY_DECLINED'],
      ['insufficient_funds', 'PAY_LIMIT_EXCEEDED'],
      ['expired_card', 'PAY_CARD_EXPIRED'],
      ['processing_error', 'PAY_SYSTEM_ERROR'],
      ['do_not_honor', 'PAY_DECLINED'],
    ])('Stripe %s → %s', (stripeCode, expected) => {
      expect(classifyStripeError(stripeCode)).toBe(expected);
    });
  });
});

// 멱등성 키 생성 테스트
describe('IdempotencyKeyGenerator', () => {
  it('같은 요청에 대해 동일한 키를 생성한다', () => {
    const key1 = generateIdempotencyKey('user_abc', 'plan_pro', '2026-06');
    const key2 = generateIdempotencyKey('user_abc', 'plan_pro', '2026-06');
    expect(key1).toBe(key2);
  });

  it('다른 사용자에 대해 다른 키를 생성한다', () => {
    const key1 = generateIdempotencyKey('user_abc', 'plan_pro', '2026-06');
    const key2 = generateIdempotencyKey('user_xyz', 'plan_pro', '2026-06');
    expect(key1).not.toBe(key2);
  });
});
```

### 10.2 통합 테스트

```typescript
describe('결제 플로우 통합 테스트', () => {
  let testUser: User;
  let tossStub: TossStub;

  beforeEach(async () => {
    testUser = await createTestUser({ plan: 'free' });
    tossStub = new TossStub({ mode: 'success' });
  });

  it('정상 결제 플로우', async () => {
    // 1. 결제 초기화
    const initRes = await request(app)
      .post('/api/v2/payments/init')
      .auth(testUser.token, { type: 'bearer' })
      .send({ planId: 'plan_pro_monthly' });

    expect(initRes.status).toBe(201);
    expect(initRes.body.orderId).toBeDefined();

    // 2. 결제 확인
    const confirmRes = await request(app)
      .post('/api/v2/payments/confirm')
      .auth(testUser.token, { type: 'bearer' })
      .send({
        orderId: initRes.body.orderId,
        paymentKey: 'test_pk',
        amount: initRes.body.amount,
      });

    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.status).toBe('COMPLETED');

    // 3. 구독 상태 확인
    const sub = await SubscriptionService.findByUserId(testUser.id);
    expect(sub.status).toBe('ACTIVE');
    expect(sub.plan).toBe('plan_pro_monthly');
  });

  it('중복 결제 방지', async () => {
    const { orderId } = await initPayment(testUser);

    // 첫 번째 결제 확인
    await confirmPayment(orderId, testUser);

    // 동일 orderId로 재시도
    const duplicateRes = await request(app)
      .post('/api/v2/payments/confirm')
      .auth(testUser.token, { type: 'bearer' })
      .send({ orderId, paymentKey: 'test_pk', amount: 29700 });

    // 중복이므로 기존 결과 반환 (새로 처리 안 함)
    expect(duplicateRes.status).toBe(200);
    expect(duplicateRes.body.status).toBe('COMPLETED');

    // DB에 결제 기록이 1건만 있어야 함
    const payments = await Payment.findAll({ where: { orderId } });
    expect(payments).toHaveLength(1);
  });
});
```

### 10.3 부하 테스트 계획

```yaml
# k6 부하 테스트 시나리오
scenarios:
  normal_load:
    description: "일반 트래픽 시뮬레이션"
    vus: 50
    duration: 10m
    target_rps: 10

  peak_load:
    description: "피크 트래픽 (일 평균 5배)"
    vus: 200
    duration: 5m
    target_rps: 50

  spike_test:
    description: "순간 급등 테스트"
    stages:
      - duration: 1m, target: 10
      - duration: 30s, target: 200   # 스파이크
      - duration: 1m, target: 10

성공 기준:
  - p95 응답시간 < 3000ms
  - 에러율 < 0.1%
  - 중복 결제 발생: 0건
```

### 10.4 QA 체크리스트

- [ ] 정상 결제 (국내 카드)
- [ ] 정상 결제 (해외 카드 → Stripe 라우팅)
- [ ] 카드 거절 → 에러 메시지 확인
- [ ] 한도 초과 → 다른 카드 안내
- [ ] 타임아웃 → 자동 재시도 카운트다운
- [ ] 중복 클릭 → 중복 결제 방지 확인
- [ ] 네트워크 단절 중 결제 → 상태 복구
- [ ] Webhook 수신 실패 → 재전송 확인
- [ ] 자동 갱신 성공
- [ ] 자동 갱신 실패 → 유예 기간 확인
- [ ] 유예 기간 만료 → 서비스 중단 확인
- [ ] 환불 요청 → 환불 처리 확인

---

## 11. 배포 계획

<!-- collab:anchor id="src-deploy-plan" -->

### 11.1 단계별 롤아웃

```
Phase 1 (Week 1): 개발 환경 통합 테스트
  - 토스 Sandbox 연동 완료
  - Stripe Test Mode 연동 완료
  - 에러 처리 UI 구현 완료

Phase 2 (Week 2): 스테이징 검증
  - 실제 카드 소액 결제 테스트 (팀원 대상)
  - PG 전환 시나리오 테스트
  - Webhook 수신 검증

Phase 3 (Week 3): 점진적 프로덕션 배포
  - 신규 가입자 5% → 결제 v2 적용
  - 기존 구독 갱신 → v1 유지 (안정성 확보 후 전환)
  - 72시간 집중 모니터링

Phase 4 (Week 4): 전체 배포
  - 신규 가입 100% v2
  - 기존 구독 갱신 v2로 순차 전환 (기간 내 갱신 시점에)
  - Feature Flag 해제
```

### 11.2 롤백 계획

```
롤백 트리거:
  - 결제 성공률 < 75% (5분 평균)
  - 중복 결제 발생
  - 에러율 > 5%

롤백 절차:
  1. Slack 알림 즉시 발송 (#incidents)
  2. Feature Flag를 v1으로 즉시 전환 (< 1분)
  3. 실행 중인 v2 결제 트랜잭션 완료 대기
  4. 원인 분석 시작
  5. Hotfix 또는 차주 재배포 결정
```

---

## 12. 미해결 사항

<!-- collab:anchor id="src-open-questions" -->

### 12.1 결정 필요 항목

| # | 질문 | 담당 | 마감 |
|---|---|---|---|
| OQ-1 | 국제 카드 결제 시 Stripe 수수료(2.9%+30¢)를 가격에 반영할지 여부 | 김민준(PO) + 정재원(Finance) | 2026-06-10 |
| OQ-2 | 구독 유예 기간 중 서비스 기능 제한 범위 (읽기 전용? 신규 생성 불가?) | 김민준(PO) | 2026-06-08 |
| OQ-3 | 토스 → Stripe Fallback 시 사용자에게 PG 전환 사실을 알릴지 여부 | 최수연(Design) | 2026-06-09 |
| OQ-4 | 결제 실패 로그의 개인정보 처리 방침 (카드 마지막 4자리 저장 허용 여부) | 유현아(Legal) | 2026-06-07 |

### 12.2 기술 리스크

| 리스크 | 가능성 | 영향도 | 완화 전략 |
|---|---|---|---|
| 토스 API 변경으로 인한 브레이킹 체인지 | 낮음 | 높음 | 버전 핀 + API 래퍼 레이어 |
| Redis 장애 시 멱등성 처리 불가 | 낮음 | 높음 | Redis Sentinel + DB 폴백 |
| PG 동시에 두 곳 모두 장애 | 매우 낮음 | 매우 높음 | 수동 결제 대기 + 즉시 알림 |
| BIN 테이블 업데이트 지연 | 중간 | 중간 | 주간 자동 업데이트 + 수동 보정 |

---

## 부록

### A. 관련 문서

- [토스페이먼츠 개발자 문서](https://docs.tosspayments.com)
- [Stripe API Reference](https://stripe.com/docs/api)
- [PCI-DSS v4.0 요약](./pci-dss-summary.md)
- [결제 모듈 v1 사후 분석](./payment-v1-postmortem.md)

### B. 용어 정의

| 용어 | 정의 |
|---|---|
| PG (Payment Gateway) | 결제 대행사. 토스페이먼츠, Stripe 등 |
| BIN | 카드 번호 앞 6-8자리. 카드사/국가 판별에 사용 |
| 멱등성 | 같은 요청을 여러 번 보내도 결과가 동일한 성질 |
| 3D Secure | 카드 본인 인증 추가 절차 (OTP, 앱 인증 등) |
| Webhook | 이벤트 발생 시 서버가 지정된 URL로 보내는 HTTP 요청 |
| Circuit Breaker | 외부 서비스 장애 시 요청을 차단하는 패턴 |

### C. 변경 이력

| 버전 | 날짜 | 변경 내용 | 작성자 |
|---|---|---|---|
| v2.1.0 | 2026-06-03 | 에러 처리 정책 상세화, API v2 엔드포인트 추가 | 이지수 |
| v2.0.0 | 2026-05-20 | 토스 이중화, 멱등성 처리 추가 | 이지수 |
| v1.8.0 | 2026-04-10 | 구독 갱신 유예 기간 설계 | 이지수 |
| v1.0.0 | 2026-01-15 | 최초 작성 | 이지수 |

---

[^1]: 토스페이먼츠 결제 성공률 데이터는 2026년 4월 기준 내부 데이터입니다.
[^2]: Stripe 수수료는 국제 카드의 경우 카드 발행 국가에 따라 달라질 수 있습니다.
