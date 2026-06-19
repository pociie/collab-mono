# Payment Release Runbook

이 문서는 **결제 오류 정책** 릴리스를 추적합니다. 담당자는 `spec-agent`이며
[운영 가이드](https://example.com/payment-runbook)를 함께 확인합니다.

## Release Scope

<!-- collab:anchor id="src-payment-release" -->
- 결제 실패 유형별 사용자 안내 정책을 확정한다.
- 회귀 테스트와 배포 증적을 남긴다.

1. timeout 오류는 재시도를 안내한다.
2. declined 오류는 결제 수단 변경을 안내한다.
3. 반복 실패는 고객센터 문의를 안내한다.

> 정책 변경은 PR 검토와 QA 승인을 모두 통과한 뒤 배포한다.

---

## Implementation Note

```ts
export const nextAction = (code: string) =>
  code === 'timeout' ? 'retry' : 'change_payment_method';
```

### QA Checklist

- [x] timeout 재시도 안내
- [x] declined 결제 수단 변경 안내
- [ ] 운영 대시보드 링크 확인

| Error code | User action |
| --- | --- |
| timeout | retry |
| declined | change payment method |

## Previous Discovery

<!-- collab:anchor id="src-payment-discovery" -->
- PG 오류 코드와 기존 안내 문구를 목록화한다.
