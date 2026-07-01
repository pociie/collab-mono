# Python Syntax Test

이 문서는 `docs/python_syntax_test.py` 파일의 목적과 실행 방법을 설명한다.

## 목적

`python_syntax_test.py`는 파이썬 기본 문법을 빠르게 확인하기 위한 독립 실행형 예제 파일이다. 외부 패키지나 테스트 프레임워크 없이 표준 라이브러리와 `assert`만 사용한다.

## 포함된 문법

- 클래스와 `@dataclass`
- 타입 힌트와 `from __future__ import annotations`
- 조건문과 예외 발생
- 리스트 컴프리헨션
- 딕셔너리, 튜플 반환, 언패킹
- `isinstance`를 활용한 타입 분기
- `try` / `except` / `finally`
- 클로저와 `nonlocal`
- 비동기 함수 선언
- `if __name__ == "__main__"` 실행 진입점

## 실행 방법

프로젝트 루트에서 다음 명령을 실행한다.

```bash
python3 docs/python_syntax_test.py
```

정상 실행되면 다음 메시지가 출력된다.

```text
Python syntax checks passed.
```

## 확장 방법

새 문법을 확인하려면 `run_syntax_checks()` 함수 안에 작은 예제와 `assert`를 추가한다. 실패 조건을 명확히 드러내기 위해 하나의 문법 요소마다 입력값과 기대값을 함께 두는 방식을 권장한다.
