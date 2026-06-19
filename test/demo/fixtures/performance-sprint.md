# Q2 성능 개선 스프린트

> **작성자:** 박성호 (Tech Lead)  
> **기간:** 2026-06-16 ~ 2026-07-11 (4주)  
> **상태:** 계획 확정

---

## 배경 및 목표

### 현재 성능 지표 (2026-06-01 기준)

| 지표 | 현재 | 목표 | 중요도 |
|---|---|---|---|
| API 평균 응답시간 | 340ms | ≤ 150ms | 🔴 Critical |
| DB 쿼리 평균 시간 | 120ms | ≤ 50ms | 🔴 Critical |
| 페이지 초기 로드 (LCP) | 4.2초 | ≤ 2.5초 | 🟠 High |
| 메모리 사용량 (평균) | 1.8GB | ≤ 1.2GB | 🟡 Medium |
| DB Connection Pool 사용률 | 78% | ≤ 60% | 🟠 High |

---

## 1. 데이터베이스 최적화

<!-- collab:anchor id="src-db-optimization" -->

### 1.1 슬로우 쿼리 분석

```sql
-- 상위 10개 슬로우 쿼리 (pg_stat_statements)
SELECT
  query,
  calls,
  round(total_exec_time::numeric, 2) AS total_ms,
  round(mean_exec_time::numeric, 2)  AS avg_ms,
  round(stddev_exec_time::numeric, 2) AS stddev_ms,
  rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

**주요 슬로우 쿼리:**

```sql
-- 1. 미션 목록 쿼리 (평균 450ms) — N+1 문제
-- Before
SELECT * FROM missions WHERE team_id = $1;
-- 각 mission에 대해 추가 쿼리
SELECT * FROM goals WHERE mission_id = $1;  -- N번 실행

-- After (JOIN으로 해결)
SELECT
  m.*,
  json_agg(g.*) AS goals
FROM missions m
LEFT JOIN goals g ON g.mission_id = m.id
WHERE m.team_id = $1
GROUP BY m.id;
```

```sql
-- 2. 사용자 활동 집계 쿼리 (평균 800ms) — 인덱스 누락
-- Before: Sequential Scan
SELECT user_id, COUNT(*) AS action_count
FROM audit_logs
WHERE created_at >= NOW() - INTERVAL '30 days'
  AND team_id = $1
GROUP BY user_id;

-- 인덱스 추가
CREATE INDEX CONCURRENTLY idx_audit_logs_team_created
  ON audit_logs(team_id, created_at DESC)
  WHERE created_at >= NOW() - INTERVAL '90 days';
```

### 1.2 인덱스 전략

```sql
-- 추가 예정 인덱스 목록

-- missions: 팀별 상태 필터링
CREATE INDEX CONCURRENTLY idx_missions_team_status
  ON missions(team_id, status, created_at DESC);

-- goals: 미션별 순서 정렬
CREATE INDEX CONCURRENTLY idx_goals_mission_order
  ON goals(mission_id, "order");

-- sessions: 만료 세션 정리 (배치용)
CREATE INDEX CONCURRENTLY idx_sessions_expires_revoked
  ON sessions(expires_at)
  WHERE NOT revoked;

-- payments: 사용자별 결제 이력 조회
CREATE INDEX CONCURRENTLY idx_payments_user_created
  ON payments(user_id, created_at DESC)
  WHERE status = 'COMPLETED';
```

### 1.3 쿼리 결과 캐싱

```typescript
class CachedMissionRepository {
  private cache: Redis;
  private readonly MISSION_TTL = 300;   // 5분

  async findByTeam(teamId: string, filters: MissionFilters): Promise<Mission[]> {
    const cacheKey = `missions:team:${teamId}:${this.hashFilters(filters)}`;

    const cached = await this.cache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const missions = await this.db.query(/* ... */);

    await this.cache.setex(cacheKey, this.MISSION_TTL, JSON.stringify(missions));

    return missions;
  }

  async invalidateTeamCache(teamId: string): Promise<void> {
    const keys = await this.cache.keys(`missions:team:${teamId}:*`);
    if (keys.length > 0) {
      await this.cache.del(...keys);
    }
  }
}
```

---

## 2. API 응답시간 개선

<!-- collab:anchor id="src-api-optimization" -->

### 2.1 응답 직렬화 최적화

```typescript
// Before: 전체 객체 반환
router.get('/missions', async (req, res) => {
  const missions = await missionRepo.findByTeam(req.user.teamId);
  res.json(missions);  // 큰 객체 전체 직렬화
});

// After: 필드 선택 + 페이지네이션
router.get('/missions', async (req, res) => {
  const { fields, cursor, limit = 20 } = req.query;

  const missions = await missionRepo.findByTeam(req.user.teamId, {
    fields: fields?.split(',') ?? DEFAULT_FIELDS,
    cursor,
    limit: Math.min(Number(limit), 100),
  });

  res.json({
    data: missions.items,
    meta: {
      nextCursor: missions.nextCursor,
      hasMore: missions.hasMore,
      total: missions.total,
    },
  });
});
```

### 2.2 HTTP 캐싱 헤더

```typescript
// 정적 리소스: 장기 캐싱
app.use('/assets', express.static('public', {
  maxAge: '1y',
  immutable: true,
}));

// API 응답: 조건부 캐싱
const setCacheHeaders = (res: Response, options: CacheOptions): void => {
  if (options.public) {
    res.set('Cache-Control', `public, max-age=${options.maxAge}, stale-while-revalidate=60`);
    res.set('Vary', 'Accept-Encoding');
  } else {
    res.set('Cache-Control', 'private, no-cache');
    res.set('ETag', options.etag);
  }
};
```

---

## 3. 프론트엔드 성능

<!-- collab:anchor id="src-frontend-performance" -->

### 3.1 번들 크기 분석

```bash
# 현재 번들 크기
$ npx bundlemon

Bundle: main.js       850KB  (gzip: 220KB)  ← 목표: 200KB gzip
Bundle: vendors.js   1.2MB   (gzip: 380KB)  ← 목표: 300KB gzip

주요 원인:
  - moment.js: 67KB (date-fns로 교체, 필요 함수만 import)
  - lodash: 72KB (lodash-es + tree shaking)
  - @fullcalendar: 145KB (사용 안 하는 플러그인 포함)
  - react-pdf: 120KB (lazy loading 필요)
```

### 3.2 코드 스플리팅 전략

```typescript
// 라우트별 lazy loading
const MissionWorkspace = React.lazy(
  () => import(/* webpackChunkName: "mission-workspace" */ './pages/MissionWorkspace')
);

const HistoryPage = React.lazy(
  () => import(/* webpackChunkName: "history" */ './pages/HistoryPage')
);

const AdminPage = React.lazy(
  () => import(/* webpackChunkName: "admin" */ './pages/AdminPage')
);

// 컴포넌트 레벨 lazy loading
const PdfViewer = React.lazy(
  () => import(/* webpackChunkName: "pdf-viewer" */ './components/PdfViewer')
);
```

### 3.3 이미지 최적화

```typescript
// Next.js Image 컴포넌트 활용
import Image from 'next/image';

// Before
<img src={avatarUrl} width={40} height={40} />

// After
<Image
  src={avatarUrl}
  width={40}
  height={40}
  alt={userName}
  loading="lazy"
  placeholder="blur"
  blurDataURL={tinyBase64Avatar}
/>

// WebP 자동 변환 설정 (next.config.js)
module.exports = {
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 3600,
  },
};
```

---

## 4. 데이터베이스 Connection Pool 최적화

<!-- collab:anchor id="src-connection-pool" -->

### 4.1 PgBouncer 설정

```ini
; pgbouncer.ini
[databases]
pebble_prod = host=db.internal port=5432 dbname=pebble_prod

[pgbouncer]
listen_port = 6432
listen_addr = *
auth_type = md5
auth_file = /etc/pgbouncer/userlist.txt

; 연결 풀 모드: transaction (권장)
; session: 연결 유지 (성능 낮음)
; statement: 단일 쿼리만 지원
pool_mode = transaction

; 최대 클라이언트 연결 수
max_client_conn = 1000

; DB 서버당 최대 연결 수 (PostgreSQL max_connections의 80%)
default_pool_size = 40

; 연결 대기 최대 시간
query_wait_timeout = 120

; 연결 수명 관리
server_lifetime = 3600
server_idle_timeout = 600
```

### 4.2 연결 사용 모니터링

```sql
-- 연결 풀 현황 모니터링
SELECT
  database,
  user,
  state,
  COUNT(*) AS connections,
  MAX(EXTRACT(EPOCH FROM (NOW() - state_change))) AS max_idle_seconds
FROM pg_stat_activity
WHERE pid <> pg_backend_pid()
GROUP BY database, user, state
ORDER BY connections DESC;

-- 슬로우 쿼리 실시간 모니터링
SELECT
  pid,
  now() - pg_stat_activity.query_start AS duration,
  query,
  state
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > INTERVAL '1 second'
  AND state != 'idle'
ORDER BY duration DESC;
```

---

## 5. 성능 테스트 및 검증

<!-- collab:anchor id="src-perf-validation" -->

### 5.1 벤치마크 기준

```typescript
// vitest 성능 벤치마크
import { bench, describe } from 'vitest';

describe('Mission Repository 성능', () => {
  bench('findByTeam (캐시 없음)', async () => {
    await missionRepo.findByTeam('team_test', {});
  }, { warmupIterations: 5, iterations: 100 });

  bench('findByTeam (캐시 있음)', async () => {
    await cachedMissionRepo.findByTeam('team_test', {});
  }, { warmupIterations: 5, iterations: 1000 });
});
```

### 5.2 성능 회귀 감지

```yaml
# GitHub Actions — 성능 회귀 체크
name: Performance Check

on: [pull_request]

jobs:
  perf-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run API benchmarks
        run: npm run bench:api

      - name: Compare with baseline
        uses: benchmark-action/github-action-benchmark@v1
        with:
          tool: 'customSmallerIsBetter'
          output-file-path: bench-results.json
          fail-on-alert: true
          alert-threshold: '130%'  # 기준 대비 30% 이상 느려지면 실패
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

---

## 6. 구현 일정

<!-- collab:anchor id="src-perf-schedule" -->

### 주차별 계획

```
Week 1 (6/16-6/20): 데이터베이스 최적화
  ✅ 슬로우 쿼리 분석 완료
  □ 상위 5개 쿼리 최적화
  □ 인덱스 추가 (CONCURRENTLY)
  □ 쿼리 캐싱 레이어 구현

Week 2 (6/23-6/27): API 응답시간 개선
  □ 응답 직렬화 최적화
  □ 페이지네이션 표준화
  □ HTTP 캐싱 헤더 적용

Week 3 (6/30-7/4): 프론트엔드 최적화
  □ 번들 분석 + 불필요 의존성 제거
  □ 라우트 기반 코드 스플리팅
  □ 이미지 최적화 적용

Week 4 (7/7-7/11): 부하 테스트 + 안정화
  □ k6 부하 테스트 수행
  □ 병목 지점 추가 최적화
  □ 성능 대시보드 구성
  □ 최종 지표 확인 및 회고
```

---

## 부록

### A. 성능 측정 도구

| 도구 | 용도 |
|---|---|
| `pg_stat_statements` | DB 슬로우 쿼리 분석 |
| Datadog APM | API 응답시간 추적 |
| Lighthouse CI | 프론트엔드 Core Web Vitals |
| k6 | API 부하 테스트 |
| `EXPLAIN ANALYZE` | 개별 쿼리 실행 계획 분석 |

### B. 롤백 기준

성능 개선 배포 후 다음 지표 관찰:
- 에러율 > 1% 상승 시 즉시 롤백
- p99 응답시간 > 기존 대비 20% 악화 시 검토
- DB CPU > 80% 지속 시 인덱스 재검토
