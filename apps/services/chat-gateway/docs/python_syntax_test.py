"""Python syntax smoke test examples.

Run:
    python docs/python_syntax_test.py
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class User:
    name: str
    age: int
    active: bool = True

    @property
    def label(self) -> str:
        return f"{self.name} ({self.age})"


def classify_age(age: int) -> str:
    if age < 0:
        raise ValueError("age must be zero or greater")
    if age < 13:
        return "child"
    if age < 20:
        return "teen"
    return "adult"


def collect_active_names(users: Iterable[User]) -> list[str]:
    return [user.name.upper() for user in users if user.active]


def summarize_scores(scores: dict[str, int]) -> tuple[int, float]:
    total = sum(scores.values())
    average = total / len(scores) if scores else 0.0
    return total, average


def describe_value(value: object) -> str:
    if value is None:
        return "none"
    if isinstance(value, bool):
        return f"bool:{value}"
    if isinstance(value, (int, float)):
        return f"number:{value}"
    if isinstance(value, str) and value:
        return f"text:{value}"
    if isinstance(value, list):
        return f"list:{len(value)}"
    return "unknown"


def safe_divide(left: float, right: float) -> float | None:
    try:
        return left / right
    except ZeroDivisionError:
        return None
    finally:
        _ = "finally block executed"


def build_counter(start: int = 0):
    current = start

    def next_value() -> int:
        nonlocal current
        current += 1
        return current

    return next_value


async def async_identity(value: str) -> str:
    return value


def run_syntax_checks() -> None:
    users = [
        User(name="Ada", age=36),
        User(name="Grace", age=85, active=False),
        User(name="Linus", age=55),
    ]

    assert users[0].label == "Ada (36)"
    assert classify_age(7) == "child"
    assert classify_age(16) == "teen"
    assert classify_age(36) == "adult"
    assert collect_active_names(users) == ["ADA", "LINUS"]

    total, average = summarize_scores({"math": 90, "english": 80})
    assert total == 170
    assert average == 85.0

    assert describe_value(None) == "none"
    assert describe_value(True) == "bool:True"
    assert describe_value(3.14) == "number:3.14"
    assert describe_value("hello") == "text:hello"
    assert describe_value([1, 2, 3]) == "list:3"
    assert describe_value({"key": "value"}) == "unknown"

    assert safe_divide(10, 2) == 5
    assert safe_divide(10, 0) is None

    counter = build_counter(10)
    assert counter() == 11
    assert counter() == 12

    try:
        classify_age(-1)
    except ValueError as error:
        assert str(error) == "age must be zero or greater"
    else:
        raise AssertionError("negative age must raise ValueError")


if __name__ == "__main__":
    run_syntax_checks()
    print("Python syntax checks passed.")
