import {
  buildChatCompletionHeaders,
  fetchModels,
  fetchWithRetry,
  requestSystemOne,
  resetSessionIds,
  sessionIdForMessages,
  streamChatCompletion,
  throwApiError,
} from "../src/api";
import { BASE_URL } from "../src/constants";
import { OcGoStreamResponse } from "../src/types";

describe("fetchWithRetry", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the response on success", async () => {
    const response = {
      ok: true,
      status: 200,
      statusText: "OK",
      headers: new Headers(),
    } as any;
    global.fetch = jest.fn().mockResolvedValue({
      ...response,
    });

    const result = await fetchWithRetry(`${BASE_URL}/models`, {
      method: "GET",
      headers: { Authorization: "Bearer test-key" },
    });
    expect(result).toEqual(response);
    expect(fetch).toHaveBeenCalledWith(
      `${BASE_URL}/models`,
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer test-key" }),
      }),
    );
  });

  it("returns the first non-retryable failure response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
    } as any);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result.status).toBe(401);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects immediately with AbortError when aborted during backoff delay", async () => {
    const controller = new AbortController();
    let fetchCount = 0;
    global.fetch = jest.fn().mockImplementation(async () => {
      fetchCount++;
      controller.abort();
      return {
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
        headers: new Headers(),
      } as any;
    });

    const promise = fetchWithRetry(`${BASE_URL}/models`, {
      method: "GET",
      signal: controller.signal,
    });

    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchCount).toBe(1);
  });

  it("rejects immediately without waiting if signal is already aborted on network error", async () => {
    const controller = new AbortController();
    controller.abort();

    let fetchCount = 0;
    global.fetch = jest.fn().mockImplementation(async () => {
      fetchCount++;
      throw new Error("Network error");
    });

    const promise = fetchWithRetry(`${BASE_URL}/models`, {
      method: "GET",
      signal: controller.signal,
    });

    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchCount).toBe(1);
  });

  it("returns 429 response without retrying when Retry-After exceeds MAX_RETRY_DELAY_MS", async () => {
    const response = {
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      headers: new Headers({ "retry-after": "300" }),
    } as any;
    global.fetch = jest.fn().mockResolvedValue(response);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result.status).toBe(429);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("retries immediately when Retry-After is 0 instead of using exponential backoff", async () => {
    jest.spyOn(Math, "random").mockReturnValue(0.99);
    const delays: number[] = [];
    const originalSetTimeout = global.setTimeout;
    jest.spyOn(global, "setTimeout").mockImplementation(((
      cb: (...args: unknown[]) => void,
      ms?: number,
      ...args: unknown[]
    ) => {
      if (typeof ms === "number") delays.push(ms);
      return originalSetTimeout(cb, 0, ...args);
    }) as any);
    const ok = { ok: true, status: 200, statusText: "OK", headers: new Headers() } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
        headers: new Headers({ "retry-after": "0" }),
      } as any)
      .mockResolvedValueOnce(ok);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(ok);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(delays).toEqual([0]);
  });

  it("retries immediately when Retry-After is an HTTP-date in the past", async () => {
    jest.spyOn(Math, "random").mockReturnValue(0.99);
    const delays: number[] = [];
    const originalSetTimeout = global.setTimeout;
    jest.spyOn(global, "setTimeout").mockImplementation(((
      cb: (...args: unknown[]) => void,
      ms?: number,
      ...args: unknown[]
    ) => {
      if (typeof ms === "number") delays.push(ms);
      return originalSetTimeout(cb, 0, ...args);
    }) as any);
    const ok = { ok: true, status: 200, statusText: "OK", headers: new Headers() } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
        headers: new Headers({ "retry-after": new Date(Date.now() - 60_000).toUTCString() }),
      } as any)
      .mockResolvedValueOnce(ok);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(ok);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(delays).toEqual([0]);
  });

  it("ignores a malformed Retry-After value instead of parsing its leading digits", async () => {
    // "300abc" was previously read as 300 seconds, which exceeds the max
    // delay, so the 429 response was returned without any retry at all.
    jest.spyOn(Math, "random").mockReturnValue(0);
    const ok = { ok: true, status: 200, statusText: "OK", headers: new Headers() } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
        headers: new Headers({ "retry-after": "300abc" }),
      } as any)
      .mockResolvedValueOnce(ok);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(ok);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("honours a future HTTP-date Retry-After", async () => {
    const delays: number[] = [];
    const originalSetTimeout = global.setTimeout;
    jest.spyOn(global, "setTimeout").mockImplementation(((
      cb: (...args: unknown[]) => void,
      ms?: number,
      ...args: unknown[]
    ) => {
      if (typeof ms === "number") delays.push(ms);
      return originalSetTimeout(cb, 0, ...args);
    }) as any);
    const ok = { ok: true, status: 200, statusText: "OK", headers: new Headers() } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
        headers: new Headers({ "retry-after": new Date(Date.now() + 10_000).toUTCString() }),
      } as any)
      .mockResolvedValueOnce(ok);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(ok);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(delays).toHaveLength(1);
    // 10 s requested, ±25% jitter, with some elapsed time before parsing.
    expect(delays[0]).toBeGreaterThan(5_000);
    expect(delays[0]).toBeLessThanOrEqual(12_500);
  });

  it("returns the last retryable response after exhausting retries instead of a bare HTTP error", async () => {
    jest.spyOn(Math, "random").mockReturnValue(0);
    const last = {
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
      headers: new Headers(),
      text: async () => "upstream unavailable",
    } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
        headers: new Headers(),
      } as any)
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
        headers: new Headers(),
      } as any)
      .mockResolvedValueOnce(last);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toBe(last);
    expect(fetch).toHaveBeenCalledTimes(3);
    // The caller can still read the final body for its error detail.
    await expect(result.text()).resolves.toBe("upstream unavailable");
  });

  it("cancels intermediate retryable response bodies but leaves the final one readable", async () => {
    jest.spyOn(Math, "random").mockReturnValue(0);
    const cancelFirst = jest.fn().mockResolvedValue(undefined);
    const cancelSecond = jest.fn().mockResolvedValue(undefined);
    const cancelFinal = jest.fn().mockResolvedValue(undefined);
    const makeResponse = (cancel: jest.Mock) =>
      ({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
        headers: new Headers(),
        body: { cancel },
      }) as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(makeResponse(cancelFirst))
      .mockResolvedValueOnce(makeResponse(cancelSecond))
      .mockResolvedValueOnce(makeResponse(cancelFinal));

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result.status).toBe(429);
    expect(cancelFirst).toHaveBeenCalledTimes(1);
    expect(cancelSecond).toHaveBeenCalledTimes(1);
    expect(cancelFinal).not.toHaveBeenCalled();
  });

  it("rejects streamChatCompletion with clear message when Retry-After exceeds limit", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      headers: new Headers({ "retry-after": "300" }),
      text: async () => "Rate limit exceeded",
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    await expect(gen.next()).rejects.toThrow("rate limit reached (429). Retry after 300.");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("fetchModels", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("reads the unauthenticated live-list shape", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          object: "list",
          data: [{ id: "Qwen/Qwen3.8-27B", name: "Qwen 3.8 27B", context_length: 262144 }],
        }),
        { status: 200 },
      ),
    );

    await expect(fetchModels("test-agent")).resolves.toEqual([
      { id: "Qwen/Qwen3.8-27B", name: "Qwen 3.8 27B", context_length: 262144 },
    ]);
    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.commandcode.ai/provider/v1/models",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ "User-Agent": "test-agent" }),
      }),
    );
  });

  it.each([
    { object: "list", data: [] },
    { object: "object", data: [{ id: "model", name: "Model", context_length: 1 }] },
    { object: "list", data: [{ id: "", name: "Model", context_length: 1 }] },
    { object: "list", data: [{ id: "model", name: "", context_length: 1 }] },
    { object: "list", data: [{ id: "model", name: "Model", context_length: 0 }] },
    { object: "list", data: [{ id: "model", name: "Model", context_length: -100 }] },
    { object: "list", data: [{ id: "model", name: "Model", context_length: NaN }] },
    { object: "list", data: "not-an-array" },
  ])("rejects invalid model catalog %#", async (body) => {
    global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
    await expect(fetchModels()).rejects.toThrow();
  });

  it("throws on non-200 status", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(
        new Response("Service Unavailable", { status: 503, statusText: "Service Unavailable" }),
      );
    await expect(fetchModels()).rejects.toThrow();
  });
});

describe("throwApiError", () => {
  it("normalizes standard error envelope", async () => {
    const response = new Response(
      JSON.stringify({
        error: { type: "authentication_error", message: "Invalid API key" },
      }),
      { status: 401, statusText: "Unauthorized" },
    );

    await expect(throwApiError(response, "Command Code API error")).rejects.toThrow(
      "authentication failed",
    );
  });

  it("normalizes Command Code success-false authentication errors", async () => {
    const response = new Response(
      JSON.stringify({
        success: false,
        error: { code: "UNAUTHORIZED", status: 401, message: "Invalid token" },
      }),
      { status: 401, statusText: "Unauthorized" },
    );

    await expect(throwApiError(response, "Command Code API error")).rejects.toThrow(
      "authentication failed",
    );
  });

  it("includes manage command in 401 guidance", async () => {
    const response = new Response(
      JSON.stringify({
        error: { message: "Invalid key" },
      }),
      { status: 401, statusText: "Unauthorized" },
    );

    await expect(throwApiError(response, "Command Code API error")).rejects.toThrow(
      "Command Code GOAT: Manage API Key",
    );
  });

  it("normalizes 422 cmd_zdr_no_providers errors", async () => {
    const response = new Response(
      JSON.stringify({
        error: {
          code: "cmd_zdr_no_providers",
          message: "No upstream provider supports ZDR for this model",
        },
      }),
      { status: 422, statusText: "Unprocessable Entity" },
    );

    await expect(throwApiError(response, "Command Code API error")).rejects.toThrow("ZDR");
  });
});

describe("streamChatCompletion", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("sends ZDR only when enabled", async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response("data: [DONE]\n\n", { status: 200 }));

    for await (const _chunk of streamChatCompletion(
      "secret",
      { model: "deepseek/deepseek-v4-flash", messages: [], stream: true },
      undefined,
      "test-agent",
      true,
    )) {
      void _chunk;
    }

    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.commandcode.ai/provider/v1/chat/completions",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer secret",
          "x-cmd-zdr": "1",
        }),
      }),
    );
  });

  it("does not send ZDR when disabled", async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response("data: [DONE]\n\n", { status: 200 }));

    for await (const _chunk of streamChatCompletion(
      "secret",
      { model: "deepseek/deepseek-v4-flash", messages: [], stream: true },
      undefined,
      "test-agent",
      false,
    )) {
      void _chunk;
    }

    const headers = (global.fetch as jest.Mock).mock.calls[0][1].headers;
    expect(headers["x-cmd-zdr"]).toBeUndefined();
  });

  it("yields parsed SSE chunks", async () => {
    const chunk: OcGoStreamResponse = {
      id: "1",
      object: "chat.completion.chunk",
      created: 1,
      model: "deepseek/deepseek-v4-flash",
      choices: [{ index: 0, delta: { content: "Hello" }, finish_reason: null }],
    };
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: stream,
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    const results: OcGoStreamResponse[] = [];
    for await (const item of gen) {
      results.push(item);
    }

    expect(results).toHaveLength(1);
    expect(results[0].choices[0].delta.content).toBe("Hello");
  });

  it("throws on non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      text: async () => "Server error",
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    await expect(gen.next()).rejects.toThrow("Command Code GOAT server error (500)");
  });

  it("throws authentication error on 401", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      text: async () => "Invalid key",
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    await expect(gen.next()).rejects.toThrow("Command Code GOAT API authentication failed (401)");
  });

  it("retries on 429 and eventually surfaces the normalised rate-limit error after exhausting retries", async () => {
    const originalSetTimeout = global.setTimeout;
    global.setTimeout = ((cb: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => {
      if (typeof ms === "number" && ms >= 10000) {
        return originalSetTimeout(cb, ms, ...args);
      }
      return originalSetTimeout(cb, 0, ...args);
    }) as any;

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      headers: { get: (name: string) => (name === "retry-after" ? "0" : null) },
      text: async () => "Rate limited",
    } as any);

    try {
      const gen = streamChatCompletion("key", {
        model: "deepseek/deepseek-v4-flash",
        messages: [],
        stream: true,
      });
      // Exhausted retries return the last response, so the caller runs it
      // through throwApiError instead of surfacing a bare "HTTP 429".
      await expect(gen.next()).rejects.toThrow("rate limit reached (429)");
      await expect(
        streamChatCompletion("key", {
          model: "deepseek/deepseek-v4-flash",
          messages: [],
          stream: true,
        }).next(),
      ).rejects.toThrow("Rate limited");
      expect(fetch).toHaveBeenCalledTimes(10);
    } finally {
      global.setTimeout = originalSetTimeout;
    }
  });

  it("retries on network failure and succeeds", async () => {
    const response = {
      ok: true,
      status: 200,
      statusText: "OK",
      headers: new Headers(),
    } as any;
    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(response);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(response);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries up to 3 times then throws", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("Network error"));

    await expect(fetchWithRetry(`${BASE_URL}/models`, { method: "GET" })).rejects.toThrow(
      "Network error",
    );
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("retries on 429 with Retry-After then succeeds", async () => {
    const response = {
      ok: true,
      status: 200,
      statusText: "OK",
      headers: new Headers(),
    } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
        headers: { get: (name: string) => (name === "retry-after" ? "1" : null) },
      } as any)
      .mockResolvedValueOnce(response);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(response);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries on 503 then succeeds", async () => {
    const response = {
      ok: true,
      status: 200,
      statusText: "OK",
      headers: new Headers(),
    } as any;
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
        headers: { get: () => null },
      } as any)
      .mockResolvedValueOnce(response);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result).toEqual(response);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not retry on 401", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
    } as any);

    const result = await fetchWithRetry(`${BASE_URL}/models`, { method: "GET" });
    expect(result.status).toBe(401);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("handles partial lines across chunks", async () => {
    const chunk: OcGoStreamResponse = {
      id: "1",
      object: "chat.completion.chunk",
      created: 1,
      model: "deepseek/deepseek-v4-flash",
      choices: [{ index: 0, delta: { content: "Hello" }, finish_reason: null }],
    };
    const encoder = new TextEncoder();
    const jsonStr = JSON.stringify(chunk);
    const part1 = `data: ${jsonStr.slice(0, 10)}`;
    const part2 = `${jsonStr.slice(10)}\n\n`;

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(part1));
        controller.enqueue(encoder.encode(part2));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: stream,
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    const results: OcGoStreamResponse[] = [];
    for await (const item of gen) {
      results.push(item);
    }

    expect(results).toHaveLength(1);
    expect(results[0].choices[0].delta.content).toBe("Hello");
  });

  it("skips malformed JSON lines", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode("data: {invalid json}\n\n"));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: stream,
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    const results: OcGoStreamResponse[] = [];
    for await (const item of gen) {
      results.push(item);
    }

    expect(results).toHaveLength(0);
  });

  it("detects token limit errors in 400 responses", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      text: async () =>
        JSON.stringify({
          error: {
            message: "Token limit exceeded. Max tokens: 65536",
            type: "token_limit_exceeded",
          },
        }),
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    await expect(gen.next()).rejects.toThrow("token limit exceeded");
  });

  it("parses structured JSON error bodies for detail", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      text: async () => JSON.stringify({ error: { message: "Model not found: unknown-model" } }),
    } as any);

    const gen = streamChatCompletion("key", {
      model: "deepseek/deepseek-v4-flash",
      messages: [],
      stream: true,
    });
    await expect(gen.next()).rejects.toThrow("Model not found");
  });
});

describe("requestSystemOne", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("POSTs the body once to the systemone endpoint and returns the parsed JSON", async () => {
    const answer = { model: "typesafe/jev-1.14.0", answers: { effort: { choice: "low" } } };
    global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify(answer)));
    const signal = new AbortController().signal;

    await expect(
      requestSystemOne("secret", { model: "typesafe/jev-1.14.0" }, signal, "test-agent", true),
    ).resolves.toEqual(answer);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.commandcode.ai/provider/v1/systemone",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ model: "typesafe/jev-1.14.0" }),
        signal,
        headers: expect.objectContaining({
          Authorization: "Bearer secret",
          "Content-Type": "application/json",
          "User-Agent": "test-agent",
          "x-cmd-zdr": "1",
        }),
      }),
    );
  });

  it("throws on a non-OK status without retrying", async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response("upstream down", { status: 503 }));
    await expect(requestSystemOne("secret", {})).rejects.toThrow(
      "Jev request failed (503): upstream down",
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("throws on a body that is not JSON", async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response("<html>"));
    await expect(requestSystemOne("secret", {})).rejects.toThrow("Jev returned malformed JSON");
  });
});

describe("CommandCode-Session-Id", () => {
  const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  beforeEach(() => {
    resetSessionIds();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("includes the session header only when a session ID is given", () => {
    expect(buildChatCompletionHeaders("secret")["CommandCode-Session-Id"]).toBeUndefined();
    expect(buildChatCompletionHeaders("secret", undefined, false, "session-1")).toMatchObject({
      "CommandCode-Session-Id": "session-1",
    });
  });

  it("reuses one ID across the turns of a conversation as its history grows", () => {
    const first = sessionIdForMessages([
      { role: "system", content: "You are an assistant." },
      { role: "user", content: "Fix the login bug" },
    ]);
    const later = sessionIdForMessages([
      { role: "system", content: "You are an assistant." },
      { role: "user", content: "Fix the login bug" },
      { role: "assistant", content: "Looking into it." },
      { role: "user", content: "Any progress?" },
    ]);
    expect(first).toMatch(UUID_PATTERN);
    expect(later).toBe(first);
  });

  it("mints a different ID for a conversation with a different first user text", () => {
    const a = sessionIdForMessages([{ role: "user", content: "Fix the login bug" }]);
    const b = sessionIdForMessages([{ role: "user", content: "Write a haiku" }]);
    expect(a).not.toBe(b);
  });

  it("reads text parts in array-shaped content (OpenAI and Anthropic shapes)", () => {
    const openAiStyle = sessionIdForMessages([
      { role: "user", content: [{ type: "text", text: "Fix the login bug" }] },
    ]);
    const anthropicStyle = sessionIdForMessages([
      { role: "user", content: [{ type: "text", text: "Fix the login bug" }] },
    ]);
    const plain = sessionIdForMessages([{ role: "user", content: "Fix the login bug" }]);
    expect(openAiStyle).toBe(plain);
    expect(anthropicStyle).toBe(plain);
  });

  it("falls back to an ephemeral ID when no user text exists", () => {
    const a = sessionIdForMessages([{ role: "assistant", content: "Hello" }]);
    const b = sessionIdForMessages([{ role: "assistant", content: "Hello" }]);
    expect(a).toMatch(UUID_PATTERN);
    expect(b).toMatch(UUID_PATTERN);
    expect(a).not.toBe(b);
  });

  it("sends a stable session header on chat completion requests", async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response("data: [DONE]\n\n", { status: 200 }));

    const messages = [{ role: "user" as const, content: "Fix the login bug" }];
    for (let turn = 0; turn < 2; turn++) {
      for await (const _chunk of streamChatCompletion("secret", {
        model: "deepseek/deepseek-v4-flash",
        messages,
        stream: true,
      })) {
        void _chunk;
      }
    }

    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls).toHaveLength(2);
    const firstId = calls[0][1].headers["CommandCode-Session-Id"];
    const secondId = calls[1][1].headers["CommandCode-Session-Id"];
    expect(firstId).toMatch(UUID_PATTERN);
    expect(secondId).toBe(firstId);
  });
});
