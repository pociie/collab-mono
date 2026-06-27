import { AppError } from '@/application/errors/app-error.js';

interface HttpJsonOptions extends RequestInit {
  errorMessage?: string;
}

async function readErrorBody(response: Response): Promise<string | undefined> {
  const text = await response.text().catch(() => '');
  if (!text) return undefined;
  try {
    const parsed = JSON.parse(text) as { message?: string; error?: string };
    return parsed.message ?? parsed.error ?? text;
  } catch {
    return text;
  }
}

export async function httpJson<T>(input: RequestInfo | URL, options: HttpJsonOptions = {}): Promise<T> {
  const { errorMessage, ...init } = options;
  let response: Response;

  try {
    response = await fetch(input, init);
  } catch (cause) {
    throw new AppError({
      kind: 'network',
      message: errorMessage ?? '네트워크 요청을 시작하지 못했습니다.',
      retryable: true,
      cause,
    });
  }

  if (!response.ok) {
    const bodyMessage = await readErrorBody(response);
    throw new AppError({
      kind: response.status === 401 || response.status === 403 ? 'auth' : 'http',
      message: bodyMessage ?? errorMessage ?? `요청이 실패했습니다. (${response.status})`,
      status: response.status,
      retryable: response.status >= 500 || response.status === 408 || response.status === 429,
    });
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function httpVoid(input: RequestInfo | URL, options: HttpJsonOptions = {}): Promise<void> {
  await httpJson<void>(input, options);
}
