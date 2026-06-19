# 알림 서비스 v2 — 멀티채널 통합 설계

> **작성자:** 김도현 (Backend Engineer)  
> **상태:** 구현 진행 중  
> **목표 완료:** 2026-08-15

---

## 개요

사용자 경험의 핵심 중 하나인 **알림 시스템**을 이메일, 푸시, 인앱, Slack 등  
다중 채널로 통합 관리합니다. 현재는 각 서비스가 독립적으로 이메일을 발송하는  
파편화된 구조여서 알림 중복, 채널별 설정 불일치, 전달률 추적 불가 문제가 있습니다.

---

## 1. 현재 문제점

<!-- collab:anchor id="src-notification-issues" -->

### 1.1 파편화된 알림 구조

```
현재:
  Payment Service → SendGrid (결제 영수증)
  Auth Service    → SES (이메일 인증)
  Subscription    → SendGrid (갱신 알림)
  팀 초대         → 직접 nodemailer (SMTP)
  
문제:
  - 같은 사용자에게 1시간 내 4개 이메일 발송 가능
  - 채널별 언어(한/영) 불일치
  - 알림 설정을 서비스별로 따로 관리해야 함
  - 전달 실패 시 추적 불가
```

### 1.2 누락 기능

| 기능 | 현재 상태 | 우선순위 |
|---|---|---|
| 푸시 알림 (FCM/APNs) | 없음 | 🔴 High |
| Slack 연동 | 없음 | 🟠 Medium |
| 알림 설정 센터 | 없음 | 🔴 High |
| 전달률 트래킹 | 부분 (이메일만) | 🟠 Medium |
| 다국어 템플릿 | 없음 | 🟡 Low |
| 알림 이력 조회 | 없음 | 🟠 Medium |

---

## 2. 신규 아키텍처

<!-- collab:anchor id="src-notification-architecture" -->

### 2.1 시스템 구성

```
[이벤트 발행자]                    [알림 서비스]              [채널]
Payment Service ─────────────┐
Auth Service    ─────────────┤
Subscription    ─────────────┤→  ┌──────────────────────┐
Team Service    ─────────────┘   │  Notification Router  │───→ Email (SES)
                                  │  ┌─────────────────┐  │───→ Push (FCM/APNs)
                                  │  │ 사용자 설정 조회 │  │───→ Slack
                                  │  │ 채널 우선순위    │  │───→ InApp
                                  │  │ 중복 제거        │  │───→ SMS (2차)
                                  │  │ 빈도 제한        │  │
                                  │  └─────────────────┘  │
                                  │  Template Engine       │
                                  │  Delivery Tracker      │
                                  └──────────────────────┘
```

### 2.2 이벤트 스키마

```typescript
interface NotificationEvent<T = Record<string, unknown>> {
  id: string;                          // 이벤트 고유 ID (중복 방지)
  type: NotificationType;              // 알림 유형
  userId: string;                      // 수신자 사용자 ID
  priority: 'critical' | 'high' | 'normal' | 'low';
  data: T;                             // 템플릿 변수
  metadata: {
    sourceService: string;             // 발행 서비스
    correlationId: string;             // 원인 이벤트 ID
    deduplicationKey?: string;         // 중복 방지 키 (선택)
    scheduledAt?: Date;                // 예약 발송 시각
    expiresAt?: Date;                  // 이 시각 이후 발송 취소
  };
}

type NotificationType =
  // 결제
  | 'payment.completed'
  | 'payment.failed'
  | 'payment.refunded'
  | 'subscription.renewal_reminder'
  | 'subscription.renewal_failed'
  | 'subscription.cancelled'
  // 협업
  | 'team.invitation'
  | 'team.member_joined'
  | 'comment.mention'
  | 'task.assigned'
  | 'mission.deployed'
  // 보안
  | 'auth.new_device_login'
  | 'auth.password_changed'
  | 'auth.mfa_enabled'
  // 시스템
  | 'system.maintenance_scheduled'
  | 'system.service_restored';
```

---

## 3. 채널별 구현

<!-- collab:anchor id="src-channel-implementation" -->

### 3.1 이메일 (Amazon SES)

```typescript
interface EmailDelivery {
  to: string[];
  cc?: string[];
  from: string;
  replyTo?: string;
  subject: string;
  htmlBody: string;
  textBody: string;                  // 이메일 클라이언트 호환
  attachments?: EmailAttachment[];
  headers?: Record<string, string>; // List-Unsubscribe 등
}

class SesEmailProvider {
  private ses: SES;

  async send(delivery: EmailDelivery): Promise<{ messageId: string }> {
    const result = await this.ses.sendEmail({
      Source: delivery.from,
      Destination: {
        ToAddresses: delivery.to,
        CcAddresses: delivery.cc ?? [],
      },
      Message: {
        Subject: { Data: delivery.subject, Charset: 'UTF-8' },
        Body: {
          Html: { Data: delivery.htmlBody, Charset: 'UTF-8' },
          Text: { Data: delivery.textBody, Charset: 'UTF-8' },
        },
      },
      ReplyToAddresses: delivery.replyTo ? [delivery.replyTo] : [],
      ConfigurationSetName: 'pebble-notifications',  // SNS 이벤트 수신용
    }).promise();

    return { messageId: result.MessageId! };
  }
}
```

### 3.2 푸시 알림 (FCM + APNs)

```typescript
// Firebase Cloud Messaging
interface FcmPayload {
  token: string;           // 디바이스 토큰
  notification: {
    title: string;
    body: string;
    imageUrl?: string;
  };
  data?: Record<string, string>;   // 앱 내 라우팅 데이터
  android: {
    priority: 'HIGH' | 'NORMAL';
    ttl?: string;          // '300s' 형식
    channelId: string;     // 안드로이드 알림 채널
  };
  apns: {
    headers: {
      'apns-priority': '10' | '5';
      'apns-expiration': string;
    };
    payload: {
      aps: {
        alert: { title: string; body: string };
        badge?: number;
        sound?: string;
        'content-available'?: 1;
        'mutable-content'?: 1;
      };
    };
  };
}

class PushNotificationProvider {
  async sendToUser(userId: string, payload: PushPayload): Promise<DeliveryResult[]> {
    const tokens = await this.getActiveDeviceTokens(userId);

    const results = await Promise.allSettled(
      tokens.map(token => this.sendToDevice(token, payload))
    );

    // 만료된 토큰 정리
    const invalidTokens = results
      .filter((r, i) => r.status === 'rejected' && isInvalidTokenError(r.reason))
      .map((_, i) => tokens[i]);
    await this.removeInvalidTokens(invalidTokens);

    return results.map(r => ({
      status: r.status === 'fulfilled' ? 'delivered' : 'failed',
      error: r.status === 'rejected' ? r.reason.message : undefined,
    }));
  }
}
```

### 3.3 Slack 연동

```typescript
interface SlackDelivery {
  webhookUrl?: string;    // 팀 Slack 연동 URL
  channel?: string;       // 채널명 (#general)
  blocks: SlackBlock[];   // Block Kit
  text: string;           // 폴백 텍스트
}

// Block Kit 알림 예시 — 미션 배포 알림
const missionDeployedBlock = (mission: Mission): SlackBlock[] => [
  {
    type: 'header',
    text: { type: 'plain_text', text: '🚀 미션 배포 완료' },
  },
  {
    type: 'section',
    fields: [
      { type: 'mrkdwn', text: `*미션:*\n${mission.title}` },
      { type: 'mrkdwn', text: `*목표 수:*\n${mission.goals.length}개` },
      { type: 'mrkdwn', text: `*담당 에이전트:*\n${mission.agents.join(', ')}` },
      { type: 'mrkdwn', text: `*배포자:*\n${mission.deployedBy}` },
    ],
  },
  {
    type: 'actions',
    elements: [
      {
        type: 'button',
        text: { type: 'plain_text', text: '워크스페이스 열기' },
        url: `https://app.pebble.app/missions/${mission.id}`,
        style: 'primary',
      },
    ],
  },
];
```

---

## 4. 템플릿 엔진

<!-- collab:anchor id="src-template-engine" -->

### 4.1 템플릿 구조

```typescript
interface NotificationTemplate {
  id: string;                          // 'payment.completed'
  channels: ('email' | 'push' | 'slack' | 'inapp')[];
  locales: ('ko' | 'en')[];
  versions: {
    ko: {
      email?: EmailTemplate;
      push?: PushTemplate;
      slack?: SlackTemplate;
      inapp?: InAppTemplate;
    };
    en?: { /* ... */ };
  };
}

// 이메일 템플릿 (Handlebars)
const paymentCompletedEmailTemplate: EmailTemplate = {
  subject: '결제가 완료되었습니다 — {{planName}}',
  htmlBody: `
    <mjml>
      <mj-body>
        <mj-section>
          <mj-column>
            <mj-image src="{{logoUrl}}" width="120px" />
            <mj-text font-size="24px" font-weight="bold">
              결제가 완료되었습니다 ✅
            </mj-text>
            <mj-text>
              {{userName}}님, {{planName}} 플랜 결제가 성공적으로 완료되었습니다.
            </mj-text>
            <mj-table>
              <tr>
                <td>결제 금액</td>
                <td>{{amount | currency}}</td>
              </tr>
              <tr>
                <td>다음 갱신일</td>
                <td>{{nextBillingDate | date}}</td>
              </tr>
            </mj-table>
            <mj-button href="{{receiptUrl}}" background-color="#6366f1">
              영수증 보기
            </mj-button>
          </mj-column>
        </mj-section>
      </mj-body>
    </mjml>
  `,
  textBody: `
결제가 완료되었습니다

{{userName}}님, {{planName}} 플랜 결제가 완료되었습니다.

결제 금액: {{amount | currency}}
다음 갱신일: {{nextBillingDate | date}}

영수증: {{receiptUrl}}
  `,
};
```

---

## 5. 알림 설정 센터

<!-- collab:anchor id="src-notification-preferences" -->

### 5.1 사용자 설정 스키마

```typescript
interface NotificationPreferences {
  userId: string;
  channels: {
    email: {
      enabled: boolean;
      address: string;
      verifiedAt?: Date;
    };
    push: {
      enabled: boolean;
      devices: DeviceToken[];
    };
    slack: {
      enabled: boolean;
      webhookUrl?: string;
      channel?: string;
    };
    inapp: {
      enabled: boolean;
    };
  };
  // 유형별 채널 재정의
  typeOverrides: {
    [type in NotificationType]?: {
      enabled: boolean;
      channels?: ('email' | 'push' | 'slack' | 'inapp')[];
      // 예: 결제 알림은 이메일만, 멘션은 모든 채널
    };
  };
  quietHours?: {
    enabled: boolean;
    startTime: string;   // '22:00' (사용자 로컬 시각)
    endTime: string;     // '08:00'
    timezone: string;    // 'Asia/Seoul'
    // 조용한 시간에도 보내는 알림 유형
    criticalTypes: NotificationType[];
  };
}
```

### 5.2 전달 규칙 엔진

```typescript
class NotificationDeliveryEngine {
  async resolveChannels(
    event: NotificationEvent,
    preferences: NotificationPreferences,
  ): Promise<DeliveryPlan[]> {
    const plans: DeliveryPlan[] = [];

    // 1. 기본 채널 목록 결정
    const template = await this.getTemplate(event.type);
    let channels = template.channels;

    // 2. 사용자 설정 적용
    const typeOverride = preferences.typeOverrides[event.type];
    if (typeOverride) {
      if (!typeOverride.enabled) return [];
      if (typeOverride.channels) channels = typeOverride.channels;
    }

    // 3. 조용한 시간 체크
    if (preferences.quietHours?.enabled && event.priority !== 'critical') {
      const isQuiet = this.isInQuietHours(preferences.quietHours);
      if (isQuiet) {
        // 조용한 시간: InApp만 즉시, 나머지는 조용한 시간 해제 후 발송
        return [{ channel: 'inapp', immediate: true }];
      }
    }

    // 4. 채널별 가용성 확인 및 플랜 생성
    for (const channel of channels) {
      const channelPrefs = preferences.channels[channel];
      if (channelPrefs.enabled) {
        plans.push({ channel, immediate: true });
      }
    }

    return plans;
  }
}
```

---

## 6. 전달률 추적

<!-- collab:anchor id="src-delivery-tracking" -->

### 6.1 이메일 이벤트 추적 (SES + SNS)

```typescript
// Amazon SES → SNS → Lambda → 우리 시스템
interface SesDeliveryEvent {
  notificationType: 'Delivery' | 'Bounce' | 'Complaint' | 'Open' | 'Click';
  mail: {
    messageId: string;
    destination: string[];
    commonHeaders: { subject: string };
  };
  delivery?: { timestamp: string; recipients: string[] };
  bounce?: {
    bounceType: 'Permanent' | 'Transient';
    bouncedRecipients: Array<{ emailAddress: string; diagnosticCode: string }>;
  };
  complaint?: { complainedRecipients: Array<{ emailAddress: string }> };
}

// 바운스 처리
const handleEmailBounce = async (event: SesDeliveryEvent): Promise<void> => {
  if (event.bounce?.bounceType === 'Permanent') {
    // 영구 바운스: 이메일 발송 차단 목록에 추가
    for (const recipient of event.bounce.bouncedRecipients) {
      await suppressionList.add(recipient.emailAddress, 'PERMANENT_BOUNCE');
    }
  }
};
```

### 6.2 전달률 대시보드 지표

| 지표 | 목표 | 알림 조건 |
|---|---|---|
| 이메일 전달률 | ≥ 95% | < 90% 시 알림 |
| 이메일 바운스율 | < 2% | > 5% 시 SES 신뢰도 저하 |
| 푸시 전달률 | ≥ 90% | < 80% 시 알림 |
| 평균 발송 지연 | < 30초 | > 2분 시 알림 |
| 큐 적체 | < 1,000건 | > 5,000건 시 알림 |

---

## 7. 테스트 계획

<!-- collab:anchor id="src-notification-tests" -->

### 7.1 채널별 테스트

```typescript
describe('AlimtokNotificationService', () => {
  describe('이메일 전달', () => {
    it('결제 완료 이메일이 올바른 형식으로 발송된다', async () => {
      const event: NotificationEvent = {
        type: 'payment.completed',
        userId: testUser.id,
        priority: 'high',
        data: { amount: 29700, planName: 'Pro', receiptUrl: 'https://...' },
        metadata: { sourceService: 'payment-service', correlationId: 'pay_abc' },
      };

      await notificationService.send(event);

      const sentEmail = mockSes.getLastSentEmail();
      expect(sentEmail.to).toContain(testUser.email);
      expect(sentEmail.subject).toContain('결제가 완료되었습니다');
      expect(sentEmail.htmlBody).toContain('29,700원');
    });

    it('이메일 비활성화된 사용자에게는 발송하지 않는다', async () => {
      await setPreferences(testUser.id, { channels: { email: { enabled: false } } });
      await notificationService.send(paymentEvent);
      expect(mockSes.getSentEmails()).toHaveLength(0);
    });
  });

  describe('중복 방지', () => {
    it('동일 deduplicationKey 이벤트는 1회만 발송된다', async () => {
      const event = { ...paymentEvent, metadata: { deduplicationKey: 'pay_dup_test' } };

      await notificationService.send(event);
      await notificationService.send(event);  // 중복

      expect(mockSes.getSentEmails()).toHaveLength(1);
    });
  });

  describe('조용한 시간', () => {
    it('조용한 시간(22:00-08:00)에는 InApp만 즉시 발송된다', async () => {
      jest.setSystemTime(new Date('2026-06-03T23:00:00+09:00'));
      await setQuietHours(testUser.id, { start: '22:00', end: '08:00' });

      await notificationService.send(lowPriorityEvent);

      expect(mockPush.getSentNotifications()).toHaveLength(0);
      expect(mockInApp.getSentNotifications()).toHaveLength(1);
    });
  });
});
```

---

## 부록

### A. 외부 서비스 SLA 비교

| 서비스 | SLA | 전달 속도 | 비용 |
|---|---|---|---|
| Amazon SES | 99.9% | < 1초 | $0.10/1000통 |
| Firebase FCM | 99.95% | < 2초 | 무료 |
| APNs | 99.9% | < 2초 | Apple Developer ($99/년) |
| Slack API | 99.9% | < 1초 | 무료 (팀 플랜) |

### B. 환경 변수

```env
# Email
AWS_SES_REGION=ap-northeast-2
AWS_SES_CONFIGURATION_SET=pebble-notifications
NOTIFICATION_FROM_EMAIL=noreply@pebble.app

# Push
FCM_SERVER_KEY=...
APNS_KEY_ID=...
APNS_TEAM_ID=...
APNS_PRIVATE_KEY_PATH=/secrets/apns-key.p8

# Slack
SLACK_BOT_TOKEN=xoxb-...
```
