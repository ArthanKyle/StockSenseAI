import { z } from 'zod';

const API_BASE_URL = process.env.INVENTORY_API_URL || 'http://localhost:3001';

interface LogData {
  [key: string]: unknown;
}

const logger = {
  info: (data: LogData, message: string) => {
    console.log(JSON.stringify({ ...data, message, level: 'info' }));
  },
  warn: (data: LogData, message: string) => {
    console.log(JSON.stringify({ ...data, message, level: 'warn' }));
  },
};

interface ApiClientOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, string | number>;
  body?: unknown;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class RetryError extends Error {
  constructor(message: string, public readonly retries: number) {
    super(message);
    this.name = 'RetryError';
  }
}

/**
 * Exponential backoff retry implementation
 */
const fetchWithRetry = async <T>(
  url: string,
  options: RequestInit,
  {
    maxRetries = 3,
    retryDelay = 1000,
    timeout = 10000,
  }: { maxRetries?: number; retryDelay?: number; timeout?: number }
): Promise<T> => {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      return (await response.json()) as T;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Unknown error');

      if (attempt < maxRetries) {
        const delay = retryDelay * Math.pow(2, attempt);
        logger.warn(
          { attempt, maxRetries, delay, url },
          `API request failed, retrying in ${delay}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw new RetryError(
    `Failed after ${maxRetries} retries: ${lastError?.message}`,
    maxRetries
  );
};

/**
 * Generic API client for Mastra tools
 */
export const apiClient = {
  async get<T>(path: string, query?: Record<string, string | number>) {
    const url = new URL(path, API_BASE_URL);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        url.searchParams.append(key, String(value));
      });
    }

    logger.info({ url: url.toString() }, 'API GET request');

    const result = await fetchWithRetry<T>(url.toString(), { method: 'GET' }, {
      maxRetries: 3,
      retryDelay: 1000,
      timeout: 10000,
    });

    return result;
  },

  async post<T>(path: string, body: unknown) {
    const url = new URL(path, API_BASE_URL);

    logger.info({ url: url.toString() }, 'API POST request');

    const result = await fetchWithRetry<T>(url.toString(), {
      method: 'POST',
      body: JSON.stringify(body),
    }, {
      maxRetries: 3,
      retryDelay: 1000,
      timeout: 10000,
    });

    return result;
  },
};
