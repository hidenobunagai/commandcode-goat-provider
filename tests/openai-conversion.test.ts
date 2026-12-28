import * as vscode from "vscode";
import { OcGoChatMessage } from "../src/types";
import { convertMessages, convertTools, extractReasoningContent } from "../src/openai-conversion";
import { toolResultImagePlaceholder } from "../src/message-parts";
import { estimateMessagesTokens, estimateTokens, IMAGE_TOKEN_ESTIMATE } from "../src/tokenizer";

describe("convertMessages", () => {
  it("converts user text message", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [new vscode.LanguageModelTextPart("Hello")],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toEqual<OcGoChatMessage[]>([{ role: "user", content: "Hello" }]);
  });

  it("converts Japanese user text message", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelTextPart("こんにちは、プロジェクトの構成を教えてください。"),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toEqual<OcGoChatMessage[]>([
      { role: "user", content: "こんにちは、プロジェクトの構成を教えてください。" },
    ]);
  });

  it("converts assistant text message", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.Assistant,
        content: [new vscode.LanguageModelTextPart("Hi there")],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toEqual<OcGoChatMessage[]>([{ role: "assistant", content: "Hi there" }]);
  });

  it("converts system text message", () => {
    const messages = [
      {
        role: (vscode as any).LanguageModelChatMessageRole.System,
        content: [new vscode.LanguageModelTextPart("Be helpful")],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toEqual<OcGoChatMessage[]>([{ role: "system", content: "Be helpful" }]);
  });

  it("handles empty messages", () => {
    const messages = [{ role: vscode.LanguageModelChatMessageRole.User, content: [] }];
    const result = convertMessages(messages as any);
    expect(result).toEqual<OcGoChatMessage[]>([{ role: "user", content: "" }]);
  });

  it("converts image parts to base64 data url", () => {
    const imageData = new Uint8Array([1, 2, 3]);
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [{ mimeType: "image/png", data: imageData }],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("user");
    const content = result[0].content as Array<{ type: string; image_url?: { url: string } }>;
    expect(content[0].type).toBe("image_url");
    expect(content[0].image_url?.url).toBe("data:image/png;base64,AQID");
  });

  it("extracts reasoning content from details block", () => {
    const rawText = `<details data-reasoning="true">\n<summary>思考プロセス (Thinking Process)</summary>\n\nThinking process here\n</details>\n\nActual response here`;
    const result = extractReasoningContent(rawText);
    expect(result.content).toBe("Actual response here");
    expect(result.reasoningContent).toBe("Thinking process here");
  });

  it("extracts reasoning content from markdown blockquote", () => {
    const rawText = `> **[思考プロセス (Thinking Process)]**\n> Thinking process line 1\n> Thinking process line 2\n\n---\n\nActual response here`;
    const result = extractReasoningContent(rawText);
    expect(result.content).toBe("Actual response here");
    expect(result.reasoningContent).toBe("Thinking process line 1\nThinking process line 2");
  });

  it("converts assistant message with reasoning details block", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.Assistant,
        content: [
          new vscode.LanguageModelTextPart(
            `<details data-reasoning="true">\n<summary>思考プロセス (Thinking Process)</summary>\n\nThinking process here\n</details>\n\nActual response here`,
          ),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toEqual<OcGoChatMessage[]>([
      {
        role: "assistant",
        content: "Actual response here",
        reasoning_content: "Thinking process here",
      },
    ]);
  });

  it("uses cached reasoning content if no block is present in text", () => {
    const { reasoningCache } = require("../src/openai-conversion");
    reasoningCache.set("Actual response here", "Cached thinking process");

    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.Assistant,
        content: [new vscode.LanguageModelTextPart("Actual response here")],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result[0].reasoning_content).toBe("Cached thinking process");
    reasoningCache.clear();
  });

  it("evicts the oldest reasoning cache entries beyond the cap", () => {
    const { reasoningCache } = require("../src/openai-conversion");
    reasoningCache.clear();
    for (let i = 0; i < 60; i += 1) {
      reasoningCache.set(`key-${i}`, `value-${i}`);
    }
    // Cap is 50: the first 10 entries must have been evicted.
    expect(reasoningCache.get("key-0")).toBeUndefined();
    expect(reasoningCache.get("key-9")).toBeUndefined();
    expect(reasoningCache.get("key-10")).toBe("value-10");
    expect(reasoningCache.get("key-59")).toBe("value-59");
    reasoningCache.clear();
  });
});

describe("estimateTokens", () => {
  it("estimates tokens for ASCII text", () => {
    expect(estimateTokens("Hello world")).toBeGreaterThan(0);
  });

  it("keeps the ~2 chars per token rate for Latin text", () => {
    expect(estimateTokens("Hello world")).toBe(6);
  });

  it("counts Japanese characters at ~1 token each", () => {
    expect(estimateTokens("こんにちは")).toBe(5);
  });

  it("counts CJK punctuation and full-width characters as CJK tokens", () => {
    expect(estimateTokens("、。！")).toBe(3);
    expect(estimateTokens("ＡＢＣ")).toBe(3);
  });

  it("mixes CJK and Latin rates in one string", () => {
    // 4 CJK chars (、世界。) + 5 Latin chars (Hello) = 4 + ceil(5/2) = 7
    expect(estimateTokens("Hello、世界。")).toBe(7);
  });

  it("returns 0 for empty text", () => {
    expect(estimateTokens("")).toBe(0);
  });
});

describe("estimateMessagesTokens", () => {
  it("estimates tokens for multiple messages", () => {
    const messages = [
      { content: [new vscode.LanguageModelTextPart("Hello")] },
      { content: [new vscode.LanguageModelTextPart("world")] },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(
      estimateTokens("Hello") + estimateTokens("world"),
    );
  });

  it("counts tool call names and inputs", () => {
    const input = { path: "src/api.ts" };
    const messages = [
      { content: [new vscode.LanguageModelToolCallPart("call_1", "read_file", input)] },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(
      estimateTokens("read_file") + estimateTokens(JSON.stringify(input)),
    );
  });

  it("counts tool result content", () => {
    const messages = [
      {
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart("file contents here"),
          ]),
        ],
      },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(estimateTokens("file contents here"));
  });

  it("adds tool parts on top of text parts in the same conversation", () => {
    const messages = [
      { content: [new vscode.LanguageModelTextPart("Hello")] },
      {
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart("world"),
          ]),
        ],
      },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(
      estimateTokens("Hello") + estimateTokens("world"),
    );
  });

  it("counts a flat estimate for an image part instead of zero", () => {
    const messages = [{ content: [{ mimeType: "image/png", data: new Uint8Array([1, 2, 3]) }] }];
    expect(estimateMessagesTokens(messages as any)).toBe(IMAGE_TOKEN_ESTIMATE);
    expect(IMAGE_TOKEN_ESTIMATE).toBeGreaterThan(0);
  });

  it("counts image parts held in bytes and buffer fields too", () => {
    const messages = [
      { content: [{ mimeType: "image/jpeg", bytes: new Uint8Array([1, 2, 3]) }] },
      { content: [{ mimeType: "image/png", buffer: new Uint8Array([1, 2, 3]).buffer }] },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(2 * IMAGE_TOKEN_ESTIMATE);
  });

  it("adds the image estimate on top of text in the same message", () => {
    const messages = [
      {
        content: [
          new vscode.LanguageModelTextPart("Hello"),
          { mimeType: "image/png", data: new Uint8Array([1, 2, 3]) },
        ],
      },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(
      estimateTokens("Hello") + IMAGE_TOKEN_ESTIMATE,
    );
  });

  it("counts a flat estimate for an image inside a tool result", () => {
    const messages = [
      {
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { mimeType: "image/png", data: new Uint8Array([1, 2, 3]) },
          ]),
        ],
      },
    ];
    // The placeholder text is what the conversion actually sends for the
    // image; the image itself adds the same flat estimate as a top-level
    // image part.
    expect(estimateMessagesTokens(messages as any)).toBe(
      estimateTokens(toolResultImagePlaceholder("image/png")) + IMAGE_TOKEN_ESTIMATE,
    );
  });

  it("counts a tool-result image by the flat estimate, not by its encoded size", () => {
    const small = [
      {
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { mimeType: "image/png", data: new Uint8Array([1, 2, 3]) },
          ]),
        ],
      },
    ];
    const large = [
      {
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { mimeType: "image/png", data: new Uint8Array(200_000) },
          ]),
        ],
      },
    ];
    expect(estimateMessagesTokens(large as any)).toBe(estimateMessagesTokens(small as any));
  });

  it("adds the tool-result image estimate on top of the result's text", () => {
    const messages = [
      {
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart("file contents here"),
            { mimeType: "image/jpeg", bytes: new Uint8Array([1, 2, 3]) },
          ]),
        ],
      },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(
      estimateTokens(`file contents here\n${toolResultImagePlaceholder("image/jpeg")}`) +
        IMAGE_TOKEN_ESTIMATE,
    );
  });

  it("does not count a non-image data part as an image", () => {
    const messages = [
      { content: [{ mimeType: "text/plain", data: new TextEncoder().encode("Hello") }] },
    ];
    expect(estimateMessagesTokens(messages as any)).toBe(estimateTokens("Hello"));
  });

  it("does not throw on a circular tool call input", () => {
    const input: Record<string, unknown> = { path: "src/api.ts" };
    input.self = input;
    const messages = [
      { content: [new vscode.LanguageModelToolCallPart("call_1", "read_file", input)] },
    ];
    expect(estimateMessagesTokens(messages as any)).toBeGreaterThanOrEqual(
      estimateTokens("read_file"),
    );
  });
});

describe("convertTools", () => {
  it("returns empty object when no tools", () => {
    const result = convertTools({ tools: [] } as any);
    expect(result).toEqual({});
  });

  it("converts VS Code tools to Command Code format", () => {
    const result = convertTools({
      tools: [
        {
          name: "test_tool",
          description: "A test tool",
          inputSchema: { type: "object", properties: {} },
        },
      ],
    } as any);
    expect(result.tools).toHaveLength(1);
    expect(result.tools?.[0].type).toBe("function");
    expect(result.tools?.[0].function.name).toBe("test_tool");
    expect(result.tool_choice).toBe("auto");
  });

  it("augments tool descriptions with required parameter guidance", () => {
    const result = convertTools({
      tools: [
        {
          name: "read_file",
          description: "Read a file from disk",
          inputSchema: {
            type: "object",
            properties: {
              filePath: { type: "string", description: "Absolute path to the file" },
              offset: { type: "number" },
            },
            required: ["filePath"],
          },
        },
      ],
    } as any);
    expect(result.tools).toHaveLength(1);
    const description = result.tools?.[0].function.description ?? "";
    expect(description).toContain("Required arguments");
    expect(description).toContain("filePath");
    expect(description).toContain("Return a valid JSON object");
  });

  it("includes enum choices for required string arguments", () => {
    const result = convertTools({
      tools: [
        {
          name: "memory",
          description: "Manage persistent memory",
          inputSchema: {
            type: "object",
            properties: {
              command: {
                type: "string",
                enum: ["view", "create", "str_replace", "insert", "delete", "rename"],
                description: "Memory operation to perform",
              },
              path: {
                type: "string",
                description: "Target memory path",
              },
            },
            required: ["command"],
          },
        },
      ],
    } as any);

    const description = result.tools?.[0].function.description ?? "";
    expect(description).toContain("command");
    expect(description).toContain("Required arguments");
    expect(description).toContain("Allowed values");
    expect(description).toContain("view");
    expect(description).toContain("create");
  });
});

describe("convertMessages with tools", () => {
  it("converts tool call parts", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.Assistant,
        content: [
          new vscode.LanguageModelTextPart("Let me check"),
          new vscode.LanguageModelToolCallPart("call_1", "get_weather", { city: "Tokyo" }),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("assistant");
    expect(result[0].reasoning_content).toBe(" ");
    expect(result[0].tool_calls).toHaveLength(1);
    expect(result[0].tool_calls?.[0].function.name).toBe("get_weather");
  });

  it("converts tool result parts", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart("Sunny, 25C"),
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("tool");
    expect(result[0].tool_call_id).toBe("call_1");
    expect(result[0].content).toBe("Sunny, 25C");
  });

  it("replaces an image inside a tool result with a placeholder, not a byte dump", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart("screenshot:"),
            { mimeType: "image/png", data: new Uint8Array([1, 2, 3]) },
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("tool");
    expect(result[0].content).toBe(`screenshot:\n${toolResultImagePlaceholder("image/png")}`);
    expect(result[0].content).not.toContain('"0"');
  });

  it("converts structured tool result parts via value field", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { value: { filePath: "/tmp/a.txt", content: "hello" } },
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("tool");
    expect(result[0].tool_call_id).toBe("call_1");
    expect(result[0].content).toContain("filePath");
    expect(result[0].content).toContain("/tmp/a.txt");
    expect(result[0].content).toContain("hello");
  });

  it("drops cache-control metadata from tool result parts", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { mimeType: "cache_control", data: "ZXBoZW1lcmFs" },
            new vscode.LanguageModelTextPart("real result"),
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("tool");
    expect(result[0].content).toBe("real result");
  });

  it("decodes base64 json data parts in tool results", () => {
    const jsonBytes = Buffer.from(
      JSON.stringify({ filePath: "/tmp/a.txt", content: "hello" }),
      "utf8",
    );
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { $mid: 24, mimeType: "application/json", data: jsonBytes.toString("base64") },
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("tool");
    expect(result[0].content).toContain("filePath");
    expect(result[0].content).toContain("/tmp/a.txt");
    expect(result[0].content).toContain("hello");
  });

  it("keeps plain text data strings unchanged even if they look like base64", () => {
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            { $mid: 24, mimeType: "text/plain", data: "eyJ9" },
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any);
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe("tool");
    expect(result[0].content).toBe("eyJ9");
  });

  it("truncates tool result content when maxToolResultChars is set", () => {
    const longContent = "a".repeat(100);
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart(longContent),
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any, { maxToolResultChars: 50 });
    expect(result[0].content).toBe("a".repeat(50) + "…");
  });

  it("does not truncate when content is within limit", () => {
    const shortContent = "short content";
    const messages = [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new vscode.LanguageModelToolResultPart("call_1", [
            new vscode.LanguageModelTextPart(shortContent),
          ]),
        ],
      },
    ];
    const result = convertMessages(messages as any, { maxToolResultChars: 100 });
    expect(result[0].content).toBe(shortContent);
  });
});

describe("applyReasoningContentWorkaround", () => {
  it("adds reasoning_content for Kimi K2.6", () => {
    const { applyReasoningContentWorkaround } = require("../src/openai-conversion");
    const messages: OcGoChatMessage[] = [{ role: "assistant", content: "Hello" }];
    const result = applyReasoningContentWorkaround(messages, "kimi-k2.6");
    expect(result[0].reasoning_content).toBe(" ");
  });

  it("adds reasoning_content for namespaced moonshotai/Kimi-K2.6", () => {
    const { applyReasoningContentWorkaround } = require("../src/openai-conversion");
    const messages: OcGoChatMessage[] = [{ role: "assistant", content: "Hello" }];
    const result = applyReasoningContentWorkaround(messages, "moonshotai/Kimi-K2.6");
    expect(result[0].reasoning_content).toBe(" ");
  });

  it("adds reasoning_content for DeepSeek V4 Pro", () => {
    const { applyReasoningContentWorkaround } = require("../src/openai-conversion");
    const messages: OcGoChatMessage[] = [{ role: "assistant", content: "Hello" }];
    const result = applyReasoningContentWorkaround(messages, "deepseek-v4-pro");
    expect(result[0].reasoning_content).toBe(" ");
  });

  it("adds reasoning_content for namespaced deepseek/deepseek-v4-pro", () => {
    const { applyReasoningContentWorkaround } = require("../src/openai-conversion");
    const messages: OcGoChatMessage[] = [{ role: "assistant", content: "Hello" }];
    const result = applyReasoningContentWorkaround(messages, "deepseek/deepseek-v4-pro");
    expect(result[0].reasoning_content).toBe(" ");
  });

  it("does not add reasoning_content for other models", () => {
    const { applyReasoningContentWorkaround } = require("../src/openai-conversion");
    const messages: OcGoChatMessage[] = [{ role: "assistant", content: "Hello" }];
    const result = applyReasoningContentWorkaround(messages, "zai-org/GLM-5.1");
    expect(result[0].reasoning_content).toBeUndefined();
  });

  it("preserves existing reasoning_content", () => {
    const { applyReasoningContentWorkaround } = require("../src/openai-conversion");
    const messages: OcGoChatMessage[] = [
      { role: "assistant", content: "Hello", reasoning_content: "existing" },
    ];
    const result = applyReasoningContentWorkaround(messages, "moonshotai/Kimi-K2.6");
    expect(result[0].reasoning_content).toBe("existing");
  });
});
