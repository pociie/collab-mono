"""
CLI Todo Manager
JSON 파일 기반의 할 일 관리 소프트웨어
"""

import json
import os
import sys
from datetime import datetime


DATA_FILE = os.path.join(os.path.dirname(__file__), "todos.json")

PRIORITIES = {"high": "🔴", "medium": "🟡", "low": "🟢"}
STATUSES   = {"pending": "⬜", "done": "✅"}


# ──────────────────────────────────────────
#  데이터 계층
# ──────────────────────────────────────────

class TodoStore:
    """JSON 파일에서 할 일 목록을 읽고 씁니다."""

    def __init__(self, path: str = DATA_FILE):
        self.path = path
        self._todos: list[dict] = []
        self._next_id: int = 1
        self._load()

    # ── 영속성 ──

    def _load(self) -> None:
        if not os.path.exists(self.path):
            return
        with open(self.path, encoding="utf-8") as f:
            data = json.load(f)
        self._todos   = data.get("todos", [])
        self._next_id = data.get("next_id", self._calc_next_id())

    def _save(self) -> None:
        with open(self.path, "w", encoding="utf-8") as f:
            json.dump({"todos": self._todos, "next_id": self._next_id},
                      f, ensure_ascii=False, indent=2)

    def _calc_next_id(self) -> int:
        return max((t["id"] for t in self._todos), default=0) + 1

    # ── CRUD ──

    def add(self, title: str, priority: str = "medium", due: str | None = None) -> dict:
        if priority not in PRIORITIES:
            raise ValueError(f"우선순위는 {list(PRIORITIES)}  중 하나여야 합니다.")
        if due:
            datetime.strptime(due, "%Y-%m-%d")  # 형식 검증

        todo = {
            "id":         self._next_id,
            "title":      title.strip(),
            "priority":   priority,
            "status":     "pending",
            "due":        due,
            "created_at": datetime.now().isoformat(timespec="seconds"),
        }
        self._todos.append(todo)
        self._next_id += 1
        self._save()
        return todo

    def get(self, todo_id: int) -> dict:
        for t in self._todos:
            if t["id"] == todo_id:
                return t
        raise KeyError(f"ID {todo_id} 항목을 찾을 수 없습니다.")

    def all(self) -> list[dict]:
        return list(self._todos)

    def complete(self, todo_id: int) -> dict:
        todo = self.get(todo_id)
        todo["status"] = "done"
        todo["done_at"] = datetime.now().isoformat(timespec="seconds")
        self._save()
        return todo

    def delete(self, todo_id: int) -> dict:
        todo = self.get(todo_id)
        self._todos.remove(todo)
        self._save()
        return todo

    def filter(self, *, status: str | None = None,
               priority: str | None = None) -> list[dict]:
        result = self._todos
        if status:
            result = [t for t in result if t["status"] == status]
        if priority:
            result = [t for t in result if t["priority"] == priority]
        return result


# ──────────────────────────────────────────
#  표시 계층
# ──────────────────────────────────────────

def _fmt_row(todo: dict) -> str:
    status_icon   = STATUSES.get(todo["status"], "?")
    priority_icon = PRIORITIES.get(todo["priority"], "?")
    due           = f" [마감: {todo['due']}]" if todo.get("due") else ""
    return (
        f"  [{todo['id']:>3}] {status_icon} {priority_icon}  "
        f"{todo['title']}{due}"
    )


def print_list(todos: list[dict]) -> None:
    if not todos:
        print("  (항목 없음)")
        return
    for t in todos:
        print(_fmt_row(t))


def print_help() -> None:
    print("""
사용법:
  python todo_manager.py <명령> [인수]

명령:
  add   <제목> [-p high|medium|low] [-d YYYY-MM-DD]   항목 추가
  list  [-s pending|done] [-p high|medium|low]         목록 조회
  done  <ID>                                           완료 처리
  del   <ID>                                           항목 삭제
  help                                                 도움말 표시

예시:
  python todo_manager.py add "보고서 작성" -p high -d 2026-06-30
  python todo_manager.py list -s pending
  python todo_manager.py done 1
  python todo_manager.py del 3
""")


# ──────────────────────────────────────────
#  CLI 진입점
# ──────────────────────────────────────────

def _parse_flags(args: list[str]) -> tuple[list[str], dict[str, str]]:
    """위치 인수와 -x value 형식 플래그를 분리합니다."""
    positional, flags = [], {}
    i = 0
    while i < len(args):
        if args[i].startswith("-") and i + 1 < len(args):
            flags[args[i][1:]] = args[i + 1]
            i += 2
        else:
            positional.append(args[i])
            i += 1
    return positional, flags


def main(argv: list[str] | None = None) -> int:
    argv = argv if argv is not None else sys.argv[1:]

    if not argv or argv[0] == "help":
        print_help()
        return 0

    store   = TodoStore()
    command = argv[0].lower()
    rest    = argv[1:]

    try:
        if command == "add":
            positional, flags = _parse_flags(rest)
            if not positional:
                print("오류: 할 일 제목을 입력하세요.")
                return 1
            title    = " ".join(positional)
            priority = flags.get("p", "medium")
            due      = flags.get("d")
            todo     = store.add(title, priority, due)
            print(f"추가됨 → {_fmt_row(todo)}")

        elif command == "list":
            _, flags = _parse_flags(rest)
            todos = store.filter(
                status=flags.get("s"),
                priority=flags.get("p"),
            )
            header_parts = []
            if flags.get("s"):
                header_parts.append(flags["s"])
            if flags.get("p"):
                header_parts.append(flags["p"])
            header = f"[{', '.join(header_parts)}] " if header_parts else ""
            print(f"\n── 할 일 목록 {header}({'총 ' + str(len(todos)) + '건'}) ──")
            print_list(todos)
            print()

        elif command == "done":
            if not rest:
                print("오류: ID를 입력하세요.")
                return 1
            todo = store.complete(int(rest[0]))
            print(f"완료 처리됨 → {_fmt_row(todo)}")

        elif command == "del":
            if not rest:
                print("오류: ID를 입력하세요.")
                return 1
            todo = store.delete(int(rest[0]))
            print(f"삭제됨 → [{todo['id']}] {todo['title']}")

        else:
            print(f"알 수 없는 명령: {command!r}  (help 명령으로 도움말 확인)")
            return 1

    except (KeyError, ValueError) as exc:
        print(f"오류: {exc}")
        return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
