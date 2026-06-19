# CLI Todo Manager

JSON 파일 기반의 할 일 관리 커맨드라인 소프트웨어입니다.

---

## 파일 구성

```
todo-app/
├── todo_manager.py   # 소프트웨어 본체
├── todos.json        # 실행 후 자동 생성되는 데이터 파일
└── README.md         # 이 문서
```

---

## 빠른 시작

```bash
cd docs/todo-app

# 항목 추가
python todo_manager.py add "보고서 초안 작성" -p high -d 2026-06-30

# 목록 조회
python todo_manager.py list

# 완료 처리 (ID=1)
python todo_manager.py done 1

# 삭제 (ID=2)
python todo_manager.py del 2
```

---

## 명령 레퍼런스

| 명령 | 형식 | 설명 |
|------|------|------|
| `add` | `add <제목> [-p 우선순위] [-d 마감일]` | 새 항목 추가 |
| `list` | `list [-s 상태] [-p 우선순위]` | 목록 조회 (필터 선택) |
| `done` | `done <ID>` | 완료 처리 |
| `del` | `del <ID>` | 항목 삭제 |
| `help` | `help` | 도움말 표시 |

### 옵션 값

| 옵션 | 허용 값 |
|------|---------|
| `-p` (우선순위) | `high` / `medium` (기본) / `low` |
| `-s` (상태 필터) | `pending` / `done` |
| `-d` (마감일) | `YYYY-MM-DD` 형식 |

---

## 사용 예시

```bash
# 우선순위·마감일 지정하여 추가
python todo_manager.py add "발표 자료 준비" -p high -d 2026-07-01

# 미완료 항목만 보기
python todo_manager.py list -s pending

# 높은 우선순위 항목만 보기
python todo_manager.py list -p high

# 상태·우선순위 동시 필터
python todo_manager.py list -s pending -p high
```

---

## 소프트웨어 구조 설명

### 1. 계층 분리

```
CLI 진입점 (main / _parse_flags)
        │
표시 계층 (print_list / print_help / _fmt_row)
        │
데이터 계층 (TodoStore)
        │
  todos.json (영속 저장소)
```

코드를 세 계층으로 나눠 각 역할을 명확히 분리했습니다. 표시 로직이 바뀌어도 저장 로직에 영향이 없고, 반대도 마찬가지입니다.

---

### 2. TodoStore 클래스

```python
class TodoStore:
    def __init__(self, path): ...  # 초기화 및 파일 로드
    def _load(self):         ...  # JSON → 메모리
    def _save(self):         ...  # 메모리 → JSON
    def add(self, ...):      ...  # 항목 생성
    def get(self, id):       ...  # 단일 조회
    def all(self):           ...  # 전체 조회
    def complete(self, id):  ...  # 완료 처리
    def delete(self, id):    ...  # 삭제
    def filter(self, ...):   ...  # 조건 필터
```

**핵심 설계 포인트:**

- `_load` / `_save`를 private 메서드로 분리해 외부에서 직접 파일 접근 불가
- `add()` 안에서 `datetime.strptime`으로 날짜 형식 검증 → 잘못된 날짜는 즉시 `ValueError`
- `get()`이 없는 ID를 받으면 `KeyError`를 발생시켜 호출부에서 처리

---

### 3. JSON 데이터 구조

```json
{
  "next_id": 4,
  "todos": [
    {
      "id": 1,
      "title": "보고서 초안 작성",
      "priority": "high",
      "status": "done",
      "due": "2026-06-30",
      "created_at": "2026-06-19T10:00:00",
      "done_at": "2026-06-19T11:30:00"
    },
    {
      "id": 2,
      "title": "회의 준비",
      "priority": "medium",
      "status": "pending",
      "due": null,
      "created_at": "2026-06-19T10:05:00"
    }
  ]
}
```

`next_id`를 별도 저장해 삭제 후에도 ID가 재사용되지 않도록 합니다.

---

### 4. 플래그 파싱 (`_parse_flags`)

```python
def _parse_flags(args):
    positional, flags = [], {}
    i = 0
    while i < len(args):
        if args[i].startswith("-") and i + 1 < len(args):
            flags[args[i][1:]] = args[i + 1]   # "-p" → flags["p"]
            i += 2
        else:
            positional.append(args[i])
            i += 1
    return positional, flags
```

외부 라이브러리(`argparse`) 없이 직접 구현한 간단한 파서입니다.  
`-p high` 같은 `키 값` 쌍을 딕셔너리로, 나머지는 위치 인수 리스트로 분리합니다.

---

### 5. 예외 처리 전략

```python
try:
    # 명령 실행
except (KeyError, ValueError) as exc:
    print(f"오류: {exc}")
    return 1
```

- `KeyError` → 존재하지 않는 ID 접근 시
- `ValueError` → 잘못된 우선순위 값 또는 날짜 형식 오류 시

오류 메시지를 사용자에게 출력하고 종료 코드 `1`을 반환합니다. 정상 종료는 `0`.

---

## 활용한 파이썬 개념 정리

| 개념 | 코드 위치 | 설명 |
|------|-----------|------|
| 클래스 / 캡슐화 | `TodoStore` | private 메서드(`_load`, `_save`)로 내부 상태 보호 |
| 타입 힌트 | 함수 시그니처 | `str \| None`, `list[dict]` 등 Python 3.10+ 유니온 표기 |
| 파일 I/O | `_load`, `_save` | `open()` + `json.load/dump` |
| 예외 처리 | `main()` | `try/except (KeyError, ValueError)` |
| 리스트 컴프리헨션 | `filter()` | 조건 기반 목록 필터링 |
| f-string | `_fmt_row()` | 가독성 높은 문자열 포맷팅 |
| 기본 인수 / 키워드 전용 인수 | `filter()` | `*` 뒤 키워드 인수로 순서 실수 방지 |
| `datetime` | `add()`, `complete()` | 날짜 검증 및 타임스탬프 저장 |
| 종료 코드 | `sys.exit(main())` | 셸 스크립트 연동을 위한 관례 |

---

## 확장 아이디어

- **카테고리/태그 기능**: `add()` 에 `tags` 필드 추가
- **대화형 TUI**: `curses` 또는 `rich` 라이브러리 활용
- **정렬 옵션**: 마감일·우선순위 기준 정렬
- **통계 명령**: 완료율, 기간별 통계 출력
- **원격 저장**: JSON 대신 SQLite(`sqlite3`) 또는 REST API 연동
