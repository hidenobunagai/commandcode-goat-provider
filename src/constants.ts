import { version } from "../package.json";
import type { CommandCodeApiModel, CommandCodeModelInfo, ReasoningEffort } from "./types";

export const BASE_URL = "https://api.commandcode.ai/provider/v1";
export const EXTENSION_VERSION: string = version;

/** Compute a dynamic safety margin: 1% of context window, minimum 2048 tokens.
 * Larger models need proportionally larger margins for system overhead. */
export function getContextWindowSafetyMargin(contextWindow: number): number {
  return Math.max(2048, Math.floor(contextWindow * 0.01));
}

/** Default token limit if model info is unknown */
export const DEFAULT_MAX_OUTPUT_TOKENS = 65536;

/** Maximum retry delay in milliseconds */
export const MAX_RETRY_DELAY_MS = 30000;

/** Base retry delay in milliseconds */
export const BASE_RETRY_DELAY_MS = 1000;

/** Request timeout in milliseconds */
export const REQUEST_TIMEOUT_MS = 120000;

/**
 * Per-read timeout for SSE stream reads (milliseconds).
 * Prevents infinite hangs when the server pauses mid-stream or the
 * connection silently drops.  The reader races against this timeout;
 * if it fires, the stream is cancelled and the generator exits so
 * the retry loop can re-establish a new connection.
 */
export const STREAM_READ_TIMEOUT_MS = 60000;

/** Max tool result characters for Anthropic API */
export const ANTHROPIC_MAX_TOOL_RESULT_CHARS = 20000;

/** Explicit model IDs that require the reasoning_content workaround. */
const REASONING_CONTENT_WORKAROUND_STATIC_SET = new Set([
  "kimi-k2.6",
  "kimi-k2.7-code",
  "kimi-k3",
  "moonshotai/Kimi-K2.6",
  "moonshotai/Kimi-K2.7-Code",
  "moonshotai/Kimi-K2.7-Code-Highspeed",
  "moonshotai/Kimi-K3.1-Pro",
  "moonshotai/Kimi-K3",
  "deepseek-v4-pro",
  "deepseek-v4-flash",
  "deepseek/deepseek-v4-pro",
  "deepseek/deepseek-v4-flash",
  "deepseek/deepseek-v4-flash-vision-exp",
  "deepseek/deepseek-v4-flash-fast",
  "deepseek/deepseek-v4.1-flash",
  "deepseek/deepseek-v4.1-flash-fast",
  "deepseek/deepseek-v4.1-flash-ultrafast",
  "ox-alpha-free",
]);

/**
 * Models that internally reason even though they do not need the
 * reasoning_content workaround (e.g. Responses API models).  They still
 * consume part of the output budget on reasoning, so they get the same
 * minimum output budget floor as workaround models.
 */
const THINKING_MODEL_STATIC_SET = new Set([
  "gpt-5.6-luna",
  "meta/muse-spark-1.2-contributor",
  "meta/muse-spark-1.3-contributor",
]);

/** Models that require the reasoning_content workaround */
export const REASONING_CONTENT_WORKAROUND_MODELS = {
  has(modelId: string): boolean {
    if (REASONING_CONTENT_WORKAROUND_STATIC_SET.has(modelId)) {
      return true;
    }
    const lower = modelId.toLowerCase();
    if (lower.includes("kimi")) {
      return !lower.includes("k2.5");
    }
    if (lower.includes("deepseek")) {
      const match = lower.match(/deepseek-v(\d+)/);
      if (match) {
        const version = parseInt(match[1], 10);
        return version >= 4;
      }
      return lower.includes("-r1") || lower.includes("-r2");
    }
    return false;
  },
};

/** Models with internal reasoning that need a minimum output budget */
export const THINKING_MODELS = {
  has(modelId: string): boolean {
    return (
      THINKING_MODEL_STATIC_SET.has(modelId) || REASONING_CONTENT_WORKAROUND_MODELS.has(modelId)
    );
  },
};

export const REASONING_EFFORT_ORDER: readonly ReasoningEffort[] = [
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
];

const OFFICIAL_MODELS: Array<[string, string, number]> = [
  ["gpt-6-astra", "GPT-6 Astra", 1050000],
  ["gpt-6-sol", "GPT-6 Sol", 1050000],
  ["gpt-6-luna", "GPT-6 Luna", 1050000],
  ["gpt-5.6-luna", "GPT-5.6 Luna", 1050000],
  ["gpt-5.6-sol", "GPT-5.6 Sol", 1050000],
  ["google/gemini-4-neon", "Gemini 4 Neon", 1000000],
  ["google/gemini-4-carbon", "Gemini 4 Carbon", 1000000],
  ["google/gemini-4-argon", "Gemini 4 Argon", 1000000],
  ["google/gemini-3.8-flash", "Gemini 3.8 Flash", 1000000],
  ["google/gemini-3.7-flash", "Gemini 3.7 Flash", 1048576],
  ["xai/grok-4.6", "Grok 4.6", 500000],
  ["xai/grok-4.7", "Grok 4.7", 500000],
  ["deepseek/deepseek-v4-pro", "DeepSeek V4 Pro (latest)", 1000000],
  ["deepseek/deepseek-v4-flash", "DeepSeek V4 Flash (latest)", 1000000],
  ["deepseek/deepseek-v4-flash-fast", "DeepSeek V4 Flash Fast", 1000000],
  ["deepseek/deepseek-v4.1-flash", "DeepSeek V4.1 Flash (latest)", 1000000],
  ["deepseek/deepseek-v4.1-flash-fast", "DeepSeek V4.1 Flash Fast (latest)", 1000000],
  ["deepseek/deepseek-v4.1-flash-ultrafast", "DeepSeek V4.1 Flash Ultrafast", 1048576],
  ["inclusionai/ling-3.1-flash", "Ling 3.1 Flash", 262144],
  ["moonshotai/Kimi-K3.1-Pro", "Kimi K3.1 Pro", 1048576],
  ["moonshotai/Kimi-K3", "Kimi K3", 1000000],
  ["moonshotai/Kimi-K2.7-Code", "Kimi K2.7 Code", 256000],
  ["Qwen/Qwen4-Max", "Qwen 4 Max", 1000000],
  ["Qwen/Qwen3.8-Max", "Qwen 3.8 Max", 1000000],
  ["Qwen/Qwen3.8-Max-0902", "Qwen 3.8 Max 0902", 1000000],
  ["Qwen/Qwen3.8-Flash", "Qwen 3.8 Flash", 1000000],
  ["Qwen/Qwen3.8-27B", "Qwen 3.8 27B", 262144],
  ["Qwen/Qwen3.8-Omni-Flash", "Qwen 3.8 Omni Flash", 1000000],
  ["Qwen/Qwen3.8-Max-Prime", "Qwen 3.8 Max Prime", 1000000],
  ["z-ai/glm-5.3-flash", "GLM-5.3 Flash", 1048576],
  ["z-ai/glm-5.3-flashx", "GLM-5.3 FlashX", 1000000],
  ["zai-org/GLM-5.3", "GLM-5.3", 1000000],
  ["zai-org/GLM-5.4", "GLM-5.4", 1000000],
  ["amazon/ergo-1.0", "Ergo 1.0", 1048576],
  ["minimax/minimax-m4", "MiniMax M4", 1000000],
  ["thinkingmachines/inkling-2-small", "Inkling 2 Small", 1000000],
  ["reflection/beam-contributor:free", "Beam 1.0 Contributor", 1048576],
  ["subquadratic/subq-savant-1.4", "SubQ Savant 1.4", 4194304],
  ["subquadratic/subq-savant-1.4:free", "SubQ Savant 1.4", 4194304],
  ["stealth/crux-alpha:free", "Crux Alpha", 1048576],
  ["minimax/minimax-m3.1-flash", "MiniMax M3.1 Flash", 1000000],
  ["MiniMaxAI/MiniMax-M3", "MiniMax M3", 1000000],
  ["xai/grok-4.5", "Grok 4.5", 500000],
  ["meta/muse-spark-1.3", "Muse Spark 1.3", 1048576],
  ["meta/muse-spark-1.3-contributor", "Muse Spark 1.3 Contributor", 1048576],
  ["meta/muse-spark-1.2", "Muse Spark 1.2", 1048576],
  ["meta/muse-spark-1.2-contributor", "Muse Spark 1.2 Contributor", 1048576],
  ["meta/muse-spark-open", "Muse Spark Open", 1048576],
  ["meta/muse-ember", "Muse Ember", 1048576],
  ["meta/muse-ember-1.1", "Muse Ember 1.1", 1048576],
  ["meta/muse-ember-1.1:free", "Muse Ember 1.1", 1048576],
  ["stepfun/Step-3.7-Flash", "Step 3.7 Flash", 256000],
  ["stepfun/Step-5", "Step 5", 1000000],
  ["tencent/hy4-flash", "Tencent Hy4 Flash", 1024000],
  ["tencent/hy4", "Tencent Hy4", 1024000],
  ["tencent/hy4-preview", "Tencent Hy4 Preview", 1048576],
  ["xiaomi/mimo-v2.6-pro", "MiMo V2.6 Pro", 1048576],
  ["xiaomi/mimo-v2.6-pro-ultraspeed", "MiMo V2.6 Pro UltraSpeed", 1048576],
  ["xiaomi/mimo-v2.6-flash", "MiMo V2.6 Flash", 1048576],
  ["Qwen/Qwen3.7-Flash", "Qwen 3.7 Flash", 1000000],
  ["stepfun/Step-3.5-Flash", "Step 3.5 Flash", 262144],
  ["tencent/hy3-paid", "Tencent Hy3", 262144],
  ["Qwen/Qwen3.7-Plus", "Qwen 3.7 Plus", 1000000],
  ["Qwen/Qwen3.6-Plus", "Qwen 3.6 Plus", 200000],
  ["moonshotai/Kimi-K2.5", "Kimi K2.5", 256000],
  ["nvidia/nemotron-3-ultra-550b-a55b", "Nemotron 3 Ultra", 1000000],
  ["nvidia/nemotron-3.5-super-vl", "Nemotron 3.5 Super VL", 262144],
  ["ornith/ornith-1.5-122b", "Ornith 1.5 122B", 262144],
  ["zai-org/GLM-5", "GLM-5", 200000],
  ["thinkingmachines/inkling", "Inkling", 256000],
  ["Qwen/Qwen3.6-Max-Preview", "Qwen 3.6 Max Preview", 200000],
  ["zai-org/GLM-5.1", "GLM-5.1", 200000],
  ["zai-org/GLM-5.2", "GLM-5.2", 1000000],
  ["moonshotai/Kimi-K2.6", "Kimi K2.6", 256000],
  ["moonshotai/Kimi-K2.7-Code-Highspeed", "Kimi K2.7 Code HighSpeed", 262000],
  ["Qwen/Qwen3.7-Max", "Qwen 3.7 Max", 1000000],
  ["zai-org/GLM-5.2-Fast", "GLM-5.2 Fast", 1000000],
  ["thinkingmachines/inkling-small", "Inkling Small", 1000000],
  ["thinkingmachines/inkling-2-mini", "Inkling 2 Mini", 1048576],
  ["MiniMaxAI/MiniMax-M2.5", "MiniMax M2.5", 200000],
  ["MiniMaxAI/MiniMax-M2.7", "MiniMax M2.7", 200000],
  ["deepseek/deepseek-v4-flash-vision-exp", "DeepSeek V4 Flash Vision (exp)", 1000000],
  ["inclusionai/ling-3.1-flash-1019", "Ling 3.1 Flash 1019", 1000000],
  ["claude-haiku-5-5", "Claude Haiku 5.5", 1000000],
  ["stealth/glyph-cluster:free", "Glyph Cluster", 256000],
  ["recursive/flint-v1.1:free", "Flint 1.1", 262144],
  ["mistral/mistral-large-4", "Mistral Large 4", 524288],
  ["meta/muse-wonder-1.0", "Muse Wonder", 1048576],
  ["claude-fable-5-2", "Claude Fable 5.2", 1000000],
  ["claude-fable-5-1", "Claude Fable 5.1", 1000000],
  ["claude-fable-5", "Claude Fable 5", 1000000],
  ["claude-opus-4-7", "Claude Opus 4.7", 1000000],
  ["google/gemini-3.1-flash-lite", "Gemini 3.1 Flash Lite", 1000000],
  ["google/gemini-3.5-flash", "Gemini 3.5 Flash", 1000000],
  ["google/gemini-3.5-flash-lite", "Gemini 3.5 Flash Lite", 1000000],
  ["gpt-5.3-codex", "GPT-5.3 Codex", 400000],
  ["gpt-5.4", "GPT-5.4", 400000],
  ["gpt-5.4-mini", "GPT-5.4 Mini", 400000],
  ["meta/muse-spark-1.1", "Muse Spark 1.1", 1048576],
  ["claude-sonnet-5", "Claude Sonnet 5", 1000000],
  ["claude-sonnet-4-6", "Claude Sonnet 4.6", 1000000],
  ["claude-sonnet-5-5", "Claude Sonnet 5.5", 1000000],
  ["claude-opus-5", "Claude Opus 5", 1000000],
  ["claude-opus-5-5", "Claude Opus 5.5", 1000000],
  ["claude-opus-4-8", "Claude Opus 4.8", 1000000],
  ["claude-haiku-4-5-20251001", "Claude Haiku 4.5", 200000],
  ["gpt-5.6-terra", "GPT-5.6 Terra", 1050000],
  ["gpt-6.1-sol", "GPT-6.1 Sol", 1050000],
  ["gpt-6.1-terra", "GPT-6.1 Terra", 1050000],
  ["gpt-6.2-astra", "GPT-6.2 Astra", 1050000],
  ["gpt-6.2-sol", "GPT-6.2 Sol", 1050000],
  ["gpt-6.3-astra", "GPT-6.3 Astra", 1050000],
  ["gpt-5.5", "GPT-5.5", 400000],
  ["google/gemini-3.6-flash", "Gemini 3.6 Flash", 1000000],
  ["sakana/fugu-ultra", "Fugu Ultra", 1000000],
  ["meituan/LongCat-2.0", "LongCat 2.0", 1048576],
];

// Synced from dsh-commandcode-goat-provider/src/catalog/data.ts (commandcode.ai/docs via pnpm generate:knowledge) — do not hand-edit modalities/efforts/protocol
const VISION_SET = new Set([
  "gpt-5.6-luna",
  "gpt-5.6-sol",
  "gpt-6-astra",
  "gpt-6-sol",
  "gpt-6-luna",
  "google/gemini-4-neon",
  "google/gemini-4-carbon",
  "google/gemini-4-argon",
  "google/gemini-3.8-flash",
  "google/gemini-3.7-flash",
  "xai/grok-4.6",
  "xai/grok-4.7",
  "deepseek/deepseek-v4.1-flash",
  "moonshotai/Kimi-K3.1-Pro",
  "moonshotai/Kimi-K3",
  "moonshotai/Kimi-K2.7-Code",
  "Qwen/Qwen4-Max",
  "tencent/hy4-flash",
  "tencent/hy4",
  "Qwen/Qwen3.8-Max",
  "Qwen/Qwen3.8-Max-0902",
  "Qwen/Qwen3.8-Flash",
  "Qwen/Qwen3.8-27B",
  "Qwen/Qwen3.8-Omni-Flash",
  "z-ai/glm-5.3-flash",
  "z-ai/glm-5.3-flashx",
  "zai-org/GLM-5.4",
  "minimax/minimax-m4",
  "thinkingmachines/inkling-2-small",
  "subquadratic/subq-savant-1.4",
  "subquadratic/subq-savant-1.4:free",
  "stealth/crux-alpha:free",
  "minimax/minimax-m3.1-flash",
  "MiniMaxAI/MiniMax-M3",
  "xai/grok-4.5",
  "meta/muse-spark-1.3",
  "meta/muse-spark-1.3-contributor",
  "meta/muse-spark-1.2",
  "meta/muse-spark-1.2-contributor",
  "stepfun/Step-3.7-Flash",
  "stepfun/Step-5",
  "Qwen/Qwen3.7-Flash",
  "xiaomi/mimo-v2.6-pro",
  "xiaomi/mimo-v2.6-pro-ultraspeed",
  "xiaomi/mimo-v2.6-flash",
  "Qwen/Qwen3.7-Plus",
  "Qwen/Qwen3.6-Plus",
  "thinkingmachines/inkling",
  "moonshotai/Kimi-K2.6",
  "moonshotai/Kimi-K2.7-Code-Highspeed",
  "Qwen/Qwen3.7-Max",
  "thinkingmachines/inkling-small",
  "thinkingmachines/inkling-2-mini",
  "moonshotai/Kimi-K2.5",
  "MiniMaxAI/MiniMax-M2.5",
  "MiniMaxAI/MiniMax-M2.7",
  "deepseek/deepseek-v4-flash-vision-exp",
  "deepseek/deepseek-v4.1-flash-fast",
  "deepseek/deepseek-v4.1-flash-ultrafast",
  "claude-sonnet-5-5",
  "gpt-6.1-sol",
  "gpt-6.1-terra",
  "gpt-6.2-astra",
  "gpt-6.2-sol",
  "gpt-6.3-astra",
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-fable-5",
  "claude-opus-4-7",
  "google/gemini-3.1-flash-lite",
  "google/gemini-3.5-flash",
  "google/gemini-3.5-flash-lite",
  "gpt-5.3-codex",
  "gpt-5.4",
  "gpt-5.4-mini",
  "meta/muse-spark-1.1",
  "claude-sonnet-5",
  "claude-sonnet-4-6",
  "claude-opus-5",
  "claude-opus-5-5",
  "claude-opus-4-8",
  "claude-haiku-4-5-20251001",
  "gpt-5.6-terra",
  "gpt-5.5",
  "google/gemini-3.6-flash",
  "sakana/fugu-ultra",
  "claude-haiku-5-5",
  "mistral/mistral-large-4",
  "meta/muse-wonder-1.0",
  "Qwen/Qwen3.8-Max-Prime",
  "nvidia/nemotron-3.5-super-vl",
  "meta/muse-spark-open",
  "meta/muse-ember",
  "meta/muse-ember-1.1",
  "meta/muse-ember-1.1:free",
]);
const EFFORTS_MAP = new Map<string, ReasoningEffort[]>([
  ["gpt-5.6-luna", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-5.6-sol", ["low", "medium", "high", "xhigh", "max"]],
  // GPT-6: probed 2026-09-23 — same five-rung gateway enum (minimal -> 400),
  // and effort differentiates on a hard problem (max ~4.5-5x none's rt, t=0).
  ["gpt-6-astra", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-6-sol", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-6-luna", ["low", "medium", "high", "xhigh", "max"]],
  ["google/gemini-4-neon", ["low", "medium", "high", "xhigh"]],
  ["google/gemini-4-carbon", ["low", "medium", "high"]],
  ["google/gemini-4-argon", ["low", "medium", "high"]],
  ["google/gemini-3.8-flash", ["low", "medium", "high"]],
  ["google/gemini-3.7-flash", ["low", "medium", "high"]],
  ["xai/grok-4.6", ["low", "medium", "high", "xhigh"]],
  ["xai/grok-4.7", ["low", "medium", "high", "xhigh"]],
  ["deepseek/deepseek-v4-pro", ["high", "max"]],
  ["deepseek/deepseek-v4-flash", ["high", "max"]],
  ["deepseek/deepseek-v4-flash-fast", ["high", "max"]],
  ["deepseek/deepseek-v4.1-flash", ["low", "high", "max"]],
  ["deepseek/deepseek-v4.1-flash-fast", ["low", "high", "max"]],
  ["deepseek/deepseek-v4.1-flash-ultrafast", ["low", "high", "max"]],
  ["moonshotai/Kimi-K3.1-Pro", ["low", "high", "max"]],
  ["moonshotai/Kimi-K3", ["low", "high", "max"]],
  ["moonshotai/Kimi-K2.7-Code", ["low", "high", "xhigh"]],
  ["moonshotai/Kimi-K2.6", ["low", "high", "xhigh"]],
  ["moonshotai/Kimi-K2.7-Code-Highspeed", ["low", "high", "xhigh"]],
  ["Qwen/Qwen4-Max", ["low", "high", "xhigh"]],
  ["Qwen/Qwen3.8-Max", ["low", "medium", "high", "xhigh"]],
  ["Qwen/Qwen3.8-Max-0902", ["low", "medium", "high", "xhigh"]],
  ["Qwen/Qwen3.8-Flash", ["low", "medium", "high", "xhigh"]],
  ["Qwen/Qwen3.8-27B", ["low", "medium", "high", "xhigh"]],
  ["Qwen/Qwen3.8-Omni-Flash", ["low", "medium", "high", "xhigh"]],
  ["Qwen/Qwen3.7-Flash", ["low", "medium", "high"]],
  ["Qwen/Qwen3.7-Plus", ["low", "medium", "high"]],
  ["Qwen/Qwen3.6-Plus", ["low", "medium", "high"]],
  ["Qwen/Qwen3.7-Max", ["low", "medium", "high"]],
  ["Qwen/Qwen3.6-Max-Preview", ["low", "medium", "high"]],
  ["minimax/minimax-m3.1-flash", ["low", "medium", "high", "xhigh", "max"]],
  ["MiniMaxAI/MiniMax-M3", ["low", "medium", "high"]],
  ["MiniMaxAI/MiniMax-M2.5", ["low", "medium", "high"]],
  ["MiniMaxAI/MiniMax-M2.7", ["low", "medium", "high"]],
  ["stepfun/Step-3.7-Flash", ["low", "medium", "high"]],
  ["stepfun/Step-3.5-Flash", ["low", "medium", "high"]],
  ["stepfun/Step-5", ["low", "medium", "high"]],
  ["tencent/hy4-flash", ["low", "high"]],
  ["tencent/hy4", ["low", "high"]],
  ["tencent/hy4-preview", ["low", "high"]],
  ["tencent/hy3-paid", ["low", "high"]],
  ["xiaomi/mimo-v2.6-flash", ["low", "medium", "high"]],
  ["xiaomi/mimo-v2.6-pro", ["low", "medium", "high"]],
  ["xiaomi/mimo-v2.6-pro-ultraspeed", ["low", "medium", "high"]],
  ["meituan/LongCat-2.0", ["low", "medium", "high"]],
  ["thinkingmachines/inkling", ["low", "medium", "high", "max"]],
  ["thinkingmachines/inkling-small", ["low", "medium", "high", "max"]],
  ["thinkingmachines/inkling-2-mini", ["low", "medium", "high", "max"]],
  ["thinkingmachines/inkling-2-small", ["low", "medium", "high", "max"]],
  ["minimax/minimax-m4", ["low", "medium", "high", "xhigh", "max"]],
  ["reflection/beam-contributor:free", ["low", "medium", "high", "xhigh", "max"]],
  ["subquadratic/subq-savant-1.4", ["low", "high", "max"]],
  ["subquadratic/subq-savant-1.4:free", ["low", "high", "max"]],
  ["nvidia/nemotron-3-ultra-550b-a55b", ["medium", "high"]],
  ["zai-org/GLM-5.2-Fast", ["high", "max"]],
  ["deepseek/deepseek-v4-flash-vision-exp", ["low", "high", "max"]],
  ["gpt-6.1-sol", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-6.1-terra", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-6.2-astra", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-6.2-sol", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-6.3-astra", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-sonnet-5-5", ["low", "medium", "high", "xhigh", "max"]],
  ["z-ai/glm-5.3-flash", ["low", "high", "max"]],
  ["z-ai/glm-5.3-flashx", ["low", "high", "max"]],
  ["zai-org/GLM-5.3", ["low", "high", "max"]],
  ["zai-org/GLM-5.4", ["low", "high", "max"]],
  ["xai/grok-4.5", ["low", "medium", "high", "xhigh"]],
  ["zai-org/GLM-5.2", ["high", "max"]],
  ["deepseek/deepseek-v4-flash-vision-exp", ["low", "high", "max"]],
  ["claude-fable-5-2", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-fable-5-1", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-fable-5", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-opus-4-7", ["low", "medium", "high", "xhigh", "max"]],
  ["google/gemini-3.1-flash-lite", ["low", "medium", "high"]],
  ["google/gemini-3.5-flash", ["low", "medium", "high"]],
  ["google/gemini-3.5-flash-lite", ["low", "medium", "high"]],
  ["gpt-5.3-codex", ["low", "medium", "high", "xhigh"]],
  ["gpt-5.4", ["low", "medium", "high", "xhigh"]],
  ["gpt-5.4-mini", ["low", "medium", "high", "xhigh"]],
  ["claude-sonnet-5", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-sonnet-4-6", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-opus-5", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-opus-5-5", ["low", "medium", "high", "xhigh", "max"]],
  ["claude-opus-4-8", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-5.6-terra", ["low", "medium", "high", "xhigh", "max"]],
  ["gpt-5.5", ["low", "medium", "high", "xhigh"]],
  ["google/gemini-3.6-flash", ["low", "medium", "high"]],
  ["sakana/fugu-ultra", ["high", "xhigh", "max"]],
  // Muse Spark: probed 2026-09-23 on /provider/v1/chat/completions (listed rungs
  // -> 200 with differentiated reasoning_tokens; minimal/ultra/none -> 400).
  // Contributor tier drops `max`: dev.meta.ai/docs/reasoning limits it to
  // standard-tier muse-spark-1.3, and probing confirms contributor max is
  // indistinguishable from xhigh (t=0, 4 pairs: mean rt 1071 vs 1086).
  ["meta/muse-spark-1.1", ["low", "medium", "high", "xhigh", "max"]],
  ["meta/muse-spark-1.2", ["low", "medium", "high", "xhigh", "max"]],
  ["meta/muse-spark-1.2-contributor", ["low", "medium", "high", "xhigh"]],
  ["meta/muse-spark-1.3", ["low", "medium", "high", "xhigh", "max"]],
  ["meta/muse-spark-1.3-contributor", ["low", "medium", "high", "xhigh"]],
  ["claude-haiku-5-5", ["low", "medium", "high", "xhigh", "max"]],
  ["stealth/glyph-cluster:free", ["low", "medium", "high", "xhigh"]],
  ["stealth/crux-alpha:free", ["high"]],
  ["mistral/mistral-large-4", ["high"]],
  ["meta/muse-wonder-1.0", ["low", "medium", "high", "xhigh", "max"]],
  ["inclusionai/ling-3.1-flash", ["low", "medium", "high"]],
  ["Qwen/Qwen3.8-Max-Prime", ["low", "medium", "high", "xhigh"]],
  ["nvidia/nemotron-3.5-super-vl", ["low", "medium", "high"]],
  ["meta/muse-spark-open", ["low", "medium", "high", "xhigh"]],
  ["meta/muse-ember", ["low", "medium", "high", "xhigh", "max"]],
  ["meta/muse-ember-1.1", ["low", "medium", "high", "xhigh", "max"]],
  ["meta/muse-ember-1.1:free", ["low", "medium", "high", "xhigh", "max"]],
  ["inclusionai/ling-3.1-flash-1019", ["low", "medium", "high"]],
  ["ornith/ornith-1.5-122b", ["low", "medium", "high", "xhigh", "max"]],
]);
const PROTOCOL_MAP = new Map<string, "openai" | "anthropic">([
  ["gpt-5.6-luna", "openai"],
  ["gpt-5.6-sol", "openai"],
  ["gpt-6-astra", "openai"],
  ["gpt-6-sol", "openai"],
  ["gpt-6-luna", "openai"],
  ["google/gemini-4-neon", "openai"],
  ["google/gemini-4-carbon", "openai"],
  ["google/gemini-4-argon", "openai"],
  ["google/gemini-3.8-flash", "openai"],
  ["google/gemini-3.7-flash", "openai"],
  ["xai/grok-4.6", "openai"],
  ["xai/grok-4.7", "openai"],
  ["deepseek/deepseek-v4-pro", "openai"],
  ["deepseek/deepseek-v4-flash", "openai"],
  ["deepseek/deepseek-v4-flash-fast", "openai"],
  ["deepseek/deepseek-v4.1-flash", "openai"],
  ["moonshotai/Kimi-K3.1-Pro", "openai"],
  ["moonshotai/Kimi-K3", "openai"],
  ["moonshotai/Kimi-K2.7-Code", "openai"],
  ["Qwen/Qwen4-Max", "openai"],
  ["Qwen/Qwen3.8-Max", "openai"],
  ["Qwen/Qwen3.8-Max-0902", "openai"],
  ["Qwen/Qwen3.8-Flash", "openai"],
  ["Qwen/Qwen3.8-27B", "openai"],
  ["Qwen/Qwen3.8-Omni-Flash", "openai"],
  ["z-ai/glm-5.3-flash", "openai"],
  ["z-ai/glm-5.3-flashx", "openai"],
  ["zai-org/GLM-5.3", "openai"],
  ["zai-org/GLM-5.4", "openai"],
  ["amazon/ergo-1.0", "openai"],
  ["minimax/minimax-m4", "openai"],
  ["thinkingmachines/inkling-2-small", "openai"],
  ["reflection/beam-contributor:free", "openai"],
  ["subquadratic/subq-savant-1.4", "openai"],
  ["subquadratic/subq-savant-1.4:free", "openai"],
  ["stealth/crux-alpha:free", "openai"],
  ["minimax/minimax-m3.1-flash", "openai"],
  ["MiniMaxAI/MiniMax-M3", "openai"],
  ["xai/grok-4.5", "openai"],
  ["meta/muse-spark-1.3", "openai"],
  ["meta/muse-spark-1.3-contributor", "openai"],
  ["meta/muse-spark-1.2", "openai"],
  ["meta/muse-spark-1.2-contributor", "openai"],
  ["stepfun/Step-3.7-Flash", "openai"],
  ["stepfun/Step-5", "openai"],
  ["tencent/hy4-flash", "openai"],
  ["tencent/hy4", "openai"],
  ["tencent/hy4-preview", "openai"],
  ["xiaomi/mimo-v2.6-pro", "openai"],
  ["xiaomi/mimo-v2.6-pro-ultraspeed", "openai"],
  ["xiaomi/mimo-v2.6-flash", "openai"],
  ["Qwen/Qwen3.7-Flash", "openai"],
  ["stepfun/Step-3.5-Flash", "openai"],
  ["tencent/hy3-paid", "openai"],
  ["Qwen/Qwen3.7-Plus", "openai"],
  ["Qwen/Qwen3.6-Plus", "openai"],
  ["moonshotai/Kimi-K2.5", "openai"],
  ["nvidia/nemotron-3-ultra-550b-a55b", "openai"],
  ["zai-org/GLM-5", "openai"],
  ["thinkingmachines/inkling", "openai"],
  ["Qwen/Qwen3.6-Max-Preview", "openai"],
  ["zai-org/GLM-5.1", "openai"],
  ["zai-org/GLM-5.2", "openai"],
  ["moonshotai/Kimi-K2.6", "openai"],
  ["moonshotai/Kimi-K2.7-Code-Highspeed", "openai"],
  ["Qwen/Qwen3.7-Max", "openai"],
  ["zai-org/GLM-5.2-Fast", "openai"],
  ["thinkingmachines/inkling-small", "openai"],
  ["thinkingmachines/inkling-2-mini", "openai"],
  ["MiniMaxAI/MiniMax-M2.5", "openai"],
  ["MiniMaxAI/MiniMax-M2.7", "openai"],
  ["deepseek/deepseek-v4-flash-vision-exp", "openai"],
  ["deepseek/deepseek-v4.1-flash-fast", "openai"],
  ["deepseek/deepseek-v4.1-flash-ultrafast", "openai"],
  ["claude-sonnet-5-5", "anthropic"],
  ["gpt-6.1-sol", "openai"],
  ["gpt-6.1-terra", "openai"],
  ["gpt-6.2-astra", "openai"],
  ["gpt-6.2-sol", "openai"],
  ["gpt-6.3-astra", "openai"],
  ["claude-fable-5-2", "anthropic"],
  ["claude-fable-5-1", "anthropic"],
  ["claude-fable-5", "anthropic"],
  ["claude-opus-4-7", "anthropic"],
  ["google/gemini-3.1-flash-lite", "openai"],
  ["google/gemini-3.5-flash", "openai"],
  ["google/gemini-3.5-flash-lite", "openai"],
  ["gpt-5.3-codex", "openai"],
  ["gpt-5.4", "openai"],
  ["gpt-5.4-mini", "openai"],
  ["meta/muse-spark-1.1", "openai"],
  ["claude-sonnet-5", "anthropic"],
  ["claude-sonnet-4-6", "anthropic"],
  ["claude-opus-5", "anthropic"],
  ["claude-opus-5-5", "anthropic"],
  ["claude-opus-4-8", "anthropic"],
  ["claude-haiku-4-5-20251001", "anthropic"],
  ["gpt-5.6-terra", "openai"],
  ["gpt-5.5", "openai"],
  ["google/gemini-3.6-flash", "openai"],
  ["sakana/fugu-ultra", "openai"],
  ["meituan/LongCat-2.0", "openai"],
  ["inclusionai/ling-3.1-flash", "openai"],
  ["inclusionai/ling-3.1-flash-1019", "openai"],
  ["claude-haiku-5-5", "anthropic"],
  ["stealth/glyph-cluster:free", "openai"],
  ["recursive/flint-v1.1:free", "openai"],
  ["mistral/mistral-large-4", "openai"],
  ["meta/muse-wonder-1.0", "openai"],
  ["Qwen/Qwen3.8-Max-Prime", "openai"],
  ["nvidia/nemotron-3.5-super-vl", "openai"],
  ["meta/muse-spark-open", "openai"],
  ["meta/muse-ember", "openai"],
  ["meta/muse-ember-1.1", "openai"],
  ["meta/muse-ember-1.1:free", "openai"],
  ["ornith/ornith-1.5-122b", "openai"],
]);
const vision = (id: string) => VISION_SET.has(id);
const thinking = (id: string) => EFFORTS_MAP.has(id);
const efforts = (id: string): ReasoningEffort[] | undefined => EFFORTS_MAP.get(id);
const protocolFor = (id: string): "openai" | "anthropic" => PROTOCOL_MAP.get(id) ?? "openai";
const staticInfo = new Map(
  OFFICIAL_MODELS.map(
    ([id, name, contextWindow]) =>
      [
        id,
        {
          id,
          name,
          displayName: name,
          contextWindow,
          maxOutput: /claude|Qwen|Kimi|gemini/i.test(id) ? 65536 : 131072,
          supportsTools: true,
          supportsVision: vision(id),
          apiFormat: protocolFor(id),
          fixedTemperature: /Qwen/i.test(id) ? 0.55 : /Kimi/i.test(id) ? 1 : undefined,
          fixedTopP: /Qwen/i.test(id) ? 1 : /Kimi-K2.5/i.test(id) ? 0.95 : undefined,
          supportsThinking: thinking(id),
          supportedReasoningEfforts: efforts(id),
          isUserSelectable: true,
        },
      ] satisfies [string, CommandCodeModelInfo],
  ),
);

export const FALLBACK_MODELS: CommandCodeModelInfo[] = [...staticInfo.values()];

export function inferModelInfo(model: CommandCodeApiModel | string): CommandCodeModelInfo {
  const apiModel: CommandCodeApiModel = typeof model === "string" ? { id: model } : model;
  if (!apiModel.id) throw new Error("model id must be non-empty");
  const known = staticInfo.get(apiModel.id);
  if (!known)
    return {
      id: apiModel.id,
      name: apiModel.name || apiModel.id,
      displayName: apiModel.name || apiModel.id,
      contextWindow:
        apiModel.context_length && apiModel.context_length > 0 ? apiModel.context_length : 262144,
      maxOutput: 65536,
      supportsTools: false,
      supportsVision: false,
      supportsThinking: false,
      isUserSelectable: false,
    };
  return {
    ...known,
    name: apiModel.name || known.name,
    displayName: apiModel.name || known.displayName,
    contextWindow:
      apiModel.context_length && apiModel.context_length > 0
        ? apiModel.context_length
        : known.contextWindow,
  };
}
