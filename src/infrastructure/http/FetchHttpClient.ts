
import {
  IHttpClient,
  HttpRequestOptions
} from '@core/contracts/IHttpClient';

import { ApiError } from '@core/errors/ApiError';

import {
  CORRELATION_HEADER,
  newCorrelationId,
  logTrace,
} from '@infrastructure/observability/correlation';

export class FetchHttpClient implements IHttpClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.endsWith('/')
      ? baseUrl.slice(0, -1)
      : baseUrl;
  }

  private buildUrl(
    path: string,
    params?: Record<string, string>
  ): string {
    const cleanPath = path.startsWith('/')
      ? path
      : `/${path}`;

    const url = new URL(`${this.baseUrl}${cleanPath}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (
          value !== undefined &&
          value !== null &&
          value !== ''
        ) {
          url.searchParams.append(key, value);
        }
      });
    }

    return url.toString();
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: HttpRequestOptions
  ): Promise<T> {
    const fullUrl = this.buildUrl(path, options?.params);

    // Identificador único para cada petición
    const correlationId = newCorrelationId();

    const headers = new Headers({
      'Content-Type': 'application/json',
      ...options?.headers,
    });

    headers.set(CORRELATION_HEADER, correlationId);

    const config: RequestInit = {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    };

    const startedAt = performance.now();
    const tracePath = new URL(fullUrl).pathname;

    let response: Response;

    try {
      response = await fetch(fullUrl, config);
    } catch {
      logTrace('http', {
        method,
        path: tracePath,
        status: 0,
        correlationId,
        durationMs: Math.round(performance.now() - startedAt),
      });

      throw new ApiError(
        'No se pudo conectar con el servidor. Revisa tu conexión.',
        0,
        'NetworkError',
        correlationId
      );
    }

    // Recuperar el identificador devuelto por el backend
    const responseCorrelationId =
      response.headers.get(CORRELATION_HEADER) ||
      correlationId;

    logTrace('http', {
      method,
      path: tracePath,
      status: response.status,
      correlationId: responseCorrelationId,
      durationMs: Math.round(performance.now() - startedAt),
    });

    if (!response.ok) {
      let errorMessage =
        `HTTP Error ${response.status}: ${response.statusText}`;

      let errorType = 'HttpError';

      try {
        const errorData = await response.json();

        if (
          typeof errorData.message === 'string' &&
          errorData.message.trim()
        ) {
          errorMessage = errorData.message;
        } else if (
          typeof errorData.error === 'string' &&
          errorData.error.trim()
        ) {
          errorMessage = errorData.error;
        } else if (
          errorData.error &&
          typeof errorData.error.message === 'string'
        ) {
          errorMessage = errorData.error.message;

          if (typeof errorData.error.type === 'string') {
            errorType = errorData.error.type;
          }
        }
      } catch {
        // La respuesta no contiene JSON
      }

      throw new ApiError(
        errorMessage,
        response.status,
        errorType,
        responseCorrelationId
      );
    }

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  }

  async get<T>(
    url: string,
    options?: HttpRequestOptions
  ): Promise<T> {
    return this.request<T>('GET', url, undefined, options);
  }

  async post<T>(
    url: string,
    body: unknown,
    options?: HttpRequestOptions
  ): Promise<T> {
    return this.request<T>('POST', url, body, options);
  }

  async put<T>(
    url: string,
    body: unknown,
    options?: HttpRequestOptions
  ): Promise<T> {
    return this.request<T>('PUT', url, body, options);
  }

  async patch<T>(
    url: string,
    body: unknown,
    options?: HttpRequestOptions
  ): Promise<T> {
    return this.request<T>('PATCH', url, body, options);
  }

  async delete<T>(
    url: string,
    options?: HttpRequestOptions
  ): Promise<T> {
    return this.request<T>('DELETE', url, undefined, options);
  }
}
