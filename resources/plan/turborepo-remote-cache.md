# Turborepo Remote Cache 운영 메모

## 현재 문제

`make up-local`은 `config/build/scripts/dev-setup.sh`에서 초기 빌드를 수행한다.

```bash
npx turbo run build --filter=!@collab/app-web --concurrency=8
```

로컬 디스크 여유가 거의 없으면 Turborepo가 캐시 로그를 재생하거나 새 로그를 쓰는 단계에서 실패한다.

대표 오류:

```txt
Failed to replay logs: Cannot write logs: No space left on device
```

이는 빌드 코드 오류가 아니라 로컬 캐시/로그를 기록할 공간이 부족한 문제다.

## 기본 대응

디스크 상태 확인:

```bash
make disk
```

현재 Git 루트의 객체/garbage 상태만 확인:

```bash
make git-garbage
```

재생성 가능한 로컬 캐시 정리:

```bash
make clean-turbo
make clean-git-garbage
make clean-cache
```

`clean-turbo`는 `.turbo/cache`만 정리하고 `.turbo/config.json` 원격 캐시 연결 설정은 보존한다.

`clean-git-garbage`는 현재 Git 루트의 `.git/objects` 아래에서 Git이 garbage로 보고하는 임시 pack/object 파일(`tmp_pack_*`, `tmp_obj_*`)만 정리한다.

`clean-cache`는 로컬 Turbo 캐시 엔트리, Git 임시 garbage, npm 캐시, uv 캐시를 정리한다. `.ollama` 모델 저장소는 삭제하지 않는다.

### 이번 디스크 부족의 실제 원인

이번 `No space left on device`는 Remote Cache 자체보다 로컬 Git 저장소의 임시 객체 garbage가 원인이었다.

```txt
size-garbage: 262.40 GiB
```

Turborepo Remote Cache가 활성화되어 있어도 Turbo는 로컬에 task 로그와 일부 cache metadata를 써야 한다. 따라서 로컬 여유 공간이 수십 MB 수준이면 remote cache hit/miss와 무관하게 실패할 수 있다.

`make up`은 빌드 전에 최소 여유 공간을 확인한다.

- `COLLAB_MIN_FREE_MB` 기본값: `1024`
- `COLLAB_WARN_FREE_MB` 기본값: `2048`

## Vercel Remote Cache 연결

Vercel Remote Cache는 Vercel 배포 없이 Turborepo 원격 캐시로 사용할 수 있다.

로컬 최초 설정:

```bash
make turbo-cache
```

내부적으로 다음 명령을 실행한다.

```bash
npx turbo login
npx turbo link
```

로그인/링크가 끝나면 `.turbo/config.json`에 로컬 연결 설정이 생긴다. `.turbo/`는 `.gitignore`에 포함되어 있으므로 개인 인증 설정을 커밋하지 않는다.

상태 확인:

```bash
make turbo-cache-status
```

`make turbo-cache-status`에서 `.turbo/config.json`이 없다고 나오면 로컬 연결 설정이 없는 상태다. 이 경우 다시 `make turbo-cache`를 실행한다.

## 빌드 사용

연결 후 기존 명령을 그대로 사용한다.

```bash
make build
make up
npx turbo run build
```

Remote Cache가 연결되면 Turbo 로그에 remote cache hit/miss 정보가 표시된다.

예상 로그:

```txt
• Remote caching enabled
...
Cached: 3 cached, 3 total
```

`make up`도 초기 단계에서 `npx turbo run build --concurrency=8`을 실행하므로 동일하게 Remote Cache를 사용한다.

## CI 적용 방향

GitHub Actions에서 Vercel Remote Cache를 사용하려면 repository secrets에 다음 값을 추가한다.

- `TURBO_TOKEN`
- `TURBO_TEAM`

현재 CI는 `.turbo` 디렉터리를 GitHub Actions cache로 복원한다. Remote Cache를 안정적으로 쓰게 되면 local `.turbo` actions cache는 줄이거나 제거할 수 있다.
