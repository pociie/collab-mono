# =============================================================
# 파이썬 기초 문법 학습 파일
# =============================================================


# ─────────────────────────────────────────
# 1. 변수와 자료형
# ─────────────────────────────────────────

integer_val = 42
float_val = 3.14
string_val = "Hello, Python!"
bool_val = True
none_val = None

print("=== 1. 변수와 자료형 ===")
print(type(integer_val), integer_val)
print(type(float_val), float_val)
print(type(string_val), string_val)
print(type(bool_val), bool_val)
print(type(none_val), none_val)


# ─────────────────────────────────────────
# 2. 문자열 조작
# ─────────────────────────────────────────

print("\n=== 2. 문자열 조작 ===")
name = "python"
print(name.upper())           # 대문자: PYTHON
print(name.capitalize())      # 첫 글자 대문자: Python
print(name[0:3])              # 슬라이싱: pyt
print(f"언어: {name!r}")       # f-string
print("Hello" + " " + "World")  # 연결
print("ha" * 3)               # 반복: hahaha
print(len(name))              # 길이: 6


# ─────────────────────────────────────────
# 3. 컨테이너 자료형
# ─────────────────────────────────────────

print("\n=== 3. 컨테이너 자료형 ===")

# 리스트 (변경 가능)
fruits = ["apple", "banana", "cherry"]
fruits.append("date")
fruits.remove("banana")
print("list:", fruits)

# 튜플 (변경 불가)
point = (10, 20)
x, y = point         # 언패킹
print("tuple:", x, y)

# 딕셔너리
person = {"name": "Alice", "age": 30}
person["job"] = "developer"
print("dict:", person)
print("keys:", list(person.keys()))

# 집합
nums = {1, 2, 3, 3, 2}
print("set:", nums)           # 중복 제거 → {1, 2, 3}


# ─────────────────────────────────────────
# 4. 조건문
# ─────────────────────────────────────────

print("\n=== 4. 조건문 ===")

score = 85
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
elif score >= 70:
    grade = "C"
else:
    grade = "F"
print(f"점수 {score} → 학점 {grade}")

# 삼항 표현식
status = "합격" if score >= 60 else "불합격"
print(status)


# ─────────────────────────────────────────
# 5. 반복문
# ─────────────────────────────────────────

print("\n=== 5. 반복문 ===")

# for + range
for i in range(1, 6):
    print(i, end=" ")
print()

# for + enumerate
colors = ["red", "green", "blue"]
for idx, color in enumerate(colors, start=1):
    print(f"{idx}. {color}")

# while
count = 0
while count < 3:
    print(f"while 반복 {count}")
    count += 1

# break / continue
for n in range(10):
    if n == 3:
        continue    # 3은 건너뜀
    if n == 6:
        break       # 6에서 종료
    print(n, end=" ")
print()


# ─────────────────────────────────────────
# 6. 함수
# ─────────────────────────────────────────

print("\n=== 6. 함수 ===")

def greet(name, greeting="안녕하세요"):
    """기본값 매개변수를 사용하는 함수."""
    return f"{greeting}, {name}!"

print(greet("Bob"))
print(greet("Carol", "반갑습니다"))

# *args / **kwargs
def summarize(*args, **kwargs):
    print(f"위치 인수: {args}")
    print(f"키워드 인수: {kwargs}")

summarize(1, 2, 3, lang="Python", version=3)

# 람다
square = lambda x: x ** 2
print("3의 제곱:", square(3))

# 클로저
def make_multiplier(factor):
    def multiply(n):
        return n * factor
    return multiply

double = make_multiplier(2)
print("double(5):", double(5))


# ─────────────────────────────────────────
# 7. 컴프리헨션
# ─────────────────────────────────────────

print("\n=== 7. 컴프리헨션 ===")

squares = [x ** 2 for x in range(1, 6)]
print("list comp:", squares)

evens = [x for x in range(10) if x % 2 == 0]
print("짝수 필터:", evens)

square_map = {x: x ** 2 for x in range(1, 5)}
print("dict comp:", square_map)

unique = {c for c in "abracadabra"}
print("set comp:", unique)

gen = (x ** 2 for x in range(5))   # 제너레이터 표현식 (지연 평가)
print("generator:", list(gen))


# ─────────────────────────────────────────
# 8. 클래스와 객체지향
# ─────────────────────────────────────────

print("\n=== 8. 클래스와 객체지향 ===")

class Animal:
    species = "동물"              # 클래스 변수

    def __init__(self, name, sound):
        self.name = name          # 인스턴스 변수
        self.sound = sound

    def speak(self):
        return f"{self.name}: {self.sound}"

    def __repr__(self):
        return f"Animal(name={self.name!r})"


class Dog(Animal):               # 상속
    def __init__(self, name):
        super().__init__(name, "멍멍")

    def fetch(self, item):
        return f"{self.name}이(가) {item}을(를) 가져왔습니다!"


dog = Dog("바둑이")
print(dog.speak())
print(dog.fetch("공"))
print(repr(dog))
print(isinstance(dog, Animal))   # True


# ─────────────────────────────────────────
# 9. 예외 처리
# ─────────────────────────────────────────

print("\n=== 9. 예외 처리 ===")

def safe_divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("오류: 0으로 나눌 수 없습니다.")
        return None
    except TypeError as e:
        print(f"타입 오류: {e}")
        return None
    else:
        print(f"{a} / {b} = {result}")
        return result
    finally:
        print("나눗셈 시도 완료")

safe_divide(10, 2)
safe_divide(10, 0)


# ─────────────────────────────────────────
# 10. 이터레이터와 제너레이터
# ─────────────────────────────────────────

print("\n=== 10. 이터레이터와 제너레이터 ===")

def fibonacci(limit):
    """피보나치 수열 제너레이터."""
    a, b = 0, 1
    while a < limit:
        yield a
        a, b = b, a + b

print("피보나치:", list(fibonacci(50)))

# 커스텀 이터레이터
class CountUp:
    def __init__(self, stop):
        self.stop = stop
        self.current = 0

    def __iter__(self):
        return self

    def __next__(self):
        if self.current >= self.stop:
            raise StopIteration
        val = self.current
        self.current += 1
        return val

print("CountUp:", list(CountUp(5)))


# ─────────────────────────────────────────
# 11. 유용한 내장 함수
# ─────────────────────────────────────────

print("\n=== 11. 유용한 내장 함수 ===")

nums = [3, 1, 4, 1, 5, 9, 2, 6]
print("sorted:", sorted(nums))
print("reversed:", list(reversed(nums)))
print("min/max:", min(nums), max(nums))
print("sum:", sum(nums))
print("zip:", list(zip([1, 2, 3], ["a", "b", "c"])))
print("map:", list(map(lambda x: x * 2, [1, 2, 3])))
print("filter:", list(filter(lambda x: x > 3, nums)))
print("any/all:", any(x > 8 for x in nums), all(x > 0 for x in nums))


# ─────────────────────────────────────────
# 12. 컨텍스트 매니저 (with 문)
# ─────────────────────────────────────────

print("\n=== 12. 컨텍스트 매니저 ===")

import tempfile, os

with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as f:
    f.write("파이썬 파일 쓰기 테스트\n")
    tmp_path = f.name

with open(tmp_path, "r") as f:
    content = f.read()
    print("파일 내용:", content.strip())

os.unlink(tmp_path)
print("임시 파일 삭제 완료")
