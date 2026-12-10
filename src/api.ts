import { API_KEY, API_CONFIG } from './config.js';
import { log } from './utils.js';
import { clientChannelHeaders } from './client-channel.js';
import {
  INSUFFICIENT_CREDITS_HINT,
  isInsufficientCredits,
  noteInsufficientCredits,
} from './topup.js';

/**
 * A non-2xx answer from the API. `status` and `body` let a caller tell, for
 * example, a failed deepcrawl task (a task payload sent with HTTP 500) from
 * an outage.
 */
export class ApiResponseError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: any
  ) {
    super(message);
    this.name = 'ApiResponseError';
  }
}

/**
 * Unified API request function
 * @param endpoint API endpoint
 * @param data Request data
 * @param apiKey Optional request credential (falls back to global API_KEY)
 * @returns API response
 */
export async function makeRequest<T>(endpoint: string, data: any, apiKey?: string): Promise<T> {
  return request<T>('POST', endpoint, data, apiKey);
}

/**
 * GET an API endpoint, such as a task status, with the same credential and
 * error handling as makeRequest.
 */
export async function makeGetRequest<T>(endpoint: string, apiKey?: string): Promise<T> {
  return request<T>('GET', endpoint, undefined, apiKey);
}

/** Image bytes from an endpoint that answers with a file, such as /screenshot. */
export interface BinaryResponse {
  bytes: Uint8Array;
  contentType: string;
  requestId?: string;
}

/**
 * POST to an endpoint that answers with a file instead of JSON, with the same
 * credential and error handling as makeRequest.
 */
export async function makeBinaryRequest(
  endpoint: string,
  data: any,
  apiKey?: string
): Promise<BinaryResponse> {
  const response = await send('POST', endpoint, data, apiKey);
  const bytes = new Uint8Array(await response.arrayBuffer());
  return {
    bytes,
    contentType: response.headers.get('content-type')?.split(';')[0] ?? 'application/octet-stream',
    requestId: response.headers.get('x-request-id') ?? undefined,
  };
}

/**
 * The readable part of an error body. Most endpoints answer
 * `{ message }`; /social and /ecommerce answer
 * `{ success: false, error: { type, message } }`.
 */
function errorMessage(body: any): string | undefined {
  if (typeof body?.message === 'string' && body.message) {
    return body.message;
  }
  const error = body?.error;
  if (error && typeof error === 'object' && typeof error.message === 'string' && error.message) {
    return typeof error.type === 'string' && error.type
      ? `${error.type}: ${error.message}`
      : error.message;
  }
  return undefined;
}

async function request<T>(
  method: 'GET' | 'POST',
  endpoint: string,
  data: any,
  apiKey?: string
): Promise<T> {
  const response = await send(method, endpoint, data, apiKey);
  return (await response.json()) as T;
}

/** Sends a request and returns the response once it is known to be 2xx. */
async function send(
  method: 'GET' | 'POST',
  endpoint: string,
  data: any,
  apiKey?: string
): Promise<Response> {
  const key = apiKey || API_KEY;
  if (!key) {
    throw new Error("API key is required. Provide SEARCH1API_KEY or pass apiKey explicitly.");
  }

  const startTime = Date.now();
  const baseUrl = API_CONFIG.BASE_URL.replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${path}`;

  // Debug log for request details (excluding sensitive info)
  log(`Making ${method} request to: ${url}`);
  if (method === 'POST') {
    log(`Request data: ${JSON.stringify(data, null, 2)}`);
  }

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${key}`,
        ...clientChannelHeaders(),
        ...(method === 'POST' && { 'Content-Type': 'application/json' }),
      },
      ...(method === 'POST' && { body: JSON.stringify(data) }),
    });

    // Log response status only
    log(`Response status: ${response.status}`);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      log(`Error response: ${JSON.stringify(errorData, null, 2)}`);
      const shortfall = response.status === 402 && isInsufficientCredits(errorData);
      if (shortfall) {
        noteInsufficientCredits(errorData);
      }
      const detail = errorMessage(errorData) || response.statusText;
      throw new ApiResponseError(
        `API error: ${response.status} ${detail}${shortfall ? ` ${INSUFFICIENT_CREDITS_HINT}` : ''}`,
        response.status,
        errorData
      );
    }

    const duration = Date.now() - startTime;
    log(`API request to ${endpoint} completed in ${duration}ms`);

    return response;
  } catch (error) {
    const duration = Date.now() - startTime;
    log(`API request to ${endpoint} failed after ${duration}ms:`, error);
    throw error;
  }
}
