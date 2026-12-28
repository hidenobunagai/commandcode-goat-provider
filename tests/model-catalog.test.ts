import { inferModelInfo, REASONING_EFFORT_ORDER, FALLBACK_MODELS } from "../src/types";

test("maps a known Claude model to Anthropic and preserves API metadata", () => {
  const info = inferModelInfo({
    id: "claude-sonnet-4-6",
    name: "Claude Sonnet 4.6",
    context_length: 1_000_000,
  });

  expect(info.apiFormat).toBe("anthropic");
  expect(info.displayName).toBe("Claude Sonnet 4.6");
  expect(info.contextWindow).toBe(1_000_000);
});

test("maps a known namespaced model without changing its case", () => {
  const info = inferModelInfo({
    id: "Qwen/Qwen3.8-27B",
    name: "Qwen 3.8 27B",
    context_length: 262_144,
  });

  expect(info.id).toBe("Qwen/Qwen3.8-27B");
  expect(info.apiFormat).toBe("openai");
  expect(info.supportsVision).toBe(true);
});

test("includes DeepSeek V4 Flash Fast as a selectable OpenAI model with reasoning", () => {
  const info = inferModelInfo({
    id: "deepseek/deepseek-v4-flash-fast",
    name: "DeepSeek V4 Flash Fast",
    context_length: 1_000_000,
  });

  expect(info.id).toBe("deepseek/deepseek-v4-flash-fast");
  expect(info.displayName).toBe("DeepSeek V4 Flash Fast");
  expect(info.apiFormat).toBe("openai");
  expect(info.contextWindow).toBe(1_000_000);
  expect(info.supportsThinking).toBe(true);
  expect(info.supportedReasoningEfforts).toEqual(["high", "max"]);
  expect(info.supportsVision).toBe(false);
  expect(info.isUserSelectable).toBe(true);
});

test("includes DeepSeek V4.1 Flash as a selectable OpenAI model with reasoning and vision", () => {
  const info = inferModelInfo({
    id: "deepseek/deepseek-v4.1-flash",
    name: "DeepSeek V4.1 Flash",
    context_length: 1_000_000,
  });

  expect(info.id).toBe("deepseek/deepseek-v4.1-flash");
  expect(info.displayName).toBe("DeepSeek V4.1 Flash");
  expect(info.apiFormat).toBe("openai");
  expect(info.contextWindow).toBe(1_000_000);
  expect(info.supportsVision).toBe(true);
  expect(info.supportsThinking).toBe(true);
  expect(info.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  expect(info.isUserSelectable).toBe(true);
});

test("includes the 2026-10-02 new models with curated capabilities", () => {
  // Claude Sonnet 5.5: anthropic protocol, vision on, full five-rung ladder
  // (pi-ai anthropic explicit low..max; GOAT tier on commandcode.ai).
  const sonnet = inferModelInfo({
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    context_length: 1_000_000,
  });
  expect(sonnet.apiFormat).toBe("anthropic");
  expect(sonnet.supportsVision).toBe(true);
  expect(sonnet.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);

  // GPT-6.1 Sol: five-rung ladder, probed 2026-10-02 (thinks by default,
  // off rejected 400).
  const sol = inferModelInfo({
    id: "gpt-6.1-sol",
    name: "GPT-6.1 Sol",
    context_length: 1_050_000,
  });
  expect(sol.apiFormat).toBe("openai");
  expect(sol.supportsVision).toBe(true);
  expect(sol.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);

  // GPT-6.1 Terra: same five-rung ladder, probed 2026-10-28 (thinks by default,
  // off rejected 400).
  const terra = inferModelInfo({
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    context_length: 1_050_000,
  });
  expect(terra.apiFormat).toBe("openai");
  expect(terra.supportsVision).toBe(true);
  expect(terra.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);

  // GPT-6.2 Astra / Sol: OpenAI rejects effort none; low..max per vendor-derived sources.
  for (const [id, name] of [
    ["gpt-6.2-astra", "GPT-6.2 Astra"],
    ["gpt-6.2-sol", "GPT-6.2 Sol"],
  ]) {
    const gpt62 = inferModelInfo({ id, name, context_length: 1_050_000 });
    expect(gpt62.apiFormat).toBe("openai");
    expect(gpt62.supportsVision).toBe(true);
    expect(gpt62.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  }

  // DeepSeek V4.1 Flash Fast: vendor low/high/max ladder, vision on.
  const fast = inferModelInfo({
    id: "deepseek/deepseek-v4.1-flash-fast",
    name: "DeepSeek V4.1 Flash Fast (latest)",
    context_length: 1_000_000,
  });
  expect(fast.supportsVision).toBe(true);
  expect(fast.supportedReasoningEfforts).toEqual(["low", "high", "max"]);

  // DeepSeek V4.1 Flash Ultrafast: same vendor low/high/max ladder, vision on.
  const ultrafast = inferModelInfo({
    id: "deepseek/deepseek-v4.1-flash-ultrafast",
    name: "DeepSeek V4.1 Flash Ultrafast",
    context_length: 1_048_576,
  });
  expect(ultrafast.apiFormat).toBe("openai");
  expect(ultrafast.supportsVision).toBe(true);
  expect(ultrafast.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  expect(ultrafast.isUserSelectable).toBe(true);

  // Ling 3.1 Flash: text-only, low/medium/high effort ladder — Reasons badge
  // on commandcode.ai, probe confirmed thinking by default, off rejected.
  const ling = inferModelInfo({
    id: "inclusionai/ling-3.1-flash",
    name: "Ling 3.1 Flash",
    context_length: 262_144,
  });
  expect(ling.apiFormat).toBe("openai");
  expect(ling.supportsVision).toBe(false);
  expect(ling.supportsThinking).toBe(true);
  expect(ling.supportedReasoningEfforts).toEqual(["low", "medium", "high"]);
  expect(ling.isUserSelectable).toBe(true);
});

test("applies the researched 2026-10-02 effort ladders", () => {
  // DeepSeek vendor docs: low/high/max (low aliases the default high on V4).
  const v4 = inferModelInfo({
    id: "deepseek/deepseek-v4-flash",
    name: "DeepSeek V4 Flash (latest)",
    context_length: 1_000_000,
  });
  expect(v4.supportedReasoningEfforts).toEqual(["high", "max"]);

  // Kimi K3.2 Flash: vendor low/medium/high/xhigh/max; Kimi K3 / K3.1 Pro: vendor low/high/max; Kimi K2.7-Code: low/high/xhigh
  // (medium rejected 400 by the Moonshot route, max rejected on the base id).
  const k31 = inferModelInfo({
    id: "moonshotai/Kimi-K3.1-Pro",
    name: "K",
    context_length: 1_048_576,
  });
  expect(k31.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  expect(k31.supportsVision).toBe(true);
  const k32 = inferModelInfo({
    id: "moonshotai/Kimi-K3.2-Flash",
    name: "K",
    context_length: 1_048_576,
  });
  expect(k32.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(k32.supportsVision).toBe(true);
  const k3 = inferModelInfo({ id: "moonshotai/Kimi-K3", name: "K", context_length: 1_000_000 });
  expect(k3.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  const k27 = inferModelInfo({
    id: "moonshotai/Kimi-K2.7-Code",
    name: "K",
    context_length: 256_000,
  });
  expect(k27.supportedReasoningEfforts).toEqual(["low", "high", "xhigh"]);

  // Qwen3.8 family: high rung restored (low,medium,high,xhigh).
  const qwen = inferModelInfo({
    id: "Qwen/Qwen3.8-Max-0902",
    name: "Q",
    context_length: 1_000_000,
  });
  expect(qwen.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);

  // Grok 4.5: vendor low..xhigh ladder (explicit pi-ai xai:grok-4.5).
  const grok = inferModelInfo({
    id: "xai/grok-4.5",
    name: "Grok 4.5",
    context_length: 500_000,
  });
  expect(grok.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);
  expect(grok.supportsVision).toBe(true);

  // Fugu Ultra gains max; GPT-5.4 Mini gains xhigh.
  const fugu = inferModelInfo({ id: "sakana/fugu-ultra", name: "F", context_length: 1_000_000 });
  expect(fugu.supportedReasoningEfforts).toEqual(["high", "xhigh", "max"]);
  const mini = inferModelInfo({ id: "gpt-5.4-mini", name: "G", context_length: 400_000 });
  expect(mini.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);
});

test("marks an unknown model display-only and disables capabilities", () => {
  const info = inferModelInfo({
    id: "new-provider/new-model",
    name: "New Model",
    context_length: 131072,
  });

  expect(info.contextWindow).toBe(131072);
  expect(info.maxOutput).toBe(65_536);
  expect(info.supportsTools).toBe(false);
  expect(info.supportsVision).toBe(false);
  expect(info.supportsThinking).toBe(false);
  expect(info.apiFormat).toBeUndefined();
  expect(info.isUserSelectable).toBe(false);
});

test("rejects an invalid model id", () => {
  expect(() => inferModelInfo({ id: "" })).toThrow("non-empty");
});

test("orders reasoning efforts from least to most intensive", () => {
  expect(REASONING_EFFORT_ORDER).toEqual(["minimal", "low", "medium", "high", "xhigh", "max"]);
});

test("provides every official catalog model as a selectable fallback", () => {
  expect(FALLBACK_MODELS.length).toBe(119);
  expect(FALLBACK_MODELS.every((model) => model.isUserSelectable)).toBe(true);
});

test("offers the effort picker for Muse Spark with the probed gateway ladder", () => {
  // Probed 2026-09-23 on /provider/v1/chat/completions: listed rungs all 200
  // with differentiated reasoning_tokens; minimal/ultra/none rejected 400.
  // The contributor-tier ids (1.2 / 1.3) were removed from the live API on 2026-12-18.
  for (const id of ["meta/muse-spark-1.3-contributor", "meta/muse-spark-1.2-contributor"]) {
    expect(FALLBACK_MODELS.some((model) => model.id === id)).toBe(false);
  }
  for (const id of ["meta/muse-spark-1.3", "meta/muse-spark-1.1"]) {
    const info = inferModelInfo({ id, name: id, context_length: 1_048_576 });
    expect(info.supportsThinking).toBe(true);
    expect(info.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  }
});

test("includes the 2026-10-10 new models with curated capabilities", () => {
  // Claude Haiku 5.5: anthropic protocol, vision on, full five-rung ladder
  const haiku = inferModelInfo({
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    context_length: 1_000_000,
  });
  expect(haiku.apiFormat).toBe("anthropic");
  expect(haiku.supportsVision).toBe(true);
  expect(haiku.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);

  // Glyph Cluster (free): openai protocol, text-only (vision off), low..xhigh
  const glyph = inferModelInfo({
    id: "stealth/glyph-cluster:free",
    name: "Glyph Cluster",
    context_length: 256_000,
  });
  expect(glyph.apiFormat).toBe("openai");
  expect(glyph.supportsVision).toBe(false);
  expect(glyph.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);

  // Mistral Large 4: openai protocol, vision on, high effort only
  const mistral = inferModelInfo({
    id: "mistral/mistral-large-4",
    name: "Mistral Large 4",
    context_length: 524_288,
  });
  expect(mistral.apiFormat).toBe("openai");
  expect(mistral.supportsVision).toBe(true);
  expect(mistral.supportedReasoningEfforts).toEqual(["high"]);

  // Mistral 5 Flash / Nano (2026-12-17): openai protocol, vision on, low/high/max ladder
  for (const [id, name] of [
    ["mistral/mistral-5-flash", "Mistral 5 Flash"],
    ["mistral/mistral-5-nano", "Mistral 5 Nano"],
  ]) {
    const m5 = inferModelInfo({ id, name, context_length: 1_048_576 });
    expect(m5.apiFormat).toBe("openai");
    expect(m5.supportsVision).toBe(true);
    expect(m5.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  }
});

test("includes the 2026-10-12 new models with curated capabilities", () => {
  // Muse Wonder: openai protocol, vision on, full five-rung ladder (probed live: thinks by default, off rejected)
  const wonder = inferModelInfo({
    id: "meta/muse-wonder-1.0",
    name: "Muse Wonder",
    context_length: 1_048_576,
  });
  expect(wonder.apiFormat).toBe("openai");
  expect(wonder.supportsVision).toBe(true);
  expect(wonder.supportsThinking).toBe(true);
  expect(wonder.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(wonder.contextWindow).toBe(1_048_576);
  expect(wonder.maxOutput).toBe(131_072);
});

test("includes the 2026-10-13 new models with curated capabilities", () => {
  // Gemini 4 Argon: openai protocol, vision on, low..high ladder (probed live: thinks by default, off rejected)
  const argon = inferModelInfo({
    id: "google/gemini-4-argon",
    name: "Gemini 4 Argon",
    context_length: 1_000_000,
  });
  expect(argon.apiFormat).toBe("openai");
  expect(argon.supportsVision).toBe(true);
  expect(argon.supportsThinking).toBe(true);
  expect(argon.supportedReasoningEfforts).toEqual(["low", "medium", "high"]);
  expect(argon.contextWindow).toBe(1_000_000);
  expect(argon.maxOutput).toBe(65_536);
});

test("includes the 2026-10-15 new models with curated capabilities", () => {
  // Qwen 3.8 Max Prime: openai, vision on, low..xhigh ladder
  const prime = inferModelInfo({
    id: "Qwen/Qwen3.8-Max-Prime",
    name: "Qwen 3.8 Max Prime",
    context_length: 1_000_000,
  });
  expect(prime.apiFormat).toBe("openai");
  expect(prime.supportsVision).toBe(true);
  expect(prime.supportsThinking).toBe(true);
  expect(prime.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);
  expect(prime.contextWindow).toBe(1_000_000);
  expect(prime.maxOutput).toBe(65_536);

  // Nemotron 3.5 Super VL: openai, vision on, low..high ladder
  const vl = inferModelInfo({
    id: "nvidia/nemotron-3.5-super-vl",
    name: "Nemotron 3.5 Super VL",
    context_length: 262_144,
  });
  expect(vl.apiFormat).toBe("openai");
  expect(vl.supportsVision).toBe(true);
  expect(vl.supportsThinking).toBe(true);
  expect(vl.supportedReasoningEfforts).toEqual(["low", "medium", "high"]);
  expect(vl.contextWindow).toBe(262_144);
  expect(vl.maxOutput).toBe(131_072);

  // Muse Spark Open: openai, vision on, low..xhigh ladder
  const muse = inferModelInfo({
    id: "meta/muse-spark-open",
    name: "Muse Spark Open",
    context_length: 1_048_576,
  });
  expect(muse.apiFormat).toBe("openai");
  expect(muse.supportsVision).toBe(true);
  expect(muse.supportsThinking).toBe(true);
  expect(muse.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);
  expect(muse.contextWindow).toBe(1_048_576);
  expect(muse.maxOutput).toBe(131_072);
});

test("includes the 2026-11-10 new models with curated capabilities", () => {
  // Muse Ember: openai protocol, vision on, low..max ladder (Meta docs: minimal..max, none rejected; probed live: thinks by default, off rejected)
  const ember = inferModelInfo({
    id: "meta/muse-ember",
    name: "Muse Ember",
    context_length: 1_048_576,
  });
  expect(ember.apiFormat).toBe("openai");
  expect(ember.supportsVision).toBe(true);
  expect(ember.supportsThinking).toBe(true);
  expect(ember.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(ember.contextWindow).toBe(1_048_576);
  expect(ember.maxOutput).toBe(131_072);
});

test("includes the 2026-11-01 new models with curated capabilities", () => {
  // Ling 3.1 Flash 1019 (dated snapshot; :free promo id replaced 2026-11-03): openai protocol, text-only, same low/medium/high ladder as Ling 3.1 Flash
  const ling1019 = inferModelInfo({
    id: "inclusionai/ling-3.1-flash-1019",
    name: "Ling 3.1 Flash 1019",
    context_length: 1_000_000,
  });
  expect(ling1019.apiFormat).toBe("openai");
  expect(ling1019.supportsVision).toBe(false);
  expect(ling1019.supportsThinking).toBe(true);
  expect(ling1019.supportedReasoningEfforts).toEqual(["low", "medium", "high"]);
  expect(ling1019.contextWindow).toBe(1_000_000);
  expect(ling1019.maxOutput).toBe(131_072);
});

test("includes the 2026-10-20 new models with curated capabilities", () => {
  // MiniMax M3.1 Flash: openai protocol, vision on, low..max ladder
  const m31 = inferModelInfo({
    id: "minimax/minimax-m3.1-flash",
    name: "MiniMax M3.1 Flash",
    context_length: 1_000_000,
  });
  expect(m31.apiFormat).toBe("openai");
  expect(m31.supportsVision).toBe(true);
  expect(m31.supportsThinking).toBe(true);
  expect(m31.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(m31.contextWindow).toBe(1_000_000);
  expect(m31.maxOutput).toBe(131_072);
});

test("includes the 2026-10-21 new models with curated capabilities", () => {
  // Ornith 1.5 122B: openai protocol, text-only (vision off), low..max ladder
  const ornith = inferModelInfo({
    id: "ornith/ornith-1.5-122b",
    name: "Ornith 1.5 122B",
    context_length: 262_144,
  });
  expect(ornith.apiFormat).toBe("openai");
  expect(ornith.supportsVision).toBe(false);
  expect(ornith.supportsThinking).toBe(true);
  expect(ornith.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(ornith.contextWindow).toBe(262_144);
  expect(ornith.maxOutput).toBe(131_072);
});

test("includes the 2026-11-11 new models with curated capabilities", () => {
  // Claude Fable 5.2: anthropic protocol, vision on, low..max ladder (Anthropic: adaptive thinking always on, effort low..max)
  const fable = inferModelInfo({
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    context_length: 1_000_000,
  });
  expect(fable.apiFormat).toBe("anthropic");
  expect(fable.supportsVision).toBe(true);
  expect(fable.supportsThinking).toBe(true);
  expect(fable.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(fable.contextWindow).toBe(1_000_000);
  expect(fable.maxOutput).toBe(65_536);
});

test("includes the 2026-11-12 new models with curated capabilities", () => {
  // Gemini 4 Carbon: openai protocol, vision on, low..high ladder (Google: thinking_level LOW/MEDIUM (default)/HIGH)
  const carbon = inferModelInfo({
    id: "google/gemini-4-carbon",
    name: "Gemini 4 Carbon",
    context_length: 1_000_000,
  });
  expect(carbon.apiFormat).toBe("openai");
  expect(carbon.supportsVision).toBe(true);
  expect(carbon.supportsThinking).toBe(true);
  expect(carbon.supportedReasoningEfforts).toEqual(["low", "medium", "high"]);
  expect(carbon.contextWindow).toBe(1_000_000);
  expect(carbon.maxOutput).toBe(65_536);
});

test("includes the 2026-11-17 new models with curated capabilities", () => {
  // Qwen 4 Max: Alibaba documents reasoning_effort low / high / xhigh (default high), image input
  const qwen4Max = inferModelInfo({
    id: "Qwen/Qwen4-Max",
    name: "Qwen 4 Max",
    context_length: 1_000_000,
  });
  expect(qwen4Max.apiFormat).toBe("openai");
  expect(qwen4Max.supportsVision).toBe(true);
  expect(qwen4Max.supportsThinking).toBe(true);
  expect(qwen4Max.supportedReasoningEfforts).toEqual(["low", "high", "xhigh"]);
  expect(qwen4Max.contextWindow).toBe(1_000_000);
  expect(qwen4Max.maxOutput).toBe(65_536);

  // Tencent Hy4 Flash: Hy4 family ladder (low / high), image input
  const hy4Flash = inferModelInfo({
    id: "tencent/hy4-flash",
    name: "Tencent Hy4 Flash",
    context_length: 1_024_000,
  });
  expect(hy4Flash.apiFormat).toBe("openai");
  expect(hy4Flash.supportsVision).toBe(true);
  expect(hy4Flash.supportsThinking).toBe(true);
  expect(hy4Flash.supportedReasoningEfforts).toEqual(["low", "high"]);
  expect(hy4Flash.contextWindow).toBe(1_024_000);
});

test("includes the 2026-11-18 new models with curated capabilities", () => {
  // Tencent Hy4: vision is new in the full release; OpenRouter documents low / high efforts
  const hy4 = inferModelInfo({
    id: "tencent/hy4",
    name: "Tencent Hy4",
    context_length: 1_024_000,
  });
  expect(hy4.apiFormat).toBe("openai");
  expect(hy4.supportsVision).toBe(true);
  expect(hy4.supportsThinking).toBe(true);
  expect(hy4.supportedReasoningEfforts).toEqual(["low", "high"]);
  expect(hy4.contextWindow).toBe(1_024_000);
  expect(hy4.maxOutput).toBe(131_072);

  // Flint 1.1 (replaces Flint 1.0): reasons on every request but exposes no effort control, text-only
  const flint = inferModelInfo({
    id: "recursive/flint-v1.1:free",
    name: "Flint 1.1",
    context_length: 262_144,
  });
  expect(flint.apiFormat).toBe("openai");
  expect(flint.isUserSelectable).toBe(true);
  expect(flint.supportsVision).toBe(false);
  expect(flint.supportsThinking).toBe(false);
  expect(flint.supportedReasoningEfforts).toBeUndefined();
  expect(flint.contextWindow).toBe(262_144);
  expect(flint.maxOutput).toBe(131_072);
});

test("includes the 2026-11-20 new models with curated capabilities", () => {
  // Gemini 4 Neon: openai protocol, vision on, low..xhigh ladder (Google: thinking_level LOW/MEDIUM/HIGH (default)/XHIGH)
  const neon = inferModelInfo({
    id: "google/gemini-4-neon",
    name: "Gemini 4 Neon",
    context_length: 1_000_000,
  });
  expect(neon.apiFormat).toBe("openai");
  expect(neon.supportsVision).toBe(true);
  expect(neon.supportsThinking).toBe(true);
  expect(neon.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);
  expect(neon.contextWindow).toBe(1_000_000);
  expect(neon.maxOutput).toBe(65_536);
});

test("includes the 2026-12-20 new model with curated capabilities", () => {
  // Gemini Helium: openai protocol, vision on, low..xhigh ladder (Google: thinking_level minimal/low/medium/high (default)/xhigh; minimal is not a gateway rung)
  const helium = inferModelInfo({
    id: "google/gemini-helium",
    name: "Gemini Helium",
    context_length: 1_000_000,
  });
  expect(helium.apiFormat).toBe("openai");
  expect(helium.supportsVision).toBe(true);
  expect(helium.supportsThinking).toBe(true);
  expect(helium.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh"]);
  expect(helium.contextWindow).toBe(1_000_000);
  expect(helium.maxOutput).toBe(65_536);
});

test("includes the 2026-11-24 new model with curated capabilities", () => {
  // Inkling 2 Mini: openai protocol, vision on, low/medium/high/max ladder (same as the Inkling family)
  const mini = inferModelInfo({
    id: "thinkingmachines/inkling-2-mini",
    name: "Inkling 2 Mini",
    context_length: 1_048_576,
  });
  expect(mini.apiFormat).toBe("openai");
  expect(mini.supportsVision).toBe(true);
  expect(mini.supportsThinking).toBe(true);
  expect(mini.supportedReasoningEfforts).toEqual(["low", "medium", "high", "max"]);
  expect(mini.contextWindow).toBe(1_048_576);
  expect(mini.maxOutput).toBe(131_072);
});

test("includes the 2026-12-03 new models with curated capabilities", () => {
  // GLM-5.4: openai protocol, vision on, low/high/max ladder (Z.AI: only max/high/low are accepted)
  const glm = inferModelInfo({ id: "zai-org/GLM-5.4", name: "GLM-5.4", context_length: 1_000_000 });
  expect(glm.apiFormat).toBe("openai");
  expect(glm.supportsVision).toBe(true);
  expect(glm.supportsThinking).toBe(true);
  expect(glm.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  expect(glm.contextWindow).toBe(1_000_000);
  expect(glm.maxOutput).toBe(131_072);

  // Ergo 1.0: text-only reasoning model with a fixed effort, so no picker (same shape as Flint)
  const ergo = inferModelInfo({
    id: "amazon/ergo-1.0",
    name: "Ergo 1.0",
    context_length: 1_048_576,
  });
  expect(ergo.apiFormat).toBe("openai");
  expect(ergo.isUserSelectable).toBe(true);
  expect(ergo.supportsVision).toBe(false);
  expect(ergo.supportsThinking).toBe(false);
  expect(ergo.supportedReasoningEfforts).toBeUndefined();
  expect(ergo.contextWindow).toBe(1_048_576);
  expect(ergo.maxOutput).toBe(131_072);
});

test("includes the 2026-12-04 new models with curated capabilities", () => {
  // MiniMax M4: openai protocol, vision on, always reasons with the full five-rung ladder
  const m4 = inferModelInfo({
    id: "minimax/minimax-m4",
    name: "MiniMax M4",
    context_length: 1_000_000,
  });
  expect(m4.apiFormat).toBe("openai");
  expect(m4.supportsVision).toBe(true);
  expect(m4.supportsThinking).toBe(true);
  expect(m4.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(m4.contextWindow).toBe(1_000_000);

  // Inkling 2 Small: same low/medium/high/max ladder as the other Inkling 2 models
  const small = inferModelInfo({
    id: "thinkingmachines/inkling-2-small",
    name: "Inkling 2 Small",
    context_length: 1_000_000,
  });
  expect(small.apiFormat).toBe("openai");
  expect(small.supportsVision).toBe(true);
  expect(small.supportsThinking).toBe(true);
  expect(small.supportedReasoningEfforts).toEqual(["low", "medium", "high", "max"]);

  // Beam 1.0 Contributor: text-only reasoning model, full five-rung ladder
  const beam = inferModelInfo({
    id: "reflection/beam-contributor:free",
    name: "Beam 1.0 Contributor",
    context_length: 1_048_576,
  });
  expect(beam.apiFormat).toBe("openai");
  expect(beam.supportsVision).toBe(false);
  expect(beam.supportsThinking).toBe(true);
  expect(beam.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(beam.contextWindow).toBe(1_048_576);

  // SubQ Savant 1.4: vision on, low/high/max ladder (SubQ API: reasoning cannot be turned off)
  const subq = inferModelInfo({
    id: "subquadratic/subq-savant-1.4",
    name: "SubQ Savant 1.4",
    context_length: 4_194_304,
  });
  expect(subq.apiFormat).toBe("openai");
  expect(subq.supportsVision).toBe(true);
  expect(subq.supportsThinking).toBe(true);
  expect(subq.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  expect(subq.contextWindow).toBe(4_194_304);
  // Tinsel Alpha was removed from the live API on 2026-12-10, so it is no longer in the static catalog
  expect(FALLBACK_MODELS.some((model) => model.id === "stealth/tinsel-alpha:free")).toBe(false);

  // Crux Alpha (free stealth): vision on, reasoning with a single `high` rung (off | high)
  const crux = inferModelInfo({
    id: "stealth/crux-alpha:free",
    name: "Crux Alpha",
    context_length: 1_048_576,
  });
  expect(crux.apiFormat).toBe("openai");
  expect(crux.isUserSelectable).toBe(true);
  expect(crux.supportsVision).toBe(true);
  expect(crux.supportsThinking).toBe(true);
  expect(crux.supportedReasoningEfforts).toEqual(["high"]);
  expect(crux.contextWindow).toBe(1_048_576);
  expect(crux.maxOutput).toBe(131_072);
});

test("includes the 2026-12-10 new models with curated capabilities", () => {
  // Muse Ember 1.1 (paid): vision on, Meta API accepts reasoning_effort minimal..max (none rejected), minimal has no gateway rung
  const ember = inferModelInfo({
    id: "meta/muse-ember-1.1",
    name: "Muse Ember 1.1",
    context_length: 1_048_576,
  });
  expect(ember.apiFormat).toBe("openai");
  expect(ember.isUserSelectable).toBe(true);
  expect(ember.supportsVision).toBe(true);
  expect(ember.supportsThinking).toBe(true);
  expect(ember.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(ember.contextWindow).toBe(1_048_576);
  expect(ember.maxOutput).toBe(131_072);

  // Muse Ember 1.1 (free) was removed from the live API on 2026-12-16 (promo ended 2026-12-15), so it is no longer in the static catalog
  expect(FALLBACK_MODELS.some((model) => model.id === "meta/muse-ember-1.1:free")).toBe(false);

  // SubQ Savant 1.4 (free) left the live API again on 2026-12-18 (promo ended 2026-12-17), so it is no longer in the static catalog
  expect(FALLBACK_MODELS.some((model) => model.id === "subquadratic/subq-savant-1.4:free")).toBe(
    false,
  );
});

test("includes the 2026-12-12 new model with curated capabilities", () => {
  // GPT-6.3 Astra: openai protocol, vision on, full five-rung ladder per OpenAI docs (low..max)
  const astra = inferModelInfo({
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    context_length: 1_050_000,
  });
  expect(astra.apiFormat).toBe("openai");
  expect(astra.isUserSelectable).toBe(true);
  expect(astra.supportsVision).toBe(true);
  expect(astra.supportsThinking).toBe(true);
  expect(astra.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
  expect(astra.contextWindow).toBe(1_050_000);
  expect(astra.maxOutput).toBe(131_072);
});

test("includes the 2026-12-22 new model with curated capabilities", () => {
  // SubQ Savant 1.5: openai protocol, vision on, low/high/max ladder (SubQ API: default high, reasoning cannot be turned off)
  const savant = inferModelInfo({
    id: "subquadratic/subq-savant-1.5",
    name: "SubQ Savant 1.5",
    context_length: 4_194_304,
  });
  expect(savant.apiFormat).toBe("openai");
  expect(savant.isUserSelectable).toBe(true);
  expect(savant.supportsVision).toBe(true);
  expect(savant.supportsThinking).toBe(true);
  expect(savant.supportedReasoningEfforts).toEqual(["low", "high", "max"]);
  expect(savant.contextWindow).toBe(4_194_304);
  expect(savant.maxOutput).toBe(131_072);
});

test("includes the 2026-12-23 new models with curated capabilities", () => {
  // Claude Sonnet 5.6 and Opus 5.6: anthropic protocol, vision on, full five-rung ladder
  // (Anthropic: always-on adaptive thinking with output_config.effort low..max, default medium).
  for (const [id, name] of [
    ["claude-sonnet-5-6", "Claude Sonnet 5.6"],
    ["claude-opus-5-6", "Claude Opus 5.6"],
  ]) {
    const info = inferModelInfo({ id, name, context_length: 1_000_000 });
    expect(info.apiFormat).toBe("anthropic");
    expect(info.isUserSelectable).toBe(true);
    expect(info.supportsVision).toBe(true);
    expect(info.supportsThinking).toBe(true);
    expect(info.supportedReasoningEfforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
    expect(info.contextWindow).toBe(1_000_000);
    expect(info.maxOutput).toBe(65_536);
  }
});

test("includes the 2026-12-25 Tencent Hy4.1 Flash model with curated capabilities", () => {
  // Hy4.1 Flash: upgraded Hy4 Flash, image input + reasoning; Hy4 family ladder (low / high)
  const hy41Flash = inferModelInfo({
    id: "tencent/hy4.1-flash",
    name: "Tencent Hy4.1 Flash",
    context_length: 1_024_000,
  });
  expect(hy41Flash.apiFormat).toBe("openai");
  expect(hy41Flash.supportsVision).toBe(true);
  expect(hy41Flash.supportsThinking).toBe(true);
  expect(hy41Flash.supportedReasoningEfforts).toEqual(["low", "high"]);
  expect(hy41Flash.contextWindow).toBe(1_024_000);
  expect(hy41Flash.maxOutput).toBe(131_072);
});
