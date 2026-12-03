import { readSseLines, SseBufferOverflowError, SseReadTimeoutError } from "../src/streaming/sse";

function streamFromChunks(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

async function collect(gen: AsyncGenerator<string>): Promise<string[]> {
  const lines: string[] = [];
  for await (const line of gen) {
    lines.push(line);
  }
  return lines;
}

describe("readSseLines", () => {
  it("yields complete lines and flushes a final line without a trailing newline", async () => {
    const lines = await collect(readSseLines(streamFromChunks(["data: a\nda", "ta: b\ndata: c"])));
    expect(lines).toEqual(["data: a", "data: b", "data: c"]);
  });

  it("returns normally on an empty stream", async () => {
    const lines = await collect(readSseLines(streamFromChunks([])));
    expect(lines).toEqual([""]);
  });

  it("throws SseReadTimeoutError instead of ending silently when the stream stalls", async () => {
    const encoder = new TextEncoder();
    const stalled = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode("data: first\n"));
        // Never enqueue or close again: the next read stalls forever.
      },
    });

    const lines: string[] = [];
    await expect(
      (async () => {
        for await (const line of readSseLines(stalled, 20)) {
          lines.push(line);
        }
      })(),
    ).rejects.toBeInstanceOf(SseReadTimeoutError);

    // Lines delivered before the stall are still yielded first.
    expect(lines).toEqual(["data: first"]);
  });

  it("exposes the timeout on the error so callers can log or branch on it", async () => {
    const stalled = new ReadableStream<Uint8Array>({
      start() {
        // Stall from the very first read.
      },
    });

    const error = await collect(readSseLines(stalled, 15)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SseReadTimeoutError);
    expect((error as SseReadTimeoutError).name).toBe("SseReadTimeoutError");
    expect((error as SseReadTimeoutError).timeoutMs).toBe(15);
    expect((error as Error).message).toContain("15ms");
  });

  it("yields every complete line intact from a chunk larger than the 1 MB cap", async () => {
    // 20,000 complete lines in one chunk: ~1.7 MB total, well past the cap,
    // but no single line is unterminated, so nothing may be dropped.
    const expected = Array.from({ length: 20000 }, (_, i) => `data: line-${i}-${"y".repeat(64)}`);
    const chunk = expected.join("\n") + "\n";
    expect(chunk.length).toBeGreaterThan(1024 * 1024);

    const lines = await collect(readSseLines(streamFromChunks([chunk])));
    // The trailing "" is the reader's existing final-flush of an empty buffer.
    expect(lines).toEqual([...expected, ""]);
  });

  it("keeps a line split across chunks intact when the chunks together exceed the cap", async () => {
    // A completed line delivered in two large chunks must not lose its
    // first half just because the assembled size crossed the cap.
    const payload = "x".repeat(600000);
    const lines = await collect(
      readSseLines(streamFromChunks([`data: ${payload}`, `${payload}\ndata: next\n`])),
    );
    expect(lines).toEqual([`data: ${payload}${payload}`, "data: next", ""]);
  });

  it("throws SseBufferOverflowError instead of silently truncating an unterminated line past the cap", async () => {
    const lines: string[] = [];
    const error = await (async () => {
      try {
        for await (const line of readSseLines(
          streamFromChunks(["data: ok\n", "data: " + "x".repeat(1024 * 1024)]),
        )) {
          lines.push(line);
        }
        return undefined;
      } catch (e: unknown) {
        return e;
      }
    })();

    // The complete line before the overflow is still yielded first.
    expect(lines).toEqual(["data: ok"]);
    expect(error).toBeInstanceOf(SseBufferOverflowError);
    expect((error as SseBufferOverflowError).name).toBe("SseBufferOverflowError");
    expect((error as SseBufferOverflowError).limit).toBe(1024 * 1024);
    expect((error as SseBufferOverflowError).bufferSize).toBeGreaterThan(1024 * 1024);
  });
});
