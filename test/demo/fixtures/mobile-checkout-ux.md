# 모바일 체크아웃 UX 개편

> **작성자:** 최수연 (Product Design)  
> **상태:** 디자인 검토 중  
> **목표:** 모바일 결제 전환율 +15%p

---

## 1. 현황 분석

<!-- collab:anchor id="src-mobile-ux-analysis" -->

### 1.1 현재 모바일 결제 퍼널

```
결제 버튼 클릭 (100%)
    ↓ 이탈: 8%
결제 수단 선택 (92%)
    ↓ 이탈: 18%  ← 주요 이탈 지점
카드 정보 입력 (74%)
    ↓ 이탈: 23%  ← 주요 이탈 지점
결제 확인 (51%)
    ↓ 이탈: 6%
결제 완료 (45%)  ← 목표: 60%+
```

**이탈 원인 분석 (사용자 인터뷰 + FullStory 기록):**

| 단계 | 이탈 원인 | 빈도 |
|---|---|---|
| 카드 정보 입력 | 키패드가 화면을 가려 CTA 안 보임 | 41% |
| 카드 정보 입력 | 카드 번호 입력이 불편 (자동완성 없음) | 28% |
| 결제 수단 선택 | 원하는 결제 수단(토스페이 등)이 없음 | 19% |
| 결제 확인 | 총 금액이 기대와 달라 혼란 | 12% |

### 1.2 경쟁사 분석

| 서비스 | 주요 특징 | 학습 포인트 |
|---|---|---|
| **토스** | 바이오인증으로 1-tap 결제 | 인증 단계 간소화 |
| **카카오페이** | 카카오계정 자동 연동 | SSO 결제 편의성 |
| **애플페이** | Face ID/Touch ID, 단일 화면 | 플랫폼 네이티브 경험 |
| **네이버페이** | 포인트 통합 표시 | 혜택 가시화 |

---

## 2. 개편 방향

<!-- collab:anchor id="src-ux-redesign-direction" -->

### 2.1 핵심 원칙

1. **탭 수 최소화** — 결제 완료까지 최대 3탭
2. **자동완성 최대화** — 카드 정보 자동 인식 (카메라/저장)
3. **진행 상태 명확화** — 현재 단계와 남은 단계 항상 표시
4. **에러 즉시 인라인 처리** — 별도 에러 페이지 없음

### 2.2 신규 결제 플로우

```
[플로우 1] 저장 카드 결제 (최우선 UX)
  결제 버튼 → 저장 카드 목록 (슬라이드업) → 생체인증 → 완료
  탭 수: 3탭 (목표 달성)

[플로우 2] 신규 카드 등록
  결제 버튼 → 카드 스캔 OR 수동 입력 → 저장 여부 선택 → 결제 → 완료
  탭 수: 5탭

[플로우 3] 토스페이 / 카카오페이
  결제 버튼 → 간편결제 선택 → 앱 딥링크 → (앱에서 인증) → 결제 결과 복귀
  탭 수: 4탭
```

---

## 3. 화면별 상세 설계

<!-- collab:anchor id="src-screen-design" -->

### 3.1 결제 진입 바텀시트

```
┌─────────────────────────────────────────┐
│ ●●● (핸들)                              │
│                                          │
│  결제 정보                               │
│  ┌─────────────────────────────────┐    │
│  │ Pro 플랜 월간 구독              │    │
│  │ ₩29,700 / 월 (VAT 포함)        │    │
│  │ 다음 갱신일: 2026-07-03         │    │
│  └─────────────────────────────────┘    │
│                                          │
│  결제 수단                               │
│  ┌──────────────────────────────────┐   │
│  │ ★ 신한카드 ****1234             │   │
│  │   VISA | 주 결제 수단           │   │
│  └──────────────────────────────────┘   │
│                                          │
│  ┌─────┐  ┌─────┐  ┌──────────────┐   │
│  │카카오│  │토스 │  │+ 새 카드    │   │
│  │페이 │  │페이 │  │              │   │
│  └─────┘  └─────┘  └──────────────┘   │
│                                          │
│  [  ₩29,700 결제하기  ]                  │
│                                          │
│  ■ 결제 전 이용약관에 동의합니다         │
└─────────────────────────────────────────┘
```

### 3.2 생체인증 결제

```typescript
// 저장 카드 + 생체인증 흐름
interface BiometricPaymentFlow {
  // 1. 생체인증 가능 여부 확인
  checkBiometricAvailability(): Promise<{
    available: boolean;
    type: 'fingerprint' | 'face' | 'none';
    cardTokenAvailable: boolean;
  }>;

  // 2. 생체인증 실행
  authenticateWithBiometric(): Promise<{
    success: boolean;
    credential: string;  // 생체인증 크리덴셜
  }>;

  // 3. 결제 실행 (인증 결과와 함께)
  executePayment(params: {
    cardToken: string;
    biometricCredential: string;
    amount: number;
    orderId: string;
  }): Promise<PaymentResult>;
}
```

### 3.3 카드 스캔 기능

```typescript
// 카메라로 카드 번호 자동 인식
interface CardScanResult {
  cardNumber: string;       // '1234 5678 9012 3456'
  expiryDate?: string;     // 'MM/YY'
  cardHolder?: string;
  cardBrand?: 'VISA' | 'MASTERCARD' | 'AMEX';
  confidence: number;      // 0~1, 0.9 이상이면 자동 입력
}

// React Native Vision Camera + ML Kit
const CardScanner: React.FC<{ onScan: (result: CardScanResult) => void }> = ({ onScan }) => {
  const device = useCameraDevice('back');
  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    const result = scanCard(frame);
    if (result && result.confidence >= 0.85) {
      runOnJS(onScan)(result);
    }
  }, []);

  return (
    <Camera
      device={device!}
      isActive
      frameProcessor={frameProcessor}
      style={StyleSheet.absoluteFill}
    />
  );
};
```

---

## 4. 에러 UX 상세

<!-- collab:anchor id="src-error-ux-mobile" -->

### 4.1 인라인 에러 표시

```
카드 거절 에러 (현재 → 개선):

현재:
  [별도 에러 페이지]
  ❌ 결제에 실패했습니다.
  오류 코드: PAY_DECLINED
  [돌아가기]   ← 다시 처음부터 시작해야 함

개선:
  [결제 바텀시트 유지]
  ⚠️ 이 카드는 사용할 수 없습니다.
  카드사에 문의하거나 다른 카드를 선택해주세요.
  
  카드 선택 영역이 하이라이트 + 흔들림 애니메이션
  [다른 카드 선택]  [고객센터 문의]
```

### 4.2 네트워크 오류 처리

```typescript
// Optimistic UI + 오프라인 감지
const usePaymentOptimistic = () => {
  const [networkState, setNetworkState] = useState<'online' | 'offline' | 'slow'>('online');

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      if (!state.isConnected) {
        setNetworkState('offline');
      } else if (state.details?.isConnectionExpensive) {
        setNetworkState('slow');
      } else {
        setNetworkState('online');
      }
    });
    return unsubscribe;
  }, []);

  return { networkState };
};
```

---

## 5. 접근성

<!-- collab:anchor id="src-accessibility" -->

### 5.1 WCAG 2.1 AA 준수

```typescript
// 결제 버튼 접근성
<TouchableOpacity
  accessible={true}
  accessibilityRole="button"
  accessibilityLabel={`₩${amount.toLocaleString()} 결제하기, ${cardBrand} 카드 ${last4} 사용`}
  accessibilityHint="두 번 탭하면 결제가 진행됩니다"
  accessibilityState={{ disabled: isProcessing }}
>
  <Text>{isProcessing ? '처리 중...' : `₩${amount.toLocaleString()} 결제하기`}</Text>
</TouchableOpacity>

// 에러 메시지 스크린리더 안내
<View
  accessible
  accessibilityLiveRegion="assertive"  // 에러 즉시 읽힘
  accessibilityRole="alert"
>
  <Text>{errorMessage}</Text>
</View>
```

### 5.2 다이나믹 타입 지원

```typescript
const styles = StyleSheet.create({
  amount: {
    fontSize: 24,                           // 기본 크기
    // 다이나믹 타입: 최소 18, 최대 40
    minFontScale: 0.75,
    maxFontScale: 1.65,
    allowFontScaling: true,
  },
  cardNumber: {
    fontFamily: 'Courier',                  // 등폭 폰트로 카드 번호 정렬
    letterSpacing: 4,
  },
});
```

---

## 6. A/B 테스트 계획

<!-- collab:anchor id="src-ab-test" -->

### 6.1 테스트 설계

| 실험 | 대조군 | 실험군 | 지표 | 기간 |
|---|---|---|---|---|
| A | 기존 결제 화면 | 신규 바텀시트 UI | 결제 전환율 | 2주 |
| B | 카드 수동 입력 | 카드 스캔 자동 인식 | 입력 완료율 | 2주 |
| C | 텍스트 CTA | 금액 표시 CTA | 클릭률 | 1주 |

### 6.2 통계적 유의성 기준

```
최소 표본 크기 계산:
  - 기준 전환율: 45%
  - 최소 감지 효과: +5%p
  - 유의수준: α = 0.05 (5%)
  - 검정력: 1 - β = 0.80 (80%)
  
필요 표본: 각 그룹 1,200명 이상
예상 기간: 약 7일 (일일 신규 결제 사용자 약 350명 기준)
```

---

## 부록

### A. 디자인 토큰

```typescript
const PaymentTokens = {
  colors: {
    primary: '#6366f1',
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    cardBrand: {
      visa: '#1A1F71',
      mastercard: '#EB001B',
      amex: '#2E77BC',
    },
  },
  spacing: {
    cardPadding: 16,
    sectionGap: 24,
    buttonHeight: 56,        // 최소 터치 타겟 44pt 이상
  },
  animation: {
    shakeKeyframes: [
      { translateX: 0 }, { translateX: -10 },
      { translateX: 10 }, { translateX: -5 },
      { translateX: 5 }, { translateX: 0 },
    ],
    shakeDuration: 400,
    successScale: [1, 1.1, 1],
  },
} as const;
```
