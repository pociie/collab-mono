# 검색 관련도 개선 v2 — Elasticsearch 기반 리랭킹

> **작성자:** 이도현 (Data Engineer)  
> **상태:** 설계 완료, 구현 시작  
> **목표:** 검색 클릭률 +30%, 검색 후 작업 성공률 +20%

---

## 1. 현재 검색 시스템 문제

<!-- collab:anchor id="src-search-issues" -->

### 1.1 현재 구현

```
현재:
  단순 LIKE 쿼리 + PostgreSQL Full-Text Search
  가중치: 없음 (단순 키워드 매칭)
  형태소 분석: 없음 (한국어 지원 미흡)
  개인화: 없음

문제:
  - 한국어 형태소 미분리 (동사 활용형 미매칭)
  - 오타 허용 없음
  - 검색 결과 순서가 임의적
  - "결제"로 검색해도 "결제 모듈 PRD"가 상위 노출 안 됨
```

### 1.2 현황 지표

| 지표 | 현재 | 목표 |
|---|---|---|
| 검색 클릭률 (CTR) | 31% | ≥ 60% |
| Zero Result 비율 | 18% | ≤ 5% |
| 검색 후 작업 성공률 | 45% | ≥ 65% |
| 평균 검색 응답시간 | 580ms | ≤ 200ms |

---

## 2. Elasticsearch 기반 아키텍처

<!-- collab:anchor id="src-elasticsearch-architecture" -->

### 2.1 인덱스 설계

```json
{
  "index_patterns": ["pebble-documents-*"],
  "settings": {
    "analysis": {
      "analyzer": {
        "korean_standard": {
          "type": "custom",
          "tokenizer": "nori_tokenizer",
          "filter": [
            "nori_part_of_speech",
            "lowercase",
            "stop_ko",
            "synonym_ko"
          ]
        },
        "english_standard": {
          "type": "custom",
          "tokenizer": "standard",
          "filter": ["lowercase", "stop", "porter_stem"]
        }
      },
      "tokenizer": {
        "nori_tokenizer": {
          "type": "nori_tokenizer",
          "decompound_mode": "mixed",
          "discard_punctuation": true
        }
      },
      "filter": {
        "synonym_ko": {
          "type": "synonym",
          "synonyms_path": "analysis/synonyms_ko.txt"
        },
        "stop_ko": {
          "type": "stop",
          "stopwords_path": "analysis/stopwords_ko.txt"
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "title": {
        "type": "text",
        "analyzer": "korean_standard",
        "fields": {
          "keyword": { "type": "keyword" },
          "english": { "type": "text", "analyzer": "english_standard" }
        }
      },
      "body": {
        "type": "text",
        "analyzer": "korean_standard",
        "term_vector": "with_positions_offsets"
      },
      "tags": { "type": "keyword" },
      "author": { "type": "keyword" },
      "teamId": { "type": "keyword" },
      "createdAt": { "type": "date" },
      "updatedAt": { "type": "date" },
      "viewCount": { "type": "integer" },
      "clickCount": { "type": "integer" },
      "kind": {
        "type": "keyword"
      }
    }
  }
}
```

### 2.2 검색 쿼리 설계

```typescript
// 다중 필드 + 가중치 + 오타 허용
const buildSearchQuery = (
  term: string,
  filters: SearchFilters,
  userId: string,
): ElasticsearchQuery => ({
  query: {
    function_score: {
      query: {
        bool: {
          must: [
            {
              multi_match: {
                query: term,
                fields: [
                  'title^4',          // 제목 가중치 4배
                  'title.english^3',
                  'tags^3',           // 태그 가중치 3배
                  'body^1',
                ],
                type: 'best_fields',
                tie_breaker: 0.3,
                fuzziness: 'AUTO',    // 오타 허용
                minimum_should_match: '75%',
              },
            },
          ],
          filter: [
            { term: { teamId: filters.teamId } },
            ...(filters.kinds ? [{ terms: { kind: filters.kinds } }] : []),
            ...(filters.dateRange ? [{
              range: {
                updatedAt: {
                  gte: filters.dateRange.from,
                  lte: filters.dateRange.to,
                },
              },
            }] : []),
          ],
        },
      },
      functions: [
        // 최신 문서 가중치
        {
          gauss: {
            updatedAt: {
              origin: 'now',
              scale: '30d',
              decay: 0.5,
            },
          },
          weight: 1.5,
        },
        // 조회수 기반 인기도
        {
          field_value_factor: {
            field: 'viewCount',
            factor: 0.3,
            modifier: 'log1p',
            missing: 1,
          },
        },
      ],
      score_mode: 'sum',
      boost_mode: 'multiply',
    },
  },
  highlight: {
    fields: {
      title: { number_of_fragments: 0 },
      body: {
        number_of_fragments: 2,
        fragment_size: 150,
        pre_tags: ['<mark>'],
        post_tags: ['</mark>'],
      },
    },
  },
  from: filters.offset,
  size: filters.limit,
});
```

---

## 3. 한국어 형태소 분석

<!-- collab:anchor id="src-korean-nlp" -->

### 3.1 Nori 분석기 테스트

```bash
# 형태소 분석 테스트
POST /_analyze
{
  "analyzer": "korean_standard",
  "text": "결제 모듈 에러 처리 정책을 수립했습니다"
}

# 결과
{
  "tokens": [
    { "token": "결제", "type": "NNG" },  // 일반명사
    { "token": "모듈", "type": "NNG" },
    { "token": "에러", "type": "NNB" },  // 의존명사
    { "token": "처리", "type": "NNG" },
    { "token": "정책", "type": "NNG" },
    { "token": "수립", "type": "NNG" }
    // "을", "했습니다" 제거됨 (stopword + 어미)
  ]
}
```

### 3.2 동의어 사전

```
# analysis/synonyms_ko.txt
# 도메인 특화 동의어

결제,payment,페이먼트
프론트엔드,frontend,fe,클라이언트
백엔드,backend,be,서버
버그,bug,오류,에러,오작동
미션,mission,태스크,작업
목표,goal,달성
리뷰,review,검토,코드리뷰
배포,deploy,릴리스,출시
```

---

## 4. 리랭킹 모델

<!-- collab:anchor id="src-reranking-model" -->

### 4.1 Learning to Rank (LTR)

```python
# 학습 데이터 수집 (클릭 로그 기반)
# Position-Weighted CTR: 상위 노출일수록 클릭 가중치 낮춤

def compute_relevance_label(
    query: str,
    doc_id: str,
    clicks: list[dict],
    impressions: list[dict],
) -> float:
    """
    Discounted Cumulative Gain 방식 관련도 레이블 계산
    클릭한 문서: 높은 점수, 클릭 안 한 문서: 낮은 점수
    Position bias 보정 포함
    """
    click_count = sum(1 for c in clicks if c['docId'] == doc_id)
    impression_positions = [i['position'] for i in impressions if i['docId'] == doc_id]
    
    if not impression_positions:
        return 0.0
    
    # 포지션 바이어스 보정 (상위 노출일수록 기대 클릭률 높음)
    avg_position = sum(impression_positions) / len(impression_positions)
    position_discount = 1 / math.log2(avg_position + 2)
    
    raw_ctr = click_count / len(impression_positions)
    adjusted_relevance = raw_ctr / position_discount
    
    # 0-3 점수로 정규화
    return min(3.0, adjusted_relevance * 10)
```

### 4.2 피처 엔지니어링

```typescript
interface RankingFeatures {
  // 텍스트 관련성
  bm25Score: number;           // Elasticsearch BM25 점수
  titleMatchScore: number;     // 제목 매칭 점수
  tagMatchCount: number;       // 태그 매칭 수

  // 문서 품질
  documentAge: number;         // 업데이트 후 경과일 (log scale)
  contentLength: number;       // 본문 길이 (log scale)
  hasAttachments: boolean;     // 첨부파일 여부
  editCount: number;           // 편집 횟수

  // 인기도
  viewCount7d: number;         // 최근 7일 조회수
  clickCount30d: number;       // 최근 30일 클릭수

  // 개인화
  userInteractionScore: number; // 사용자와의 상호작용 이력
  teamRelevanceScore: number;   // 팀 내 문서 관련도
  authorAffinityScore: number;  // 작성자 친밀도
}
```

---

## 5. 검색 결과 UI

<!-- collab:anchor id="src-search-ui" -->

### 5.1 검색 결과 컴포넌트

```typescript
interface SearchResult {
  id: string;
  kind: 'document' | 'mission' | 'goal' | 'comment';
  title: string;
  titleHighlight?: string;   // <mark>키워드</mark> 포함
  bodyPreview: string;
  bodyHighlight?: string;
  author: { id: string; name: string; avatar?: string };
  team: { id: string; name: string };
  updatedAt: Date;
  score: number;
  breadcrumbs: string[];     // ['Sprint Notes', 'M-1042', '목표 1']
}

// 검색 결과 표시 우선순위
// 1. 제목 완전 일치
// 2. 태그 일치
// 3. 본문 일치 (BM25)
// 4. 관련 미션/목표
```

### 5.2 검색 자동완성

```typescript
// Elasticsearch prefix 쿼리 기반 자동완성
const getAutocomplete = async (prefix: string, teamId: string) => {
  const result = await es.search({
    index: 'pebble-autocomplete',
    body: {
      suggest: {
        title_suggest: {
          prefix,
          completion: {
            field: 'title_suggest',
            size: 8,
            contexts: {
              team: [teamId],    // 팀 컨텍스트 필터
            },
            fuzzy: {
              fuzziness: 1,
              min_length: 3,
            },
          },
        },
      },
    },
  });
  return result.suggest.title_suggest[0].options;
};
```

---

## 6. 검색 품질 평가

<!-- collab:anchor id="src-search-evaluation" -->

### 6.1 오프라인 평가

```python
# NDCG@10 계산
def ndcg_at_k(relevances: list[float], k: int = 10) -> float:
    """
    Normalized Discounted Cumulative Gain
    이상적인 순위 대비 실제 순위의 품질 측정
    """
    dcg = sum(
        (2 ** rel - 1) / math.log2(rank + 2)
        for rank, rel in enumerate(relevances[:k])
    )
    ideal = sorted(relevances, reverse=True)[:k]
    idcg = sum(
        (2 ** rel - 1) / math.log2(rank + 2)
        for rank, rel in enumerate(ideal)
    )
    return dcg / idcg if idcg > 0 else 0.0

# 평가 데이터셋 (사람이 레이블링한 쿼리-문서 쌍)
# 쿼리: 50개, 문서: 각 20개, 관련도: 0-3 점
target_ndcg = 0.75  # 목표 NDCG@10
```

### 6.2 온라인 평가 (A/B 테스트)

```
실험 A: 현재 Full-Text Search
실험 B: Elasticsearch + Nori
실험 C: ES + Nori + LTR 리랭킹

측정 지표:
  - 검색 CTR (1위 클릭률)
  - 검색 후 작업 완료율
  - 검색 포기율 (검색창 닫기)
  - Zero Result Rate
  
기간: 4주 (통계적 유의성 확보)
```

---

## 부록

### A. 기술 스택

```
Elasticsearch: 8.13
  플러그인: analysis-nori (한국어 형태소)
  
Python: 3.12
  학습: LightGBM (LTR)
  데이터 처리: Pandas, NumPy
  
Node.js: 22
  ES 클라이언트: @elastic/elasticsearch
```

### B. 동의어/불용어 사전 관리

| 관리 항목 | 주기 | 담당 |
|---|---|---|
| 동의어 사전 업데이트 | 월 1회 | 데이터팀 |
| 불용어 사전 검토 | 분기 1회 | 데이터팀 |
| LTR 모델 재학습 | 주 1회 (자동) | ML 파이프라인 |
| A/B 테스트 결과 분석 | 월 1회 | 제품팀 |
