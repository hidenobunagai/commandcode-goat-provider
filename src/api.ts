import { createHash, randomUUID } from "node:crypto";
import { BASE_RETRY_DELAY_MS, BASE_URL, MAX_RETRY_DELAY_MS, REQUEST_TIMEOUT_MS } from "./constants";
import { debugLog } from "./output-channel";
import { readSseLines } from "./streaming/sse";
import {
  CommandCodeApiModel,
  OcGoChatCompletionResponse,
  OcGoChatRequest,
  OcGoStreamResponse,
} from "./types";

/**
 * Determine whether an HTTP status code is safe to retry.
 * Retries on 429 (rate limit), 502, 503, 504 (server errors).
 * Never retries on 400, 401, 403, 404, 422 (client errors).
 */
function isRetryableHttpError(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

/**
 * Read Retry-After header value in milliseconds.
 * Supports both delay-seconds and HTTP-date formats (RFC 9110 §10.2.3).
 *
 * The delay-seconds form is accepted only when the whole value is digits:
 * the previous `parseInt` parsing silently accepted garbage such as
 * "300abc" as 300 seconds (which then exceeded the max delay and aborted
 * the retry altogether) and would have read a digit-leading date as a
 * handful of seconds.  A value of "0" is a real instruction to retry
 * immediately, not an absence of guidance, and an HTTP-date in the past
 * likewise means the wait is already over (0 ms) rather than "fall back
 * to exponential backoff" — `Date.parse` even accepts bare numbers such
 * as "0" as calendar years, so the seconds form must be claimed first.
 */
function getRetryAfterMs(response: Response): number | undefined {
  const raw = response.headers.get("retry-after")?.trim();
  if (!raw) return undefined;

  if (/^\d+$/.test(raw)) {
    return Number.parseInt(raw, 10) * 1000;
  }

  const httpDate = Date.parse(raw);
  if (Number.isFinite(httpDate)) {
    return Math.max(httpDate - Date.now(), 0);
  }

  return undefined;
}

/**
 * Calculate delay with exponential backoff and full jitter.
 * This prevents thundering herd when multiple clients retry simultaneously.
 */
function calculateRetryDelay(attempt: number, retryAfter?: number): number {
  if (retryAfter !== undefined) {
    // Add jitter to server-provided retry-after (±25%)
    // When exceeding MAX_RETRY_DELAY_MS, caller fails immediately instead of retrying
    const jitter = retryAfter * 0.25 * (Math.random() * 2 - 1);
    return Math.max(Math.round(retryAfter + jitter), 0);
  }

  const exponentialDelay = BASE_RETRY_DELAY_MS * Math.pow(2, attempt);
  const cappedDelay = Math.min(exponentialDelay, MAX_RETRY_DELAY_MS);
  // Full jitter: random delay between 0 and cappedDelay
  return Math.round(Math.random() * cappedDelay);
}

/**
 * Abortable sleep that resolves after ms or rejects immediately if signal is aborted.
 */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    };

    const timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener("abort", onAbort);
      }
      resolve();
    }, ms);

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  retries = 3,
): Promise<Response> {
  let lastError: Error | undefined;
  let lastResponse: Response | undefined;
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, init);
      if (response.ok || !isRetryableHttpError(response.status)) {
        return response;
      }
      const retryAfter = getRetryAfterMs(response);
      if (retryAfter !== undefined && retryAfter > MAX_RETRY_DELAY_MS) {
        debugLog(
          "fetchWithRetry",
          `Retry-After ${retryAfter}ms exceeds max delay ${MAX_RETRY_DELAY_MS}ms, returning response without retry`,
        );
        return response;
      }
      // Remember the response instead of synthesising a bare `HTTP <status>`
      // error: when the retries run out, the caller must receive this
      // response so it can read the error body and surface the normalised,
      // status-specific guidance from throwApiError (rate-limit, ZDR and
      // authentication guidance, plus the server's own detail). Throwing a
      // generic error here discarded all of that, and was inconsistent
      // with the non-retryable and Retry-After-too-long paths above, which
      // both return the response.
      lastResponse = response;
      if (i < retries - 1) {
        // Discard the intermediate body before the next attempt so the
        // underlying connection can be reused instead of being held open
        // by an unread error body. The final attempt's body is left intact
        // for the caller to read.
        try {
          await response.body?.cancel();
        } catch {
          // Best effort only: a body that cannot be cancelled must not
          // mask the retry itself.
        }
        const delay = calculateRetryDelay(i, retryAfter);
        debugLog(
          "fetchWithRetry",
          `Attempt ${i + 1} failed with ${response.status}, retrying after ${delay}ms`,
        );
        await sleep(delay, (init.signal as AbortSignal | undefined) ?? undefined);
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (lastError.name === "AbortError") {
        throw lastError;
      }
      if (i < retries - 1) {
        const delay = calculateRetryDelay(i);
        debugLog(
          "fetchWithRetry",
          `Attempt ${i + 1} failed with network error, retrying after ${delay}ms`,
        );
        await sleep(delay, (init.signal as AbortSignal | undefined) ?? undefined);
      }
    }
  }
  if (lastResponse) {
    return lastResponse;
  }
  throw lastError ?? new Error("Network request failed after retries");
}

export async function fetchModels(userAgent?: string): Promise<CommandCodeApiModel[]> {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 10000);

  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(userAgent ? { "User-Agent": userAgent } : {}),
    };

    const response = await fetch(`${BASE_URL}/models`, {
      method: "GET",
      headers,
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch models: HTTP ${response.status} ${response.statusText}`);
    }

    const body = (await response.json()) as any;

    if (
      !body ||
      typeof body !== "object" ||
      body.object !== "list" ||
      !Array.isArray(body.data) ||
      body.data.length === 0
    ) {
      throw new Error(
        "Invalid model catalog response: expected object='list' with non-empty data array",
      );
    }

    const validatedModels: CommandCodeApiModel[] = [];
    for (const item of body.data) {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.id !== "string" ||
        item.id.trim() === "" ||
        typeof item.name !== "string" ||
        item.name.trim() === "" ||
        typeof item.context_length !== "number" ||
        !Number.isFinite(item.context_length) ||
        item.context_length <= 0
      ) {
        throw new Error(`Invalid model catalog entry: ${JSON.stringify(item)}`);
      }
      validatedModels.push({
        id: item.id,
        name: item.name,
        context_length: item.context_length,
      });
    }

    return validatedModels;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Session IDs for the Provider API. From 2026-12-23 00:00 UTC, Command Code
 * rejects every Provider API chat request that lacks a
 * `CommandCode-Session-Id` header (400 `session_id_required`), so each
 * conversation must send one stable ID: minted when the conversation starts
 * and reused on every later request of that conversation. The ID also groups
 * the conversation's requests for prompt-cache reuse on the server side.
 *
 * VS Code's language-model API hands this provider the full message history
 * on every request but no conversation identifier, so a conversation is keyed
 * by its first user text — the one part of the history that stays identical
 * across all of its turns (the system prompt repeats across conversations,
 * and the latest user text changes every turn). Two conversations that happen
 * to open with the same first user text share an ID; that only merges their
 * server-side cache grouping and is harmless.
 */
const MAX_TRACKED_SESSION_IDS = 64;
const sessionIdsByConversation = new Map<string, string>();

/** Text of one chat message, across the OpenAI and Anthropic wire shapes. */
function messageText(content: string | readonly unknown[] | undefined): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) =>
      part && typeof part === "object" && "text" in part && typeof part.text === "string"
        ? part.text
        : "",
    )
    .join("");
}

/**
 * The session ID for the conversation a message list belongs to, minting and
 * remembering a fresh UUID the first time a conversation is seen. A message
 * list with no user text at all (a bare tool continuation) has no stable
 * anchor to key on, so it gets an ephemeral ID — still enough to satisfy the
 * API, just without cache grouping.
 */
export function sessionIdForMessages(
  messages: readonly { role: string; content: string | readonly unknown[] }[],
): string {
  const firstUserText = messages
    .filter((message) => message.role === "user")
    .map((message) => messageText(message.content))
    .find((text) => text.trim() !== "");
  if (firstUserText === undefined) return randomUUID();

  const key = createHash("sha256").update(firstUserText).digest("hex");
  const existing = sessionIdsByConversation.get(key);
  if (existing) return existing;

  const sessionId = randomUUID();
  sessionIdsByConversation.set(key, sessionId);
  if (sessionIdsByConversation.size > MAX_TRACKED_SESSION_IDS) {
    // Map iterates in insertion order, so the first key is the oldest.
    const oldest = sessionIdsByConversation.keys().next().value;
    if (oldest !== undefined) sessionIdsByConversation.delete(oldest);
  }
  return sessionId;
}

/** Forget every minted session ID (tests). */
export function resetSessionIds(): void {
  sessionIdsByConversation.clear();
}

export function buildChatCompletionHeaders(
  apiKey: string,
  userAgent?: string,
  enableZdr?: boolean,
  sessionId?: string,
): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    ...(userAgent ? { "User-Agent": userAgent } : {}),
    ...(enableZdr ? { "x-cmd-zdr": "1" } : {}),
    ...(sessionId ? { "CommandCode-Session-Id": sessionId } : {}),
  };
}

async function createChatCompletionResponse(
  apiKey: string,
  requestBody: OcGoChatRequest,
  signal?: AbortSignal,
  userAgent?: string,
  enableZdr?: boolean,
): Promise<Response> {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  const payload: OcGoChatRequest = {
    ...requestBody,
    stream: true,
    stream_options: { include_usage: true },
  };

  const response = await fetchWithRetry(
    `${BASE_URL}/chat/completions`,
    {
      method: "POST",
      headers: buildChatCompletionHeaders(
        apiKey,
        userAgent,
        enableZdr,
        sessionIdForMessages(requestBody.messages),
      ),
      body: JSON.stringify(payload),
      signal: combinedSignal,
    },
    5,
  ).finally(() => clearTimeout(timeoutId));

  return response;
}

/** Parse a non-OK response body into a detail string (JSON error message or raw text). */
function extractErrorDetail(rawBody: string): { detail: string; errorCode?: string } {
  let detail = rawBody.trim().slice(0, 500);
  let errorCode: string | undefined;

  try {
    const body = JSON.parse(rawBody) as any;
    if (body?.error) {
      if (typeof body.error === "string") {
        detail = body.error;
      } else if (typeof body.error === "object") {
        if (body.error.message) {
          detail = String(body.error.message);
        }
        if (body.error.code) {
          errorCode = String(body.error.code);
        }
      }
    } else if (body?.message) {
      detail = String(body.message);
    }
  } catch {
    // Non-JSON body — fall through to raw text
  }
  return { detail, errorCode };
}

/** Throw a user-facing error for a failed request, with status-specific guidance. */
export async function throwApiError(response: Response, label: string): Promise<never> {
  const rawBody = await response.text();
  const { detail, errorCode } = extractErrorDetail(rawBody);
  const lowerDetail = detail.toLowerCase();
  const lowerCode = (errorCode || "").toLowerCase();

  if (
    response.status === 401 ||
    response.status === 403 ||
    lowerCode === "unauthorized" ||
    lowerCode === "authentication_error"
  ) {
    const guide =
      'Run "Command Code GOAT: Manage API Key" from the Command Palette to update your API key.';
    throw new Error(
      `Command Code GOAT API authentication failed (${response.status}). Your API key may be invalid or expired.\n${guide}\n${detail}`,
    );
  }

  if (
    response.status === 422 ||
    lowerCode === "cmd_zdr_no_providers" ||
    lowerDetail.includes("zdr")
  ) {
    throw new Error(
      `Command Code GOAT ZDR error (${response.status}): No upstream provider supports Zero Data Retention for this model. Disable ZDR or select a compatible model.\n${detail}`,
    );
  }

  if (response.status === 429 || lowerCode === "rate_limit_error") {
    const retryAfter = response.headers.get("retry-after");
    const retryInfo = retryAfter ? `Retry after ${retryAfter}. ` : "";
    throw new Error(
      `Command Code GOAT rate limit reached (429). ${retryInfo}The request will be retried automatically.\n${detail}`,
    );
  }

  if (response.status === 400) {
    if (
      lowerDetail.includes("token") &&
      (lowerDetail.includes("limit") || lowerDetail.includes("exceed"))
    ) {
      throw new Error(
        `Command Code GOAT token limit exceeded. Try reducing conversation history, splitting the request, or switching to a model with a larger context window.\n${detail}`,
      );
    }
    throw new Error(
      `Command Code GOAT API error (400): The request was invalid.\n${detail || rawBody.trim().slice(0, 500)}`,
    );
  }

  if (response.status >= 500 && response.status < 600) {
    throw new Error(
      `Command Code GOAT server error (${response.status}). The service may be experiencing issues.\n${detail}`,
    );
  }

  throw new Error(
    `${label} (${response.status} ${response.statusText})\n${detail || rawBody.trim().slice(0, 500)}`,
  );
}

export async function requestChatCompletion(
  apiKey: string,
  requestBody: OcGoChatRequest,
  signal?: AbortSignal,
  userAgent?: string,
  enableZdr?: boolean,
): Promise<OcGoChatCompletionResponse> {
  const response = await createChatCompletionResponse(
    apiKey,
    requestBody,
    signal,
    userAgent,
    enableZdr,
  );
  if (!response.ok) {
    await throwApiError(response, "Command Code GOAT API error");
  }
  return (await response.json()) as OcGoChatCompletionResponse;
}

export async function* streamChatCompletion(
  apiKey: string,
  requestBody: OcGoChatRequest,
  signal?: AbortSignal,
  userAgent?: string,
  enableZdr?: boolean,
): AsyncGenerator<OcGoStreamResponse, void, unknown> {
  const response = await createChatCompletionResponse(
    apiKey,
    requestBody,
    signal,
    userAgent,
    enableZdr,
  );

  if (!response.ok) {
    await throwApiError(response, "Command Code GOAT API error");
  }

  if (!response.body) {
    throw new Error("No response body from Command Code GOAT API");
  }

  let malformedSseCount = 0;
  const MALFORMED_SSE_WARN_THRESHOLD = 10;

  for await (const line of readSseLines(response.body)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data: ")) continue;
    const data = trimmed.slice(6);
    if (data === "[DONE]") continue;
    try {
      const parsed = JSON.parse(data) as OcGoStreamResponse;
      yield parsed;
    } catch {
      malformedSseCount++;
      debugLog("streamChatCompletion", `Malformed SSE line: ${data.slice(0, 200)}`);
    }
  }

  if (malformedSseCount >= MALFORMED_SSE_WARN_THRESHOLD) {
    debugLog(
      "streamChatCompletion",
      `Received ${malformedSseCount} malformed SSE lines (threshold: ${MALFORMED_SSE_WARN_THRESHOLD})`,
    );
  }
}

/**
 * One Jev (System One) judgment: a single non-streaming POST to `${BASE_URL}/systemone`,
 * no retries (the caller's timeout budget is too short for them). Throws on a non-OK status
 * or a body that is not JSON; validating the answers is the caller's job.
 */
export async function requestSystemOne(
  apiKey: string,
  body: unknown,
  signal?: AbortSignal,
  userAgent?: string,
  enableZdr?: boolean,
): Promise<unknown> {
  const response = await fetch(`${BASE_URL}/systemone`, {
    method: "POST",
    headers: buildChatCompletionHeaders(apiKey, userAgent, enableZdr),
    body: JSON.stringify(body),
    signal,
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Jev request failed (${response.status}): ${text.slice(0, 200)}`);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("Jev returned malformed JSON");
  }
}
