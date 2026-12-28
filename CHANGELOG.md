# Change Log

## [0.1.83] - 2026-12-29

### Added

- **`moonshotai/Kimi-K3.2-Flash` added to catalog** (119 models) — the live Command Code API now serves Kimi K3.2 Flash (released 2026-12-28; fast, low-cost reasoning model with vision and a 1M context; 1,048,576 ctx, 65,536 max output via the Kimi family default, openai `/chat/completions` protocol). Vision is on (image input) and the effort picker offers `low,medium,high,xhigh,max`: the Kimi API docs list all five `reasoning_effort` levels for `kimi-k3.2-flash` (default `max`, reasoning always on and not disableable), unlike Kimi K3 / K3.1 Pro which only offer `low,high,max`. The decision is recorded in `docs/effort-decisions.json`; the live default-thinking / `off` probe could not be run because no API key was available to the sync job. `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts` are updated.

### Removed

- **`moonshotai/Kimi-K2.6` removed from catalog** — the live Command Code API no longer serves it, so it is dropped from `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md` and `README.md`. The `reasoning_content` workaround still matches any `kimi-k2.6` id, so a pinned legacy id keeps working.

## [0.1.82] - 2026-12-29

### Fixed

- **Token estimates now count images inside tool results, and tool-result text no longer dumps image bytes** — an image embedded in a tool result (a screenshot or image-reading tool) fell through to the generic fallback in `getToolResultTexts`, which JSON-stringified its byte container (`{"0":1,"1":2,…}`). The OpenAI and Anthropic conversions therefore sent a meaningless dump as tool-result text that grew with the encoded image size — up to the tool-result truncation limit — crowding out the result's real text, and `estimateMessagesTokens` estimated that dump, so a small image counted almost nothing while a large screenshot could count more than the context window. Tool-result images now become a short `[image: <mimeType>]` placeholder in the flattened text (via the new `toolResultImagePlaceholder` / `countToolResultImages` helpers in `message-parts.ts`), and the estimator adds the same flat `IMAGE_TOKEN_ESTIMATE` of 1,024 tokens per embedded image as for top-level image parts (v0.1.80), independent of the encoded byte size.

## [0.1.81] - 2026-12-25

### Added

- **`tencent/hy4.1-flash` added to catalog** (119 models) — the live Command Code API now serves Tencent Hy4.1 Flash (released 2026-12-24; upgraded Hy4 Flash for coding, frontend and agentic work; 1,024,000 ctx, 131,072 max output via the default, openai `/chat/completions` protocol). Vision is on (image input) and the effort picker offers `low,high`: Tencent's model card documents `reasoning_effort` high (default) and `no_think` only, so the Hy4 family ladder shared with `tencent/hy4-flash`, `tencent/hy4` and `tencent/hy4-preview` is applied. The decision is recorded in `docs/effort-decisions.json`; the live default-thinking / `off` probe could not be run because no API key was available to the sync job. `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts` are updated.

## [0.1.80] - 2026-12-24

### Fixed

- **Token estimates now count image parts** — `estimateMessagesTokens` previously counted text, text data, tool call and tool result parts, but image parts contributed zero tokens even though every vision model charges hundreds of tokens or more per image. That undercount fed both VS Code's token accounting via `provideTokenCount` and GOAT Auto's escalation to a larger-context model, so a screenshot-heavy conversation could be sent to a model whose window it did not actually fit in, and an image-only message estimated to zero in the request path. Each image part now adds a flat `IMAGE_TOKEN_ESTIMATE` of 1,024 tokens (via the existing `extractImageData` helper, covering the `data` / `bytes` / `buffer` shapes): pixel dimensions are not available at the estimation layer and encoded byte size is a poor proxy (a large flat-colour screenshot compresses to very few bytes but is charged by its dimensions), so a conservative flat middle value is used.

## [0.1.79] - 2026-12-23

### Added

- **`claude-sonnet-5-6` and `claude-opus-5-6` added to catalog** (118 models) — the live Command Code API now serves Claude Sonnet 5.6 (GOAT and up) and Claude Opus 5.6 (Max and up), released 2026-12-21 and listed on Command Code on 2026-12-22 (1,000,000 ctx, 65,536 max output via the Claude family default, anthropic `/messages` protocol). Vision is on (image input) and the effort picker offers `low,medium,high,xhigh,max`: Anthropic documents always-on adaptive thinking (`thinking: {"type": "disabled"}` returns 400) with all five `output_config.effort` levels (default `medium`) for both models. Both ladders are recorded in `docs/effort-decisions.json`; `scripts/probe-efforts.ts` skips `claude-*` (anthropic-protocol) ids and no API key was available on the run host. `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts` are updated.

## [0.1.78] - 2026-12-22

### Added

- **`subquadratic/subq-savant-1.5` added to catalog** (116 models) — the live Command Code API now serves SubQ Savant 1.5 (released 2026-12-21; 4,194,304 ctx, 131,072 max output, Go and above, openai `/chat/completions` protocol). Vision is on (image input) and the effort picker offers `low,high,max`: SubQ documents `reasoning_effort` low/high (default)/max with reasoning always on (`none` returns 400; `minimal`/`medium`/`xhigh` are accepted only as aliases for `low`/`high`/`max`). The ladder is recorded in `docs/effort-decisions.json`; the live default-thinking / `off` probe could not be run because no API key was available to the sync job. `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts` are updated.

## [0.1.77] - 2026-12-20

### Added

- **`google/gemini-helium` added to catalog** (115 models) — the live Command Code API now serves Gemini Helium (released 2026-12-18; 1,000,000 ctx, 65,536 max output, GOAT and above, openai `/chat/completions` protocol). Vision is on (image input) and the effort picker offers `low,medium,high,xhigh`: Google documents `thinking_level` minimal/low/medium/high (default)/xhigh, and `minimal` is not a gateway rung. The ladder is recorded in `docs/effort-decisions.json`; the live default-thinking / `off` probe could not be run because no API key was available to the sync job. `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts` are updated.

## [0.1.76] - 2026-12-19

### Added

- **`mistral/mistral-5-flash` and `mistral/mistral-5-nano` added to catalog** (114 models) — the live Command Code API now serves both Mistral 5 preview models (released 2026-12-17; 1,048,576 ctx, 131,072 max output, Go and above, openai `/chat/completions` protocol). Vision is on (Pixtral image input) and the effort picker offers `low,high,max`, the three `reasoning_effort` values Mistral documents (default `high`; `medium` and `xhigh` are not vendor values). The ladders are recorded in `docs/effort-decisions.json`; the live default-thinking / `off` probe could not be run because no API key was available to the sync job. `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts` are updated.

## [0.1.75] - 2026-12-18

### Fixed

- **Token estimates now count tool calls and tool results** — `estimateMessagesTokens` previously counted only text (and text data) parts, so tool call parts (name + input) and tool result parts (content) contributed zero tokens even though they carry most of the context in agent mode (file contents, terminal output, call arguments). That undercount fed both VS Code's token accounting via `provideTokenCount` (which fell back to a flat 2 tokens per part for tool-only messages) and GOAT Auto's escalation to a larger-context model, so a tool-heavy conversation could be routed to a model whose window it did not actually fit in and fail later with an API token-limit error. Tool call inputs are serialised with a non-throwing fallback for circular values, and tool result text is reused from the existing conversion helpers. One pre-existing cast in `provider.ts` was also restructured into a form both Prettier and oxfmt accept (the two format gates disagreed on it, so any change to that file failed one of them); its semantics are unchanged.

## [0.1.74] - 2026-12-18

### Fixed

- **Provider API session ID (mandatory from 2026-12-23)** — every chat request now sends a `CommandCode-Session-Id` header, as Command Code requires for the Provider API from 2026-12-23 00:00 UTC (requests without one fail with 400 `session_id_required`). One UUID is minted per conversation and reused across all of its turns and retry attempts, on both the OpenAI `/chat/completions` and Anthropic `/messages` paths. Because the VS Code language-model API exposes no conversation identifier, the conversation is keyed by a hash of its first user text, which stays identical across turns. The Jev `/systemone` decision call is exempt from the requirement and is unchanged.

## [0.1.73] - 2026-12-18

### Removed

- **`subquadratic/subq-savant-1.4:free`, `meta/muse-spark-1.3-contributor` and `meta/muse-spark-1.2-contributor` removed from catalog** (112 models) — the live Command Code API no longer serves these three ids (the SubQ Savant 1.4 free promotion ended on 2026-12-17; the Muse Spark contributor-tier ids were withdrawn), so the dead ids are dropped from `OFFICIAL_MODELS`, `THINKING_MODEL_STATIC_SET`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts`. The paid ids `subquadratic/subq-savant-1.4`, `meta/muse-spark-1.3` and `meta/muse-spark-1.2` remain unchanged.

## [0.1.72] - 2026-12-16

### Added

- **`subquadratic/subq-savant-1.4:free` restored to catalog** (115 models) — the free promotional period for SubQ Savant 1.4 returned on Command Code (free until 00:00 PST on 2026-12-17) and the live API serves `subquadratic/subq-savant-1.4:free` again ("SubQ Savant 1.4", 4,194,304 ctx, 131,072 max output, Go and above, openai protocol, vision on, `low,high,max` efforts — identical capabilities and ladder to the paid `subquadratic/subq-savant-1.4` entry).

### Removed

- **`meta/muse-ember-1.1:free` removed from catalog** — the free promotional period ended on 2026-12-15 and the live Command Code API no longer serves `meta/muse-ember-1.1:free`, so the dead id is dropped from `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts`. The paid id `meta/muse-ember-1.1` remains unchanged.

### Notes

- The gateway effort probe was not run in this release (no API key on the run host); the `subquadratic/subq-savant-1.4:free` decision in `docs/effort-decisions.json` rests on SubQ's API documentation and commandcode.ai's live model metadata (`reasoningEfforts: ["low", "high", "max"]`).

## [0.1.71] - 2026-12-14

### Removed

- **`subquadratic/subq-savant-1.4:free` removed from catalog** (115 models) — the free promotional period ended on 2026-12-13 and the live Command Code API no longer serves `subquadratic/subq-savant-1.4:free`, so the dead id is dropped from `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, `README.md` and `tests/model-catalog.test.ts`. The paid id `subquadratic/subq-savant-1.4` remains unchanged.

## [0.1.70] - 2026-12-13

### Fixed

- **Exhausted retries now surface the normalised API error instead of a bare `HTTP <status>`** — `fetchWithRetry` previously threw a synthetic `HTTP 429` / `HTTP 503` error when the retry budget ran out on a retryable status, discarding the server's error body, so the caller never ran the response through `throwApiError` and the user lost the status-specific guidance (rate-limit retry timing, ZDR and authentication guidance) and the server's own detail. The last retryable response is now returned — consistent with the non-retryable and `Retry-After`-too-long paths — and intermediate retryable response bodies are cancelled before the next attempt so the underlying connection can be reused, while the final response body stays readable for the caller.

## [0.1.69] - 2026-12-12

### Added

- **`gpt-6.3-astra` added to catalog** (116 models) — OpenAI's GPT-6.3 Astra, released 2026-12-11 and now served by the live API:
  - `gpt-6.3-astra` ("GPT-6.3 Astra", 1,050,000 ctx, 131,072 max output, Max tier, openai protocol, vision on, `low,medium,high,xhigh,max` efforts) — OpenAI's flagship reasoning model for complex coding, visual design and research. OpenAI's model page and reasoning guide document `low`, `medium`, `high`, `xhigh`, and `max` reasoning efforts (matching sibling GPT-6.2 Astra and GPT-6 Astra), text/image/audio input, and 128K max output; commandcode.ai shows Reasons before answering, Text input and Image input badges.

### Notes

- The gateway effort probe was not run in this release (no API key on the run host); the decision in `docs/effort-decisions.json` rests on OpenAI's API documentation, OpenRouter metadata and commandcode.ai model data.

## [0.1.68] - 2026-12-10

### Added

- **`meta/muse-ember-1.1`, `meta/muse-ember-1.1:free` and `subquadratic/subq-savant-1.4:free` added to catalog** (115 models) — all three are now served by the live API; commandcode.ai shows Reasons, Text input and Image input badges for each:
  - `meta/muse-ember-1.1` and `meta/muse-ember-1.1:free` ("Muse Ember 1.1", 1,048,576 ctx, 131,072 max output, Go and above, openai protocol, vision on, `low,medium,high,xhigh,max` efforts) — Meta's lightweight execution model, the successor to Muse Ember. The Meta API accepts `reasoning_effort` minimal..max (default max) and rejects `none`; `minimal` has no gateway rung, so the ladder matches Muse Ember. The free variant is a promotion that runs until 2026-12-15.
  - `subquadratic/subq-savant-1.4:free` ("SubQ Savant 1.4", 4,194,304 ctx, 131,072 max output, openai protocol, vision on, `low,high,max` efforts) — the free-promo id of SubQ Savant 1.4 (free until 2026-12-13), with the same ladder as the paid id.

### Removed

- **`stealth/tinsel-alpha:free` removed from catalog** (no longer served by the live API).

### Notes

- The gateway effort probe was not run in this release (no API key on the run host); the decisions in `docs/effort-decisions.json` rest on the vendor docs, OpenRouter metadata and commandcode.ai model data.

## [0.1.67] - 2026-12-09

### Added

- **`stealth/crux-alpha:free` added to catalog** (113 models) — now served by the live API:
  - `stealth/crux-alpha:free` ("Crux Alpha", 1,048,576 ctx, 131,072 max output, free stealth preview, openai protocol, vision on, `high` effort) — a stealth reasoning model in early access with a 1M token context and image input. commandcode.ai lists its reasoning efforts as `off` and `high`, so `high` is the only selectable rung (same shape as Mistral Large 4); its maker is anonymous, so there are no vendor docs to cross-check.
- The gateway effort probe was not run for this model in this release (no API key on the run host); the decision in `docs/effort-decisions.json` rests on commandcode.ai model metadata.

## [0.1.66] - 2026-12-08

### Fixed

- **`Retry-After` parsing is now strict, and `0` / a past HTTP-date mean retry immediately** — `getRetryAfterMs` previously used `parseInt`, so a malformed value such as `300abc` was read as 300 seconds (exceeding the max retry delay, so a 429/503 response was returned with no retry at all), while `Retry-After: 0` and an HTTP-date in the past fell through to exponential backoff instead of the immediate retry the server asked for (`Date.parse` even reads a bare `0` as a calendar year). The delay-seconds form is now accepted only when the whole value is digits, `0` yields a 0 ms delay, and a past HTTP-date is clamped to 0 ms; unparseable values are ignored and the normal backoff applies.

## [0.1.65] - 2026-12-06

### Added

- **`stealth/tinsel-alpha:free` added to catalog** (112 models) — now served by the live API:
  - `stealth/tinsel-alpha:free` ("Tinsel Alpha", 1,048,576 ctx, 131,072 max output, free stealth preview, openai protocol, vision on, no effort picker) — a small stealth model for focused code edits and tool calls. commandcode.ai shows Reasons, Text input and Image input badges; OpenRouter lists reasoning as mandatory with `max` as the only supported effort, so there is no real choice to offer and the thinking-effort selector is not shown (same shape as Ergo 1.0). Reasoning output still streams normally.
- The gateway effort probe was not run for this model in this release (no API key on the run host); the decision in `docs/effort-decisions.json` rests on aggregator and commandcode.ai metadata.

## [0.1.64] - 2026-12-05

### Added

- **`recursive/flint-v1.1:free` added to catalog, replacing `recursive/flint-v1.0:free`** (111 models) — the live API now serves Flint 1.1 and no longer serves Flint 1.0, so the dead id is dropped from `OFFICIAL_MODELS`, `PROTOCOL_MAP`, `docs/models.md` and the README:
  - `recursive/flint-v1.1:free` ("Flint 1.1", 262,144 ctx, 131,072 max output, free, Go tier, openai protocol, text-only, no effort picker) — an open-weight MoE coding model (about 2.5B active of 39.8B total) that reasons on every request; OpenRouter lists reasoning as mandatory with no `reasoning_effort` parameter and text-only input, and commandcode.ai shows no effort control, so the thinking-effort selector is not shown (same shape as Flint 1.0). Reasoning output still streams normally.
- The gateway effort probe was not run for this model in this release (no API key on the run host); the decision in `docs/effort-decisions.json` rests on vendor and aggregator documentation.

## [0.1.63] - 2026-12-04

### Added

- **`minimax/minimax-m4`, `thinkingmachines/inkling-2-small`, `reflection/beam-contributor:free` and `subquadratic/subq-savant-1.4` added to catalog** (111 models) — all four are now served by the live API; commandcode.ai shows Reasons badges for each:
  - `minimax/minimax-m4` ("MiniMax M4", 1,000,000 ctx, 131,072 max output, Go tier, openai protocol, vision on, `low,medium,high,xhigh,max` efforts) — OpenRouter metadata shows mandatory reasoning with those five efforts (default `max`), the same ladder as MiniMax M3.1 Flash.
  - `thinkingmachines/inkling-2-small` ("Inkling 2 Small", 1,000,000 ctx, 131,072 max output, Go tier, openai protocol, vision on, `low,medium,high,max` efforts) — same ladder as the other Inkling 2 models; OpenRouter lists no `xhigh`.
  - `reflection/beam-contributor:free` ("Beam 1.0 Contributor", 1,048,576 ctx, 131,072 max output, free, openai protocol, text-only, `low,medium,high,xhigh,max` efforts) — the contributor-program variant of Reflection Beam 1.0; OpenRouter lists mandatory reasoning with all five efforts.
  - `subquadratic/subq-savant-1.4` ("SubQ Savant 1.4", 4,194,304 ctx, 131,072 max output, Go tier, openai protocol, vision on, `low,high,max` efforts) — SubQ's API docs accept `reasoning_effort` low, high (default) or max, and reasoning cannot be turned off.
- The gateway effort probe was not run for these models in this release (no API key on the run host); the decisions in `docs/effort-decisions.json` rest on vendor and aggregator documentation.

## [0.1.62] - 2026-12-03

### Fixed

- **SSE reader no longer silently truncates an over-long line** — `readSseLines` previously cleared its 1 MB assembly buffer on overflow, discarding the start of the pending line so the surviving tail was parsed as a malformed line and the response could be finalized as truncated-but-complete. Complete lines are now yielded intact however large the chunk carrying them (including a line split across chunks), and only a single line that exceeds 1 MB without a newline fails the stream with the new `SseBufferOverflowError`, so the streaming handlers treat the attempt as failed and can retry instead.
- **CI OSV scan failures for newly disclosed dependency vulnerabilities are fixed** — `cross-spawn` is overridden to `^7.1.0` (resolved 7.1.2, fixing the Critical GHSA-ghv9-86vm-4v8m; `cross-spawn` joins the bunfig minimum-release-age excludes like the other security-pinned packages), and the new `glob` (GHSA-qxr8-q827-836c) and `minimatch` (GHSA-c859-jr93-m5j4) advisories are ignored with the same dev-only reasoning as the earlier glob/minimatch advisories: both come only from packaging, lint and test tooling (@vscode/vsce, eslint, jest), not from anything shipped in the extension, and the fixes exist only in new majors their dependents do not accept.

## [0.1.61] - 2026-12-03

### Added

- **`zai-org/GLM-5.4` and `amazon/ergo-1.0` added to catalog** (107 models) — both now served by the live API:
  - `zai-org/GLM-5.4` ("GLM-5.4", 1,000,000 ctx, 131,072 max output, GOAT tier, openai protocol, vision on, `low,high,max` efforts) — commandcode.ai shows Reasons and Image input badges. Z.AI's thinking guide states that GLM-5.4 accepts only `max`/`high`/`low` for `reasoning_effort` and cannot disable thinking, the same ladder as GLM-5.3.
  - `amazon/ergo-1.0` ("Ergo 1.0", 1,048,576 ctx, 131,072 max output, Go tier, openai protocol, text-only) — commandcode.ai shows Reasons and Text input badges. The Hugging Face model card says Ergo always reasons with a fixed effort and OpenRouter exposes no `reasoning_effort` parameter, so it has no effort picker (same shape as Flint).
- The gateway effort probe was not run for these models in this release (no API key on the run host); the decisions in `docs/effort-decisions.json` rest on vendor and aggregator documentation.

## [0.1.60] - 2026-12-01

### Added

- **`stepfun/Step-5` added to catalog** (105 models) — StepFun's flagship agentic coding model, now served by the live API and replacing the preview:
  - `stepfun/Step-5` ("Step 5", 1,000,000 ctx, 65,536 max output, openai protocol, vision on, `low,medium,high` efforts) — commandcode.ai shows Text input, Vision and Reasoning badges. No StepFun first-party reasoning doc was found for Step 5; the ladder follows the same-family step-5-preview documentation on third-party platforms (`reasoning_effort` low/medium/high) and the sibling Step 3.7 Flash.
- The gateway effort probe was not run for this model in this release (no API key on the run host); the decision in `docs/effort-decisions.json` rests on vendor-family and aggregator documentation.

### Removed

- **`stepfun/Step-5-Preview` removed from catalog** — the live Command Code API no longer serves it (commandcode.ai lists it as Retired), so the dead id is dropped from `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md` and the README.

## [0.1.59] - 2026-11-24

### Added

- **`thinkingmachines/inkling-2-mini` added to catalog** (105 models) — Thinking Machines Lab's open-weight Inkling 2 Mini, now served by the live API:
  - `thinkingmachines/inkling-2-mini` ("Inkling 2 Mini", 1,048,576 ctx, 131,072 max output, Go tier, openai protocol, vision on, `low,medium,high,max` efforts) — commandcode.ai shows Text input, Image input and Reasons badges; OpenRouter lists text+image input and `max/high/medium/low/minimal/none` reasoning efforts (reasoning on by default, default `high`); the vendor's model card notes that the minimum effort does not fully disable reasoning. The ladder matches the sibling Inkling models.
- The gateway effort probe was not run for this model in this release (no API key on the run host); the decision in `docs/effort-decisions.json` rests on vendor and aggregator documentation.

## [0.1.58] - 2026-11-22

### Removed

- **`thinkingmachines/inkling-2-small:free` removed from catalog** (104 models) — the live Command Code API no longer serves Inkling 2 Small (free), so the dead id is dropped from `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md`, the README and the catalog test. `thinkingmachines/inkling` and `thinkingmachines/inkling-small` are unchanged.

## [0.1.57] - 2026-11-20

### Added

- **`google/gemini-4-neon` added to catalog** (105 models) — Google's Gemini 4 Neon, released 2026-11-18 and now served by the live API:
  - `google/gemini-4-neon` ("Gemini 4 Neon", 1,000,000 ctx, 65,536 max output, Pro tier, openai protocol, vision on, `low,medium,high,xhigh` efforts) — fast multimodal reasoning for coding and agents.
  - Google's thinking guides (Gemini API and Google Cloud) list `thinking_level` LOW / MEDIUM / HIGH / XHIGH for Gemini 4 Neon with HIGH as the default, and state that MINIMAL is not supported on Gemini 4 models, so thinking cannot be turned off. This is one rung above Gemini 4 Carbon / Argon (`low,medium,high`); `max` is not offered. commandcode.ai shows Text input, Image input and Reasons badges.
- The gateway effort probe was not run for this model in this release; the decision in `docs/effort-decisions.json` rests on Google's documentation.

## [0.1.56] - 2026-11-19

### Added

- **`gpt-6.2-astra` and `gpt-6.2-sol` added to catalog** (104 models) — OpenAI's GPT-6.2 generation, released 2026-11-17 and now served by the live API:
  - `gpt-6.2-astra` ("GPT-6.2 Astra", 1,050,000 ctx, Max tier, openai protocol, vision on, `low,medium,high,xhigh,max` efforts) — OpenAI's most capable model for the hardest end-to-end work.
  - `gpt-6.2-sol` ("GPT-6.2 Sol", 1,050,000 ctx, Pro tier, openai protocol, vision on, `low,medium,high,xhigh,max` efforts) — OpenAI's go-to model for everyday coding and agents.
  - Both: OpenAI's model pages list text+image input and state that the API rejects reasoning effort `none`; the GPT-6.2 guide recommends `low` in place of `none`/`minimal` and `medium` as the starting point; third-party listings and benchmark variants confirm `low` through `max`. commandcode.ai shows Text input, Image input and Reasons badges for both.
- The gateway effort probe was not run for either model in this release; the decisions in `docs/effort-decisions.json` rest on vendor and aggregator documentation.

## [0.1.55] - 2026-11-18

### Added

- **`tencent/hy4` and `recursive/flint-v1.0:free` added to catalog** (102 models) — two new models served by the live API:
  - `tencent/hy4` ("Tencent Hy4", 1,024,000 ctx, openai protocol, vision on, `low,high` efforts — Tencent's Hy4 release adds vision for the first time, and OpenRouter's Tencent Cloud listing documents `reasoning_effort` low / high / none with high as the default; same ladder as Hy4 Flash and Hy4 Preview). commandcode.ai has no model page for this id yet.
  - `recursive/flint-v1.0:free` ("Flint", 262,144 ctx, free, Go tier, openai protocol, text-only, no effort picker — Flint reasons on every request but neither Recursive nor Command Code documents a reasoning effort parameter, so the thinking-effort selector is not shown; reasoning output still streams normally).
- The gateway effort probe was not run for either model in this release; the decisions in `docs/effort-decisions.json` rest on vendor and aggregator documentation.

## [0.1.54] - 2026-11-17

### Added

- **`Qwen/Qwen4-Max` and `tencent/hy4-flash` added to catalog** (100 models) — two new models served by the live API:
  - `Qwen/Qwen4-Max` ("Qwen 4 Max", 1,000,000 ctx, 65,536 max output, Go tier, openai protocol, vision on, `low,high,xhigh` efforts — Alibaba Model Studio documents `reasoning_effort` low / high / xhigh with high as the default; live probe confirmed default reasoning and that `off` is accepted).
  - `tencent/hy4-flash` ("Tencent Hy4 Flash", 1,024,000 ctx, Go tier, openai protocol, vision on, `low,high` efforts — Tencent publishes no rung list for Hy4 flash, so the ladder follows the Hy4 / Hy4 Preview family maps (low / high); live probe confirmed default reasoning and that `off` is accepted).

## [0.1.53] - 2026-11-13

### Added

- **`thinkingmachines/inkling-2-small:free` added to catalog** (98 models) — Thinking Machines Lab's first second-generation Inkling model, served free by the live API:
  - `thinkingmachines/inkling-2-small:free` ("Inkling 2 Small", 1,048,576 ctx, 131,072 max output, Free tier while the free tier lasts (200 requests/day), openai protocol, vision on, `low,medium,high,max` efforts — commandcode.ai documents image input and low / medium / high / max reasoning effort; OpenRouter marks reasoning as mandatory with the same rungs; live probe confirmed default reasoning and that `off` is rejected).

## [0.1.52] - 2026-11-12

### Added

- **`google/gemini-4-carbon` added to catalog** (97 models) — Google's strongest Gemini 4 reasoning model, served by the live API:
  - `google/gemini-4-carbon` ("Gemini 4 Carbon", 1,000,000 ctx, 65,536 max output, Pro tier $2/$10, openai protocol, vision on, `low,medium,high` efforts — Google documents `thinking_level` LOW / MEDIUM (default) / HIGH; commandcode.ai lists Vision, Reasoning and the same effort ladder as Gemini 4 Argon; live probe confirmed default reasoning and that `off` is rejected).

## [0.1.51] - 2026-11-11

### Added

- **`claude-fable-5-2` added to catalog** — Anthropic's newest Fable model, served by the live API:
  - `claude-fable-5-2` ("Claude Fable 5.2", 1,000,000 ctx, 65,536 max output, Pro tier — Max plan and above — $8/$40, anthropic protocol, vision on, `low,medium,high,xhigh,max` efforts — Anthropic documents adaptive thinking as always on, with depth set by `effort` low through max; commandcode.ai lists the same effort ladder as Claude Fable 5.1).

### Removed

- **`stealth/crouton-alpha` removed from catalog** (96 models) — the live Command Code API no longer serves the stealth preview ("Crouton Alpha"), so the dead id is dropped from `OFFICIAL_MODELS`, `VISION_SET`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md` and the README.

## [0.1.50] - 2026-11-10

### Added

- **`meta/muse-ember` added to catalog** — Meta's efficient execution model in the Muse family, served by the live API:
  - `meta/muse-ember` ("Muse Ember", 1,048,576 ctx, 131,072 max output, Go tier $0.10/$0.50, openai protocol, vision on, `low,medium,high,xhigh,max` efforts — Meta Model API docs list `reasoning_effort` minimal..max with `none` unsupported; commandcode.ai Capabilities badge lists Vision and Reasoning; live probe confirmed default reasoning and that `off` is rejected).

### Removed

- **`reflection/beam:free` removed from catalog** (96 models) — the live Command Code API no longer serves it ("Beam 1.0", free tier), so the dead id is dropped from `OFFICIAL_MODELS`, `EFFORTS_MAP`, `PROTOCOL_MAP`, `docs/models.md` and the README.

## [0.1.49] - 2026-11-08

### Added

- **`deepseek/deepseek-v4.1-flash-ultrafast` added to catalog** (96 models) — an accelerated V4.1 Flash variant served by the live API:
  - `deepseek/deepseek-v4.1-flash-ultrafast` ("DeepSeek V4.1 Flash Ultrafast", 1,048,576 ctx, 65,536 max output, GOAT tier $2.40/$9.60, openai protocol, vision on, `low,high,max` efforts — same DeepSeek V4.1 vendor ladder as `deepseek/deepseek-v4.1-flash-fast`; commandcode.ai Capabilities badge lists Vision and Reasoning; live probe confirmed default reasoning and that `off` is accepted).

## [0.1.48] - 2026-11-06

### Removed

- **`poolside/laguna-s-2.1-free` removed from catalog** (95 models) — the live Command Code API no longer serves it ("Laguna S 2.1", free tier, text-only, no efforts), so the dead id is dropped from `OFFICIAL_MODELS`, `PROTOCOL_MAP` and `docs/models.md`.

## [0.1.47] - 2026-11-05

### Added

- **`stealth/crouton-alpha` added to catalog** (96 models) — a free stealth preview served by the live API:
  - `stealth/crouton-alpha` ("Crouton Alpha", 1,048,576 ctx, 131,072 max output, free tier $0/$0 while the stealth preview lasts, openai protocol, vision on, `low,medium,high,xhigh,max` efforts — Command Code's pricing docs list image input and low through max reasoning effort; maker anonymous; live probe confirmed `off` is rejected 400 and every rung `low`..`max` is accepted).

## [0.1.46] - 2026-11-04

### Changed

- **`inclusionai/ling-3.1-flash-1019:free` replaced by `inclusionai/ling-3.1-flash-1019`** (95 models) — the free promotional id ended on 2026-11-03 and the live API now serves the same snapshot under a paid id:
  - `inclusionai/ling-3.1-flash-1019` ("Ling 3.1 Flash 1019", 1,000,000 ctx, 131,072 max output, Go tier $0.30/$0.90, openai protocol, text-only, `low,medium,high` efforts — same ladder as `inclusionai/ling-3.1-flash`; commandcode.ai Reasons badge on; live probe confirmed default reasoning, `off` rejected 400).
  - `inclusionai/ling-3.1-flash-1019:free` removed — no longer served by the live API.

## [0.1.45] - 2026-11-01

### Added

- **`inclusionai/ling-3.1-flash-1019:free` added to catalog** (95 models) — a free promotional snapshot of Ling 3.1 Flash served by the live API:
  - `inclusionai/ling-3.1-flash-1019:free` ("Ling 3.1 Flash 1019", 1,000,000 ctx, 131,072 max output, free tier $0/$0 — commandcode.ai lists it as free until 2026-11-03, openai protocol, text-only, `low,medium,high` efforts — same ladder as `inclusionai/ling-3.1-flash`; commandcode.ai Reasons badge on; live probe confirmed default reasoning with 228 tokens, `off` rejected 400).

## [0.1.44] - 2026-10-29

### Added

- **Format/lint CI gate** — a `Format` workflow now checks the files changed in a pull request (or pushed to `main`) with the fleet-wide tool mapping (oxfmt + oxlint for JS/TS, Ruff + ty for Python, the SQL formatters for `.sql`), via a repo-local `scripts/format-check.sh`, an `.oxfmtrc.json` migrated from the project's Prettier config, and a `.formatignore` covering generated paths (`docs/`, `tests/fixtures/`). Existing files are not reformatted — the gate ratchets on changed files only — and Markdown is not gated yet. No extension behavior changes in this release.

## [0.1.43] - 2026-10-29

### Added

- **GOAT Auto — per-turn model and reasoning-effort routing** — a new virtual model `commandcode-goat/auto` ("GOAT Auto") that picks the best model and reasoning effort for each turn from a pool you choose:
  - Pick the pool with the "Command Code GOAT: Configure GOAT Auto Pool" command or the `commandcode-goat.auto.pool` setting.
  - Each turn is judged by Jev (`typesafe/jev-1.14.0`, served by the Command Code API with the same API key) and routed to a pool model with a suitable effort (`low`–`max`); if Jev is unavailable, a built-in heuristic decides instead. Tool round-trips within a turn reuse that turn's decision, prompts containing images only route to vision-capable pool models, and oversized inputs escalate to the largest-context pool model.
  - Setting the model's Thinking Effort to anything other than Default overrides the routed effort.
  - Every GOAT Auto reply starts with a short note naming the model and effort that actually served the turn (for example `GOAT Auto → MiMo V2.6 Pro（effort: high · Jev）`).
  - Opt-in only: when GOAT Auto is not selected, every model behaves exactly as before.

## [0.1.42] - 2026-10-28

### Added

- **`gpt-6.1-terra` added to catalog** — OpenAI's fast, efficient GPT-6.1 tier for visual reasoning, computer use and writing:
  - `gpt-6.1-terra` ("GPT-6.1 Terra", 1,050,000 ctx, Pro tier $1.00/$5.00, openai protocol, vision on, `low,medium,high,xhigh,max` efforts with default `medium` — OpenAI model docs list `none|low|medium|high|xhigh|max` (default `medium`); commandcode.ai shows Text input, Image input and Reasons badges; live probe confirmed default reasoning with 104 tokens, `off` rejected 400, every rung `low..max` 200).

## [0.1.41] - 2026-10-25

### Changed

- **`xai/grok-4.5` reasoning effort ladder aligned with vendor documentation** — added `xhigh` effort (`low, medium, high, xhigh`) backed by explicit pi-ai ladder and vendor capability.

## [0.1.40] - 2026-10-24

### Added

- **`moonshotai/Kimi-K3.1-Pro` added to catalog** — Moonshot AI's flagship reasoning and agentic model with 1M context:
  - `moonshotai/Kimi-K3.1-Pro` ("Kimi K3.1 Pro", 1,048,576 ctx, 65,536 max output, Go tier $2.00/$10.00, openai protocol, vision on, `low,high,max` efforts with default `max` — commandcode.ai Capabilities: Text input, Vision, Reasoning; live probe confirmed default reasoning with 324 tokens, `off` rejected 400).

### Removed

- **`xiaomi/mimo-v2.5-pro` and `xiaomi/mimo-v2.5` retired** — no longer served by the live API.

## [0.1.39] - 2026-10-23

### Removed

- **`minimax/minimax-m3.1-flash:free` and `ornith/ornith-1.5-122b:free` retired** — no longer served by the live API.

## [0.1.38] - 2026-10-21

### Added

- **`ornith/ornith-1.5-122b` and `ornith/ornith-1.5-122b:free` added to catalog** — Ornith AI's open-weights MoE reasoning model for fast agentic coding:
  - `ornith/ornith-1.5-122b` ("Ornith 1.5 122B", 262,144 ctx, 131,072 max output, Go tier $0.16/$0.64, openai protocol, text-only, `low,medium,high,xhigh,max` efforts — commandcode.ai Reasons before answering badge on; live probe confirmed default reasoning with 1,097 tokens, `off` rejected 400).
  - `ornith/ornith-1.5-122b:free` ("Ornith 1.5 122B", 262,144 ctx, 131,072 max output, free preview tier $0/$0, openai protocol, text-only, `low,medium,high,xhigh,max` efforts — commandcode.ai Reasons before answering badge on; live probe confirmed default reasoning with 1,284 tokens, `off` rejected 400).

## [0.1.37] - 2026-10-20

### Added

- **`minimax/minimax-m3.1-flash` and `minimax/minimax-m3.1-flash:free` added to catalog** — MiniMax's multimodal coding model with tunable thinking depth:
  - `minimax/minimax-m3.1-flash` ("MiniMax M3.1 Flash", 1,000,000 ctx, 131,072 max output, Go tier $0.15/$0.60, openai protocol, vision on, `low,medium,high,xhigh,max` efforts — commandcode.ai Reasons before answering + Image input badges on; live probe confirmed default reasoning with 141 tokens, `off` rejected 400).
  - `minimax/minimax-m3.1-flash:free` ("MiniMax M3.1 Flash", 1,000,000 ctx, 131,072 max output, free preview tier $0/$0, openai protocol, vision on, `low,medium,high,xhigh,max` efforts — commandcode.ai Reasons before answering + Image input badges on; live probe confirmed default reasoning with 143 tokens, `off` rejected 400).

### Changed

- **`deepseek/deepseek-v4.1-flash` display name updated** — aligned with upstream live API name: `"DeepSeek V4.1 Flash"` → `"DeepSeek V4.1 Flash (latest)"`.

### Removed

- **`stealth/cat-jam:free` retired** — no longer served by the live API.

## [0.1.36] - 2026-10-17

### Changed

- **`deepseek/deepseek-v4.1-flash-fast` display name updated** — aligned with upstream live API name: `"DeepSeek V4.1 Flash Fast"` → `"DeepSeek V4.1 Flash Fast (latest)"`.

## [0.1.35] - 2026-10-16

### Added

- **`reflection/beam:free` added to catalog** — Reflection AI's open-weight sparse MoE reasoning model (501B total, 23B active) in free capacity preview:
  - `reflection/beam:free` ("Beam 1.0", 1,048,576 ctx, 131,072 max output, free preview tier $0/$0, openai protocol, text-only, `low,medium,high,xhigh,max` efforts — commandcode.ai Reasons badge on; live probe confirmed default reasoning with 343 tokens, `off` rejected 400).

### Removed

- **`inclusionai/ling-3.0-flash-sante:free` retired** — no longer served by the live API (superseded by `inclusionai/ling-3.1-flash`).

## [0.1.34] - 2026-10-15

### Added

- **Catalog reaches 93 models** — four NEW ids from the live API, curated from commandcode.ai, provider docs, and live-probed:
  - `Qwen/Qwen3.8-Max-Prime` ("Qwen 3.8 Max Prime", 1,000,000 ctx, 65,536 max output, GOAT tier $4.00/$12.00, openai protocol, vision on, `low,medium,high,xhigh` efforts — commandcode.ai Reasons+Image badges on; live probe confirmed default reasoning with 375 tokens, `off` rejected 400).
  - `nvidia/nemotron-3.5-super-vl` ("Nemotron 3.5 Super VL", 262,144 ctx, 131,072 max output, Go tier $0.20/$0.50, openai protocol, vision on, `low,medium,high` efforts — commandcode.ai Reasons+Image badges on; probe confirmed reasoning with 566-869 tokens across rungs on hard prompt, `off` rejected 400).
  - `stealth/cat-jam:free` ("Cat Jam", 1,048,576 ctx, 131,072 max output, free preview tier $0/$0, openai protocol, text-only, `low,medium,high,xhigh,max` efforts — commandcode.ai Reasons badge on; live probe confirmed default reasoning with 223 tokens, `off` rejected 400).
  - `meta/muse-spark-open` ("Muse Spark Open", 1,048,576 ctx, 131,072 max output, Go tier $1.25/$4.25, openai protocol, vision on, `low,medium,high,xhigh` efforts — commandcode.ai Reasons+Image badges on; live probe confirmed default reasoning with 557 tokens, `off` rejected 400).

## [0.1.33] - 2026-10-14

### Added

- **`inclusionai/ling-3.1-flash` replaces free-tier predecessor** — live API now serves the standard Go-tier Ling 3.1 Flash:
  - `inclusionai/ling-3.1-flash` ("Ling 3.1 Flash", 262,144 ctx, 131,072 max output, Go tier $0.30/$0.90, openai protocol, text-only, `low,medium,high` efforts — commandcode.ai Reasons badge on; live probe confirmed default reasoning with 179 tokens, `off` rejected 400).

### Removed

- **`inclusionai/ling-3.1-flash:free` retired** — no longer served by the live API, replaced by `inclusionai/ling-3.1-flash`.

## [0.1.32] - 2026-10-13

### Added

- **Catalog reaches 89 models** — one NEW id from the live API, curated from commandcode.ai, Google DeepMind API docs, and live-probed:
  - `google/gemini-4-argon` ("Gemini 4 Argon", 1M ctx, 65,536 max output, Pro tier, openai protocol, vision on, `low,medium,high` efforts — probed live: thinks by default, `off` rejected 400).

## [0.1.31] - 2026-10-12

### Added

- **Catalog reaches 88 models** — one NEW id from the live API, curated from commandcode.ai and live-probed:
  - `meta/muse-wonder-1.0` ("Muse Wonder", 1.05M ctx, Max tier, openai protocol, vision on, `low,medium,high,xhigh,max` efforts — probed live: thinks by default, `off` rejected 400).

## [0.1.30] - 2026-10-10

### Added

- **Catalog reaches 87 models** — three NEW ids from the live API, curated from commandcode.ai and provider docs:
  - `claude-haiku-5-5` ("Claude Haiku 5.5", 1M ctx, anthropic protocol, vision on, `low..max` efforts via adaptive thinking `output_config.effort`).
  - `stealth/glyph-cluster:free` ("Glyph Cluster", 256K ctx, free preview tier, openai protocol, text-only, `low,medium,high,xhigh` efforts).
  - `mistral/mistral-large-4` ("Mistral Large 4", 524K ctx, openai protocol, vision on, `high` effort via Mistral's adjustable reasoning).

### Removed

- **`stealth/space-bunny-alpha` retired** — no longer served by the live API, dropped from catalog and decisions.

## [0.1.29] - 2026-10-02

### Fixed

- **Abortable retry backoff & immediate error on long Retry-After** — `fetchWithRetry` in `src/api.ts` now uses an abortable `sleep` respecting `init.signal`, so cancelling stops backoff wait immediately. Responses with `Retry-After` exceeding `MAX_RETRY_DELAY_MS` (30s) return immediately without retry, immediately surfacing clear 429 rate limit guidance.
- **Clear OSV scan with dependency bumps** — `bun.lock` only, no code changes:
  `brace-expansion` 5.0.9 → 5.0.12 (plus nested 1.1.18 → 1.1.21 via minimatch),
  `fast-uri` 3.1.6 → 3.1.8, `markdown-it` 14.3.0 → 14.3.2, `undici` 7.29.0 → 7.29.1
  (`c57a6e7 fix(deps): bump brace-expansion/fast-uri/markdown-it/undici to clear OSV scan`).
  Local gates before tagging: `lint` (0 errors, 2 pre-existing `src/api.ts` any-warnings),
  `compile`, `test -- --runInBand` (15 suites / 229 tests), `check-changelog` clean.

## [0.1.28] - 2026-10-02

### Added

- **Catalog reaches 85 models** — four NEW ids from the live API, curated from commandcode.ai (never
  guessed): `claude-sonnet-5-5` ("Claude Sonnet 5.5", 1M ctx, GOAT tier, intelligence 56.0, anthropic
  protocol, vision on, `low..max` efforts from the pi-ai anthropic explicit map);
  `gpt-6.1-sol` ("GPT-6.1 Sol", 1.05M ctx, Pro tier $2/$10, vision on, `low..max` — probed live:
  thinks by default, `off` rejected); `deepseek/deepseek-v4.1-flash-fast` (1M ctx, Go tier $0.16/$0.58,
  vision on, `low,high,max` from the DeepSeek vendor docs plus the pi-ai baseten explicit map);
  `inclusionai/ling-3.1-flash:free` ("Ling 3.1 Flash", 262,144 ctx, free tier — text-only with no
  effort picker, because commandcode.ai shows no Reasons badge and Ling publishes no effort ladder).
  `FALLBACK_MODELS` pinned at 85.
- **Every thinking ladder is now researched, not copied** — `docs/effort-decisions.json` gains 51 new
  entries (52 total), each with vendor docs, pi-ai source and live-probe evidence, closing both
  EFFORTS sections of `check:models` (15 MISMATCH + 29 UNVERIFIED → 0). Highlights: Kimi K3
  `low,high,max` (vendor docs, default max); DeepSeek V4.1 family `low,high,max` (vendor docs —
  `low` aliases the default `high` on V4, so V4 Flash/Fast stay `high,max`); Qwen 3.8 family
  `low,medium,high,xhigh` (the old `high`-less ladder came from a stale `high: null` map entry);
  Kimi K2.6/K2.7-Code `low,high,xhigh` (the Moonshot route rejects `medium` 400 — probed);
  MiniMax M3/M2.5/M2.7, Qwen 3.6/3.7 line, LongCat 2.0, Step, Tencent Hy, Inkling pair, Nemotron
  (`medium,high`), GLM-5.2-Fast (`high,max`) gain pickers; GLM-5/GLM-5.1, Kimi K2.5, Ling pair,
  Laguna, Haiku 4.5 stay picker-less (no Reasons badge and no vendor effort parameter — probed).
  The DSH `CATALOG` and the extension `EFFORTS_MAP` carry the same ladders; `defaultEffort`
  follows the vendor default where documented (Kimi K3 `max`, DeepSeek V4 family `high`).
- **MiMo V2.6 Flash effort support lands in the extension** — `xiaomi/mimo-v2.6-flash`
  `low,medium,high` (owner-curated, recorded decision) plus vision-flag fixes from the same
  research pass (`K2.7-Code-Highspeed` and `Qwen3.7-Max` gain vision; `Step-3.5-Flash`,
  `mimo-v2.5-pro`, `LongCat-2.0`, `hy3-paid` lose the vision flag they never had).

### Removed

- **`stealth/pixel-canary` retired** — the stealth preview ended September 30th (gateway now answers
  403, live API no longer serves the id), so the row is dropped from both catalogs per the REMOVED
  rule. Its 2026-09-28 `low..max` probe evidence stays in git history.

### Fixed

- **Muse Spark standard tier keeps `max`** — pi-ai's `max: null` entries for 1.1/1.2 are stale
  (predate the max-tier offering); the 2026-09-23 live probe (every rung 200 with differentiating
  reasoning_tokens) stands, so the five-rung ladder is recorded as a decision instead of dropped.
- **Claude Sonnet 4.6 keeps `low..max`** — pi-ai's `{max: max}` vendor-file stub is not the real
  ladder; Anthropic thinking-effort docs plus the sibling Claude rows back the full ladder.

No other changes ride this release: `main` carried one unreleased commit when this was cut
(`da2cd49 feat(model-sync): gate and research thinking efforts, not only model ids` — the
EFFORTS MISMATCH / UNVERIFIED gate, `scripts/effort-evidence.ts`, `scripts/probe-efforts.ts` and
`docs/model-sync.md` research loop behind this very sync) plus one idle-improvement commit
(`d7e30f2 feat(catalog): enable thinking effort for Space Bunny Alpha` — stream-repair for the
`delta.reasoning` shape). Sibling DSH plugin `dsh-commandcode-goat-provider` 0.1.17 → 0.1.18
carries the same catalog change plus two already-on-`main` commits (`638813c fix(catalog): drop
manual mimo-v2.6-flash alias` and `d7907c2 fix: align peerDeps with DSH 0.2.0-rc.1`). Local gates
before tagging: `lint` (0 errors, 2 pre-existing `src/api.ts` any-warnings), `compile`,
`test -- --runInBand` (15 suites / 229 tests), `check-changelog`, and `check:models` clean
(85 live / 85 VS Code / 85 DSH, both EFFORTS sections empty).

## [0.1.27] - 2026-09-24

### Added

- **Catalog gains Space Bunny Alpha** (`stealth/space-bunny-alpha`, "Space Bunny Alpha"), closing the NEW
  drift `check:models` flagged (live API 81 models vs 80 in each catalog). Capabilities curated from
  commandcode.ai, not guessed: context 1,000,000 straight from the API `context_length`; protocol `openai`
  (the id is not `claude-*` and the API advertises `/chat/completions` only); vision on — the pricing rows
  on commandcode.ai declare `caps: { text: true, vision: true, reasoning: true }`. `EFFORTS_MAP` is
  deliberately left empty: the site publishes `reasoning: true` but no effort ladder for this stealth
  preview, so the model ships without the Thinking UI rather than with an invented one. `FALLBACK_MODELS`
  pinned at 81; `docs/models.md` gains the row with the extension-derived 131,072 max output. Sibling DSH
  plugin `dsh-commandcode-goat-provider` 0.1.16 carries the fuller record: tier `free` / label `Free` /
  `inputPrice`-`outputPrice` `'free'` (the 100% `space-bunny-alpha-free` deal — $0.00/M in, out and cache
  reads while the stealth preview lasts), `maxTokens: 65536`, no `intelligence` ("not yet scored"), no
  `latest` flag.

### Fixed

- **`stepfun/Step-3.5-Flash` context window 1,000,000 → 262,144** in both catalogs, matching the live API
  (`context_length: 262144`). The static 1M value was stale; the API value is authoritative.

No other changes ride this release: `package.json` moves 0.1.26 → 0.1.27 so the tag matches the version the
Marketplace accepts, and `main` carried no unreleased commits when this was cut (HEAD was the `v0.1.26`
tag), so nothing else is folded in. The sibling plugin's 0.1.15 → 0.1.16 bump, by contrast, does fold two
idle-improvement commits already on its `main` — `refactor(usage): remove Go/GOAT failover entirely —
quota badge reads GOAT only` and `fix(badge): portal the quota panel with viewport clamping (mobile
left-clip)` — into the same release as its catalog change (this repo keeps such notes here; that repo has
no CHANGELOG, so its commit message carries them). Local gate before tagging:
`lint` (0 errors, 2 pre-existing `src/api.ts` any-warnings), `compile`, `test -- --runInBand`
(14 suites / 218 tests), `check-changelog`, and `check:models` clean (81 live / 81 VS Code / 81 DSH).

## [0.1.26] - 2026-09-24

Roll-up release: the first published version since v0.1.22. The three commits below had already
carried their own entries and bumped `package.json` through 0.1.23–0.1.25 on `main`, but were never
tagged, so nothing reached the Marketplace. This version folds all three into one tag; the detailed
per-commit notes stay in their sections below.

### Added

- **Muse Spark gets the Thinking Effort picker** (`3b680c0`, entry [0.1.23]): all five `meta/muse-spark-*`
  ids join `EFFORTS_MAP` with the five-rung ladder `low, medium, high, xhigh, max`, probed live against
  `/provider/v1/chat/completions` (every rung 200 with `reasoning_tokens` differentiating by effort;
  `minimal`/`ultra` rejected 400). Before this, `supportsThinking` was false and the extension silently
  dropped `reasoningEffort`.
- **Catalog gains the GPT-6 trio** (`37e18b7`, entry [0.1.25]): `gpt-6-astra` (Provider tier, $10/$50),
  `gpt-6-sol` (Pro, $2/$10) and `gpt-6-luna` (Go, $0.10/$0.50), all 1,050,000 context with vision on and
  the probed `low..max` ladder — closing the NEW drift `check:models` flagged (live 80 models vs 77 in
  each catalog). `tests/model-catalog.test.ts` pins `FALLBACK_MODELS` at 80; `docs/models.md` carries the
  three rows.

### Fixed

- **Contributor-tier Muse Spark loses the inert `max` rung** (`e601cdc`, entry [0.1.24]):
  `meta/muse-spark-1.2-contributor` / `-1.3-contributor` now declare `low, medium, high, xhigh`. Meta's
  docs reserve `max` for standard tier, and live probing confirmed the gateway clamps contributor `max`
  to `xhigh` (4 pairs, mean reasoning_tokens 1071 vs 1086) — the rung answered 200 but did nothing, so
  offering it advertised a dead knob. Standard-tier ids (`1.1`/`1.2`/`1.3`) keep `max`.

No other changes ride this release: `package.json` moves 0.1.25 → 0.1.26 purely so the tag matches the
version the Marketplace accepts. Local gate before tagging: `bun install --frozen-lockfile`, `lint`
(0 errors), `compile`, `test -- --runInBand` (14 suites / 218 tests).

## [0.1.25] - 2026-09-23

### Added

- **Catalog sync: the GPT-6 trio joins both catalogs** (`gpt-6-astra`, `gpt-6-sol`, `gpt-6-luna`), closing the NEW drift `check:models` had been flagging (live API 80 models vs 77 in each catalog).
  - All three: context 1,050,000 (API `context_length`), protocol `openai` (`supported_endpoints: ["/chat/completions", "/responses"]` — both endpoints were probed 200 on 2026-09-23; the extension keeps routing chat/completions), vision on (1×1 PNG accepted with a content answer on each model), efforts `low, medium, high, xhigh, max` with `defaultEffort: medium` in the DSH `CATALOG`. The ladder is probed, not guessed: `minimal` → 400 (`expected one of "low"|"medium"|"high"|"xhigh"|"max"`), every listed rung → 200, and effort **differentiates** on a hard problem at `temperature: 0` (reasoning_tokens none → max: astra 408 → 2070, sol 455 → 2047, luna 963–1257 → 2588–3291; the trivial "primes under 200" prompt saturates near 35 rt for every rung, so a hard problem is what proves the knob). `max_tokens: 262144` is accepted gateway-wide; the DSH entries keep the house `maxTokens: 65536` convention every sibling carries, and `docs/models.md` records the extension-derived 131,072.
  - `gpt-6-astra` — intelligence 52.7 (#3 of 67; coding 76.9 #4 of 54), $10 / $50 per 1M (cache read $1), tier `provider` / label `Provider` ("Available on Max and above"), released 2026-09-03.
  - `gpt-6-sol` — intelligence 47.5 (#8 of 67), $2 / $10 (cache read $0.20), tier `pro` / label `Pro` ("Available on Pro and above"), released 2026-09-22.
  - `gpt-6-luna` — intelligence 37.3 (#31 of 67), $0.10 / $0.50 (cache read $0.01; agent-loop effective $0.04/M in; the >272K long-context band doubles but the catalog stores the standard band like every sibling), tier `go` / label `Go/GOAT` ("Available on Go and above"), released 2026-09-22. On the GOAT plan only Luna is servable — Sol/Astra carry their `pro`/`provider` labels so the picker shows the gate. No discount values were invented (the model pages show no deal row).
  - `tests/model-catalog.test.ts` pins `FALLBACK_MODELS` at 80 and `docs/models.md` gains the three rows. README's family table has no OpenAI/GPT row (gpt-5.x was never listed there), so it stays untouched. Sibling DSH plugin ships the same catalog as 0.1.15.

## [0.1.24] - 2026-09-23

### Fixed

- **Contributor-tier Muse Spark loses the `max` effort rung.** `meta/muse-spark-1.3-contributor` and `meta/muse-spark-1.2-contributor` now declare `low, medium, high, xhigh` in `EFFORTS_MAP` instead of adding `max`; the standard-tier ids (`1.1`, `1.2`, `1.3`) keep `max`. Meta's model docs (dev.meta.ai/docs/reasoning) state `"max"` = "Extended reasoning beyond xhigh. Standard-tier muse-spark-1.3 only; not available on Contributor-tier models", and live probing on 2026-09-23 confirms the split: with `temperature: 0` on the same prompt, contributor `max` is statistically indistinguishable from `xhigh` (4 pairs, mean reasoning_tokens 1071 vs 1086 — max wins only 2 of 4), while plain `muse-spark-1.3` shows a real `max` tier (mean 1218 vs 1074, max ≥ xhigh in 3/3 samples plus longer wall-clock). The gateway still answers 200 for contributor `max` (it clamps to xhigh instead of 400 — `none` is the only documented rung it rejects outright), so the rung was accepted but inert: offering it advertised a knob that did nothing. `docs/models.md` contributor rows carry the four-rung ladder. Sibling DSH plugin: `dsh-commandcode-goat-provider` 0.1.14.

## [0.1.23] - 2026-09-23

### Fixed

- **Muse Spark models now offer the Thinking Effort picker.** All five ids in `EFFORTS_MAP` (`meta/muse-spark-1.1`, `-1.2`, `-1.2-contributor`, `-1.3`, `-1.3-contributor`) gain the five-rung ladder `low, medium, high, xhigh, max`, mirroring the DSH `CATALOG` entries shipped as `dsh-commandcode-goat-provider` 0.1.13. The ladder was probed live against `POST https://api.commandcode.ai/provider/v1/chat/completions` on 2026-09-23 with the account key: every rung of `low..max` returns HTTP 200 and `completion_tokens_details.reasoning_tokens` differentiates by effort (`muse-spark-1.3-contributor`: 450 at `low` → 971 at `max`; plain `muse-spark-1.3`: 382 → 502; `1.2`: 626 → 829; `1.2-contributor`: 573 → 690; `1.1`: 406 → 829), while `minimal` and `ultra` are rejected 400 with `expected one of "low"|"medium"|"high"|"xhigh"|"max"` — the gateway enum is exactly this ladder, and `/provider/v1/models` advertises `supported_endpoints: ["/chat/completions", "/responses"]` for all five ids (the extension keeps routing them `openai` via `PROTOCOL_MAP`).
- Before this, the ids were absent from `EFFORTS_MAP`, so `supportsThinking` was false: `provider.ts` dropped every `reasoningEffort` ("Dropping reasoningEffort ... for non-thinking model"), no enum appeared in the model configuration, and the README family row's "Configurable effort" claim did not hold. `commandcode.ai/models` documents the contributor variants as thinking-capable and the upstream honors the parameter — the omission was conservative curation, now replaced by measurement. Same omission is fixed in the sibling DSH plugin (0.1.13), which previously showed no effort picker and dropped the effort on failover (`modelSupportsEffort()` returned false).
- `docs/models.md`: the five Muse Spark rows carry the probed ladder. The contributor rows previously read `minimal,low,medium,high,xhigh` (the ladder a different gateway expects on `/responses`) and the plain rows read `-`; both disagreed with Command Code's own `/provider/v1/chat/completions`.
- `README.md`: the Meta Muse row lists the 1.3 pair alongside the 1.2 pair.
- `tests/model-catalog.test.ts` pins `supportsThinking` and the five-rung ladder for contributor, plain and 1.1 ids.

## [0.1.22] - 2026-09-22

### Added

- Catalog sync with the live provider API, which now serves 77 models; both catalogs gain the four new ids (`claude-opus-5-5`, `xiaomi/mimo-v2.6-pro`, `xiaomi/mimo-v2.6-pro-ultraspeed`, `xiaomi/mimo-v2.6-flash`):
  - `claude-opus-5-5` — "Claude Opus 5.5", 1M context, Vision on (Anthropic's models overview: "All current models support text and image input"), protocol `anthropic` (`claude-*` id → `/provider/v1/messages`), efforts `low, medium, high, xhigh, max` with `defaultEffort: high` following the Opus family entries in this catalog (Anthropic's own default-effort table reads `medium` for Opus 5.5, but `defaultEffort` records Command Code's per-family choice, which the sibling Opus entries carry as `high`). Pricing $4 / $20 per 1M tokens — `commandcode.ai/models/claude-opus-5-5` and Anthropic's pricing table agree on it — with `tier: provider` / `label: Provider` for its "Available on Max and above" plan row. `intelligence` omitted: the model page reads "not yet scored". `maxTokens` stays at the family default 65,536.
  - `xiaomi/mimo-v2.6-pro` — "MiMo V2.6 Pro", 1,048,576 context, Vision on (the model page calls it "flagship multimodal agentic coding"), protocol `openai`, no `efforts` (Xiaomi publishes no reasoning-level list for V2.6 and the V2.5 siblings ship without one, so no effort picker), $0.43 / $0.87 per 1M tokens, `tier: go` / `label: Go/GOAT` ("Available on Go and above"). `intelligence` omitted ("not yet scored").
  - `xiaomi/mimo-v2.6-pro-ultraspeed` — "MiMo V2.6 Pro UltraSpeed", same 1,048,576 context, Vision on (it is billed as the "low-latency serving tier of MiMo V2.6 Pro", i.e. the same model behind a faster tier), protocol `openai`, no `efforts`, $4.35 / $8.70 per 1M tokens, `tier: goat` / `label: GOAT` ("Available on GOAT and above").
  - `xiaomi/mimo-v2.6-flash` — "MiMo V2.6 Flash", 1,048,576 context, Vision on ("efficient multimodal agentic coding"), protocol `openai`, no `efforts`, $0.14 / $0.28 per 1M tokens, `tier: go` / `label: Go/GOAT`.
  - The three MiMo entries use `maxTokens: 65536`, the value every DSH `CATALOG` entry already carries (the extension's `staticInfo` derives 131,072 for a non-Claude/Qwen/Kimi/Gemini id, which `docs/models.md` records in its max-output column). No `discount` values were invented — `commandcode.ai/models` shows no deal row for the four models.
- This release carries the catalog change only: `main` was already at the v0.1.21 tag, with no unreleased commits from the 30-minute idle loop to fold in. The sibling DSH plugin ships the same catalog change as v0.1.11, whose bump additionally folds in its four idle commits (align the `@deepseek-ai/*` peer ranges with harness 0.1.6-alpha.2, declare the type-only `@deepseek-ai` imports with correct peer ranges, migrate the settings card to the `settings.models.provider-card` slot, and reduce the usage badge to the quota-only rendering with the auto-switch UI removed).
- `tests/model-catalog.test.ts` pins `FALLBACK_MODELS` at 77 (was 73), and `docs/models.md` plus the `README.md` family tables carry the four ids — the README's Anthropic row gains `claude-opus-5-5` and its Other Partners row gains the two paid MiMo V2.6 ids (the Xiaomi family had no README row at all until now).

## [0.1.21] - 2026-09-21

### Added

- Catalog sync with the live provider API, which now serves 73 models (`stepfun/Step-5-Preview`, `xai/grok-4.7`); both catalogs gain the two ids. `xai/grok-4.7`: vision on (`commandcode.ai/models/grok-4-7` lists Image input and 500K context, "Available on GOAT and above", $2 / $6 per 1M tokens), efforts `low/medium/high/xhigh` and `defaultEffort: medium` follow the `grok-4.6` sibling, intelligence omitted because the page is not yet scored. `stepfun/Step-5-Preview`: vision on and efforts `low/medium/high` taken from StepFun's official model docs (1M context, text/image input, 64k max output → `maxTokens: 65536`, `reasoning_effort` levels), prices $0.99 / $2.82 converted from the published ¥7 / ¥20 per 1M tokens at the same rate as the `Step-3.7-Flash` entry; Command Code does not publish a page for it yet, so its tier follows the stepfun family (`go`). `PROTOCOL_MAP` carries both ids as `openai`.
- `tests/model-catalog.test.ts` pins `FALLBACK_MODELS` at 73, and `docs/models.md` plus the `README.md` family tables carry the two ids.

## [0.1.20] - 2026-09-19

### Changed

- Catalog sync with the live provider API, which still serves 71 models but swapped one id: `meituan/LongCat-2.0:free` is gone and `meituan/LongCat-2.0` is new. Command Code moved LongCat 2.0 off the free tier onto Go — `commandcode.ai/models/longcat-2-0` lists it at $0.30 / $1.20 per 1M tokens with cache reads at $0.006/M and an effective agent-loop input rate of about $0.09/M, and its plan row reads "Available on Go and above". Both catalogs the drift gate holds together (this repo's `src/constants.ts` and `commandcode-goat-dsh-provider/src/catalog/data.ts`) now carry the paid id; the DSH `CATALOG` entry moves `tier` `free` → `go`, `label` `Free` → `Go/GOAT`, `inputPrice` / `outputPrice` `'free'` → `0.30` / `1.20`, and gains the `intelligence` of 19.7 that the model page publishes.
- Capabilities were re-confirmed against the model page instead of carried over from the free id, and both come out unchanged. Its modality row is **Text input / Text output** with no **Image input**, so the entry stays text-only and out of `VISION_SET`. The **Reasons before answering** marker is present, but the model record's `reasoningEfforts` list is empty, so the entry keeps no `efforts`, stays out of `EFFORTS_MAP` and offers no effort picker — exactly how the free id was treated. The id does not start with `claude-`, so `PROTOCOL_MAP` keeps it on `openai`, which is also the only endpoint the API advertises for it (`/chat/completions`).
- `maxTokens` stays at 65,536 rather than the 131,072 this repo's `staticInfo` derives for a non-Claude/Qwen/Kimi/Gemini id. `GET /provider/v1/models` serves only `id` / `name` / `context_length` and the model page publishes no maximum-output figure, so the conservative value already shipped for this model — and already used by every other `CATALOG` entry (`DEFAULT_MAX_OUTPUT_TOKENS`) — was kept instead of guessed upward. `docs/models.md` continues to record the extension's derived 131,072 in its max-output column.
- `src/provider.ts`: the comment that used `meituan/LongCat-2.0:free` as its example of a real vendor id containing `:` now points at `inclusionai/ling-3.0-flash-sante:free`, which the API still serves. The guard itself is id-agnostic and unchanged.
- This release carries the catalog change only: `main` was already at the v0.1.19 tag, with no unreleased commits from the 30-minute idle loop to fold in. The sibling DSH plugin ships the same catalog change as v0.1.9, whose bump additionally folds in its two idle commits (drop a reasoning effort the failover target cannot use, and default `fallbackToFree` to `false` together with the laguna `maxTokens` correction).
- `tests/model-catalog.test.ts` keeps `FALLBACK_MODELS` pinned at 71 because the swap is one-for-one, and `docs/models.md` plus the `README.md` family table carry the new id. Suite total is 14 suites / 217 tests (unchanged). `bun run check:models` is clean at 71 live / 71 VS Code / 71 DSH models.

## [0.1.19] - 2026-09-18

### Added

- Catalog sync with the live provider API, which gained two ids since v0.1.18 and now serves 71 models. Both are curated into the two catalogs that the drift gate holds together (this repo's `src/constants.ts` and `commandcode-goat-dsh-provider/src/catalog/data.ts`) and land here as `OFFICIAL_MODELS` + `VISION_SET` + `EFFORTS_MAP` + `PROTOCOL_MAP` rows:
  - `z-ai/glm-5.3-flashx` — "GLM-5.3 FlashX", 1M context, Vision, Reasoning `low, high, max`, $0.37 / $1.25 per 1M tokens, Go and above. Z.AI's parameter reference documents `reasoning_effort` for GLM-5.2 and above with the values `low`, `high` and `max`, and its GLM-5.3-Flash/FlashX page lists image input and `reasoning_effort: max` as the recommended setting, so the level set is the vendor's. The default effort follows `z-ai/glm-5.3-flash` (`high`) instead of the vendor default (`max`): `defaultEffort` records Command Code's choice for a family, and the two GLM-5.3 entries stay consistent.
  - `Qwen/Qwen3.8-Omni-Flash` — "Qwen 3.8 Omni Flash", 1M context, Vision, Reasoning `low, medium, xhigh`, $0.15 / $0.47 per 1M tokens, Go and above. Alibaba's Qwen3.8 guidance names `xhigh`, `medium` and `low` as the supported `reasoning_effort` levels with `xhigh` as the vendor default; the entry reuses the Qwen3.8 family's `low, medium, xhigh` and `medium` default already carried by Qwen 3.8 Max / Max 0902 / Flash / 27B, for the same reason.
- This release carries the catalog change only: `main` was already at the v0.1.18 tag, with no unreleased commits from the 30-minute idle loop to fold in.

### Changed

- `GET /provider/v1/models` serves only `id`, `name` and `context_length`, so the capabilities above come from `commandcode.ai/models` (capability labels **Text input, Vision, Reasoning**) and the vendor docs. `commandcode.ai/models` publishes no intelligence index for either model ("not yet scored"), so no `intelligence` value was invented and nothing derived from it moved.
- `maxTokens` stays at the family default the sibling entries already use (65,536). Z.AI documents 128K maximum output for GLM-5.3-Flash/FlashX, so the static value is a conservative under-estimate rather than the vendor ceiling; raising it is a separate change.
- `tests/model-catalog.test.ts` pins `FALLBACK_MODELS` at 71 (was 69), and `docs/models.md` plus the `README.md` family table carry both ids. Suite total is 14 suites / 217 tests (test count unchanged). `bun run check:models` is clean at 71 live / 71 VS Code / 71 DSH models.

## [0.1.18] - 2026-09-17

### Fixed

- `bun run check:models`: `dshCatalogBlock()` no longer reads a helper as catalog code when the DSH `CATALOG` close is written in a shape its pattern does not recognise. The locator took the first column-0 `]` line after the declaration, so an unrecognised close (an indented `  ] as const`, a trailing `// ...`) let the scan run on to the next literal's bracket — the following helper's `]` — and the returned slice then held helper code. The row guards added in 0.1.17 flag any line inside the block that opens a row (`{`) without matching the row regex, so the helper's indented `  {` was reported as `malformed CATALOG row`, naming code that has nothing to do with the catalog's shape; and a row-shaped one-liner down there would have joined the catalog without a word. The rows are indented, so any other column-0 line above the close says the literal ended before it: the scan stops there and throws `cannot locate the close of the CATALOG literal` instead of reading on, while the literal's own column-0 comments (`//`, `/*`, `*`) are stepped over. The live path is unchanged: `bun scripts/check-live-models.ts --json` exits 0 with 69/69/69 models and no drift.
- `tests/check-live-models.test.ts`: the unrecognised-close-plus-helper case now pins the catalog as the culprit (`cannot locate the close of the CATALOG literal`) instead of accepting the `malformed CATALOG row` thrown at the helper, which is what the locator did when it read past the literal; a new case pins a column-0 section divider inside the literal as readable, so the guard that stops the scan cannot reject the literal's own comments. Suite total is 14 suites / 217 tests (was 216 at 0.1.17).

## [0.1.17] - 2026-09-16

### Added

- `tests/check-changelog.test.ts` (10 cases) plus `scripts/changelog.ts`: the release check that `bun run package:vsix` runs first had no test — `scripts/check-changelog.ts` ends in `process.exit`, so importing it from a test runs the gate and kills the Jest worker. The pure half now lives in `scripts/changelog.ts`, the same split as `scripts/model-catalog.ts` for the drift gate: `hasChangelogEntry(version, changelog)` and the new `findChangelogProblems(changelog)`, both taking text, while `check-changelog.ts` keeps the file I/O and the exit codes. The first case pins the heading match against this repo's own `package.json` + `CHANGELOG.md`, so a reflow that stops the regex finding the shipping version fails the suite instead of only failing at package time; the rest cover the accepted spacing variants, the rejections (`0.1.160` / `0.1.1` / `###` heading / inline mention / `[Unreleased]`), the semver build suffix, same-day releases and numbering gaps staying clean, and the three failure messages.
- `tests/check-live-models.test.ts`: 9 cases for the drift gate's parsers — a row a prettier reflow splits across lines on both sides (`OFFICIAL_MODELS` and `CATALOG`), the `CATALOG` block ending at the literal's close rather than at the helpers after it, a bracket closed inside a row not cutting the block short, and the `] as const satisfies T` close. Suite total is 14 suites / 216 tests (was 13 / 197 at 0.1.16).

### Changed

- The drift gate reads the DSH `CATALOG` literal only: `dshCatalogBlock()` slices from `export const CATALOG` to the literal's own close — the only line that opens with `]` at column 0 and holds nothing after it (`]`, `] as const`, `] as const satisfies T`, `];`) — and both `parseDshCatalog` and `parseDshCapabilities` read that slice. The block used to run to the end of the file, so the row guards also covered the helpers after the literal, where an array of multi-line objects threw `malformed CATALOG row` at code with nothing to do with the catalog and a row-shaped one-liner was silently added to it. Sharing the locator also makes `parseDshCapabilities` throw on a missing `CATALOG` instead of returning an empty map. A close the pattern cannot read throws `cannot locate the close of the CATALOG literal` instead of falling back to the end-of-file scan. Latent, not broken: the sibling DSH `src/catalog/data.ts` closes at line 114 with `] as const` and has 0 lines opening with `{` after it.

### Fixed

- `bun run check:models` no longer reads an unreadable catalog row as filler: a line inside the catalog block that opens a row (`[` after trim for `OFFICIAL_MODELS` in `src/constants.ts`, `{` for the DSH `CATALOG`) but does not match the row regex now throws the same `malformed OFFICIAL_MODELS row` / `malformed CATALOG row` error as a row that matches without a name or context window. Reflowing one row into prettier's wrapped shape used to drop it silently — `parseDshCatalog` and `parseDshCapabilities` returned 68 entries where the DSH catalog ships 69, `parseVsceCatalog` 68 where the extension ships 69 — and the gate then reported that row as "NEW — in live API, missing from both catalogs", sending the daily watch after a model already sitting in the file. The parser suite pinned the VS Code side against `FALLBACK_MODELS`, but the gate runs on a timer with no test behind it; only the `entries.size === 0` guard stood between a reflow and a quietly shorter catalog. The live path is unchanged: `bun scripts/check-live-models.ts --json` exits 0 with 69/69/69 models and no drift.
- `bun run package:vsix`'s release check no longer passes a CHANGELOG whose version history is unreadable: `findChangelogProblems` fails the gate (exit 1, same banner style) on a version whose section appears twice — how a rebase that lands two version bumps on the same number goes unnoticed — a version heading below an older one, and a section dated after the newer section above it. Same-day releases and gaps in the numbering stay allowed. The extracted heading match also fixes a latent bug: only dots were escaped before, so a semver build suffix (`0.1.17+build.1`) was read as a quantifier and could never match its own heading.

## [0.1.16] - 2026-09-15

### Added

- `tests/check-live-models.test.ts` (10 cases) plus `scripts/model-catalog.ts`: the drift gate's five catalog parsers (`parseVsceCatalog`, `parseDshCatalog`, `parseVsceCapabilities`, `parseDshCapabilities`, `compareCapabilities`/`compare`) moved out of `check-live-models.ts` into a module that takes source text and throws instead of calling `die()`; `check-live-models.ts` keeps the I/O. Two cases pin the parsers against this extension's own tables — `parseVsceCatalog` must return exactly `FALLBACK_MODELS` and `parseVsceCapabilities` exactly its capabilities — so a prettier reflow of the `OFFICIAL_MODELS` literal, which the regexes read line by line, fails the suite instead of quietly shrinking the catalog. Remaining cases cover the DSH fixture shapes, the loud failures (malformed row, missing block, zero rows) and both comparators. The live path is behaviour-neutral: `--json` output is byte-identical (69 live models, no drift, exit 0).

### Changed

- `scripts/` are now gated: new `tsconfig.scripts.json` (noEmit, module preserve) is chained into `compile`, and `lint` / `lint:fix` / `format` cover `scripts/`, so `check-changelog.ts` (the release check `package:vsix` runs) and the 13.5 KB drift gate can no longer carry type errors or formatting drift unnoticed. The new typecheck immediately caught one real error — `check-live-models.ts` passed `ApiModel[] | { error: string }` to `compare()` because the guard tested `report.ok`, a boolean control-flow analysis cannot map back to the union — fixed by spelling the same test `"error" in live`. The 26 pre-existing prettier errors in `scripts/` are resolved by formatting only (drift-gate `--json` stdout/stderr byte-identical). `.vscodeignore` keeps the new dev config out of the shipped VSIX.
- Jest now sees untested `src` modules: `roots` gained `<rootDir>/src` so `collectCoverageFrom: ["src/**/*.ts"]` reports a module no test imports yet at 0% instead of leaving it out of the file list and the totals (CoverageReporter._addUntestedFiles walks `context.hasteFS`, which `roots` scopes). All 18 `src/**/*.ts` files are already reached through tests, so today's totals are unchanged (77.97 / 61.84 / 82.65 / 78.72).
- `publish.yml` publishes only from a `v*` tag: the Marketplace step is guarded by `if: startsWith(github.ref, 'refs/tags/v')`, so a manual `workflow_dispatch` run now validates the build up to the VSIX and stops, instead of reaching `vsce publish` with a version already on the Marketplace and failing with "already exists". The extension stays VS Code Marketplace only (not Open VSX).
- `scripts/daily-model-watch.sh`: the header states the release policy — releases (version bump + tag push) belong to this daily job and `daily-pi-provider-sync.sh`, the 30-minute idle loop does not publish unless a backlog item says so, and this extension ships to the VS Code Marketplace only. Its agent prompt now also tells the CHANGELOG to cover the unreleased idle commits that ride along in one version ("what this version shipped" stays readable after the fact). The gate itself stays on catalog drift only: the "also release accumulated commits" trigger was reverted, so only the CHANGELOG instruction from that change survives.

### Fixed

- `.vscodeignore`: added `logs/**`, so a locally built VSIX no longer carries `logs/daily-model-watch.log` / `logs/daily-model-watch.service.log` (`vsce ls` 28 → 26 entries; `package:vsix` reports 28 files, was 30, with no `logs/` entry). CI-built artifacts were unaffected — both files are untracked and `*.log` is gitignored, so a CI checkout never has them.
- `.vscodeignore`: dropped the dead exclusion for `images/opencode_go_provider_summary.png`, an image deleted earlier and referenced nowhere else in the working tree; the line excluded nothing. `vsce ls` output is unchanged (26 entries) and all three real images remain in the artifact.

## [0.1.15] - 2026-09-12

### Fixed

- Removed the dead `#!/usr/bin/env node` shebang from `scripts/check-live-models.ts`. No caller ever executes the file directly: its mode is `0600`, so `test -x` fails and `./scripts/check-live-models.ts` exits 126 "Permission denied", verified here. Both real callers go through bun — `package.json`'s `"check:models": "bun scripts/check-live-models.ts"` and `scripts/daily-model-watch.sh:48` (`bun run check:models`) — and the sibling `scripts/check-changelog.ts`, also non-executable and also bun-run, carries no shebang at all. The line was worse than redundant: it named the interpreter this repo cannot usefully use, since node 22.23.2 prints `MODULE_TYPELESS_PACKAGE_JSON` for this ESM-syntax file in a CommonJS package (see 0.1.12). Rewriting it to `#!/usr/bin/env bun` was rejected for the same reason — a non-executable file cannot use a shebang — so the line is deleted rather than retargeted. Verified behaviour-neutral: `bun run check:models --json` emitted byte-identical JSON before and after (exit 0, 69 live models, no drift), and `bun scripts/check-live-models.ts --json --repo <dsh>` still exits 0. No dependency, workflow or runtime behaviour changed.

## [0.1.14] - 2026-09-12

### Fixed

- Docs: the closing note in `docs/model-sync.md` claimed the drift gate "also runs … inside CI's `ci.yml` via `package:vsix`". `package:vsix` is `bun run check-changelog && bun run compile && vsce package`, and no workflow has a `check:models` step — `ci.yml`, `publish.yml` and `pages.yml` were read end to end, and the only callers in the repo are `scripts/daily-model-watch.sh` and a manual `bun run check:models`. The note now states the gate runs only by hand and in the daily watch, which is what the paragraph below it (no scheduled CI-side drift job: the comparison needs the sibling DSH checkout, present only on homepi) already implied. The same sentence's stale "timer below" — section 6 describes the timer above it — is corrected to "above". No script, workflow, or runtime behaviour changed.

## [0.1.13] - 2026-09-12

### Fixed

- CI/Publish: install with `--frozen-lockfile` (`bun install --frozen-lockfile --ignore-scripts`). The committed `bun.lock` is now the only dependency set CI and a tagged release install. With bun 1.4.0 a plain `bun install` resolves from the lockfile when the two files agree — verified here: `bun install --frozen-lockfile --ignore-scripts --dry-run` exits 0 against the committed lock — but when `package.json` and the lockfile drift it exits 0 anyway and rewrites the lock, so CI reported green while installing a set no committed file records. Reproduced in a scratch copy: pinning `prettier` to `3.9.5` against a lock holding `3.9.6` rewrote `bun.lock` (sha256 `c6c8cbb6…` → `2095d3b9…`) under a plain install, while the same drift with the flag exits 1 with `error: lockfile had changes, but lockfile is frozen`. Both workflows now match the sibling repos that already pass the flag (`commandcode-goat-dsh-provider`, `inline-sql-toolkit`, `noteeees`, `nvidia-nim-provider`, `goen-net`). `docs/model-sync.md` section 4 updated to state the frozen install; no lockfile or dependency changed.

## [0.1.12] - 2026-09-12

### Fixed

- Docs: `docs/model-sync.md` section 1 and the usage header of `scripts/check-live-models.ts` now document the drift gate as `bun run check:models` instead of `node scripts/check-live-models.ts`. Node 22.23.2 does run the script (exit 0, verified), but it prints `MODULE_TYPELESS_PACKAGE_JSON` on every invocation because the file is ESM syntax in a package without `"type": "module"` — and that field cannot be added here, since the extension is compiled to CommonJS. Every other caller already uses bun (README, `package.json`, `scripts/daily-model-watch.sh`, CI pin 1.4.0), so the two stale command lines were the only place a reader was pointed at the warning-producing form. No script behaviour or invocation changed.

## [0.1.11] - 2026-09-12

### Changed

- CI/Publish: pin `bun-version` to **1.4.0** (was 1.3.8) so both workflows run the same toolchain as this checkout, matching the DSH sibling repo. `bun.lock` here is still `lockfileVersion: 1` and 1.4.0 keeps it that way (`bun install` and `bun add` both leave it untouched), but a lockfile regenerated from scratch is `lockfileVersion: 2`: `bunx bun@1.3.8` against that file fails `--frozen-lockfile` with `Unknown lockfile version`, and without `--frozen-lockfile` — which is what these workflows run — it merely warns "Ignoring lockfile", re-resolves from `package.json` and rewrites the lock, so the committed pins silently stop being what CI installs. 1.4.0 reads both formats, so the pin no longer depends on nobody regenerating the lockfile. `docs/model-sync.md` section 4 updated to match; no lockfile or dependency changed.

## [0.1.10] - 2026-09-12

### Fixed

- `docs/model-sync.md`: the bun-pin note in section 3 ("pins **bun 1.4.0** … this repo's `bun.lock` is `lockfileVersion: 2`") describes the **DSH sibling repo's** CI, but read from this checkout "this repo" looks like the extension repo, which pins `bun 1.3.8` in `ci.yml`/`publish.yml` against a `lockfileVersion: 1` lockfile. The paragraph now names the DSH repo explicitly, and section 4 states this repo's opposite case. Both sides were verified rather than assumed: the DSH `ci.yml` pins `1.4.0` with a `lockfileVersion: 2` lockfile, and bun 1.4.0 keeps this repo's lockfile at `lockfileVersion: 1` (unchanged after `bun install` and after `bun add`), so no version pin or lockfile changed here.

## [0.1.9] - 2026-09-12

### Changed

- Pages deploy: bump `actions/configure-pages` v5 to v6, `actions/deploy-pages` v4 to v5 and `actions/upload-pages-artifact` v3 to v5 so every step runs on its native Node.js 24 runtime. All three previous pins declared `runs.using: node20` (v3 of `upload-pages-artifact` also pulled in `actions/upload-artifact@v4`), which made GitHub print the "Node.js 20 is deprecated … forced to run on Node.js 24" annotation on every Pages run (e.g. run 34684833813). Inputs used here (`path: docs/`) and the `steps.deployment.outputs.page_url` output are unchanged, and `docs/` contains no dotfiles, so the v4 hidden-file default does not apply.

## [0.1.8] - 2026-09-12

### Changed

- CI: bump `actions/upload-artifact` from v4 to v7 so the coverage upload runs on its native Node.js 24 runtime. v4 declares `runs.using: node20`, which made GitHub print the "Node.js 20 is deprecated … forced to run on Node.js 24" annotation on every CI run (e.g. run 34679722959); v5 still declares `node20`, so only v6+ clears it. No change to the uploaded `coverage-report` artifact or its retention.

## [0.1.7] - 2026-09-12

### Changed

- Daily model watch: document `logs/daily-model-watch.service.log` as the canonical service log. The unit writes stdout/stderr there with `StandardOutput/StandardError=append:`, which bypasses journald — `journalctl --user -u daily-model-watch.service` records only the unit start/finish lines — so the stale "journald is canonical" comment in the unit and the playbook now match reality. No runtime behaviour change.

## [0.1.6] - 2026-09-12

### Changed

- Daily model watch (`scripts/daily-model-watch.sh`): mirror the `~/bin/dsh-headless-route` decision to the service log (`logs/daily-model-watch.service.log`) as a single `model route:` line. Previously that reasoning only reached the transcript, so the service log alone could not tell whether a daily run booted on Go or goat.

## [0.1.5] - 2026-09-10

### Added

- Sync catalog with live API (`GET /provider/v1/models`, 69 models): add `deepseek/deepseek-v4.1-flash` (DeepSeek V4.1 Flash): 1M context, OpenAI protocol, OpenAI reasoning efforts `high`/`max`, vision-capable. Previously it appeared as an unknown model with all capabilities disabled.

## [0.1.4] - 2026-09-10

### Added

- Sync catalog with live API (`GET /provider/v1/models`, 68 models): add `inclusionai/ling-3.0-flash-sante:free` (Ling 3.0 Flash Sante, 262,144 context, text-only free tier). Previously it appeared as an unknown model with all capabilities disabled.

### Fixed

- Align static context windows with the live API (12 models: Step 3.5 Flash, Kimi K2.5/K2.6/K2.7 Code HighSpeed, GLM-5/5.1, MiniMax M2.5/M2.7, Qwen 3.6 Plus/Max Preview, Inkling, Tencent Hy3).
- Refresh display names to match the live API: DeepSeek V4 Pro/Flash `(latest)`, DeepSeek V4 Flash Vision `(exp)`, Kimi K2.7 Code HighSpeed, Tencent Hy3, Laguna S 2.1.

## [0.1.3] - 2026-09-05

### Added

- Sync catalog with live API (`GET /provider/v1/models`, 67 models): add `claude-fable-5-1`, `google/gemini-3.8-flash`, `meta/muse-spark-1.3` (+contributor), `Qwen/Qwen3.8-Max-0902`, `meituan/LongCat-2.0:free`. Previously they appeared as unknown models with all capabilities disabled.
- Guard `resolveApiModelId` so registered ids containing `:` (e.g. `meituan/LongCat-2.0:free`) are sent verbatim instead of being truncated as IDE variant suffixes.

### Removed

- Drop `minimax/minimax-m2.7-free` and `minimax/minimax-m3-free` from the static catalog (no longer served by the API).

## [0.1.2] - 2026-08-31

### Added

- Add `deepseek/deepseek-v4-flash-fast` (DeepSeek V4 Flash Fast): low-latency V4 Flash deployment, 1M context, OpenAI protocol, OpenAI reasoning efforts `high`/`max`, text-only. Available on Go plan and above (per [Command Code model page](https://commandcode.ai/models/deepseek-v4-flash-fast)).

## [0.1.1] - 2026-08-30

### Fixed

- Sync model catalog from DSH (`commandcode.ai/docs` via `pnpm generate:knowledge`): replace regex-guessed vision/thinking/efforts with explicit `VISION_SET`/`EFFORTS_MAP`/`PROTOCOL_MAP`. Fixes MiniMax duplicate display name (now `MiniMax M3 (Free)`), corrects thinking levels per docs (Claude/Gemini/GPT with proper efforts, Kimi-K3/MiniMax/Step without thinking, GLM escaping bug fixed).
- Regenerate `docs/models.md` from authoritative catalog.

## [0.1.0] - 2026-08-30

### Added

- Initial release of Command Code GOAT Provider for GitHub Copilot in VS Code.
- Language model provider registration under vendor `commandcode-goat`.
- Official Command Code model catalog support (62 models including Claude 5/4.6/4.8/4.7, DeepSeek V4, Kimi K3/K2.7, GLM 5.3, MiniMax M3, Qwen 3.8/3.7, Gemini, Step, Tencent Hy4, Grok 4.6/4.5, Muse Spark, and more).
- Dual protocol routing: Anthropic `/messages` format for Claude models and OpenAI `/chat/completions` format for other models.
- SecretStorage integration for `commandcode-goat.apiKey` with on-change model refresh.
- Dynamic model discovery from `GET https://api.commandcode.ai/provider/v1/models` with static capability fallback and non-selectable fallback for unknown models.
- Zero Data Retention (ZDR) mode toggle (`commandcode-goat.enableZdr`) sending `x-cmd-zdr: 1`.
- Comprehensive error normalization for standard and `success: false` envelopes, 401/403 API key guidance, 422 ZDR rejection, 429 rate limits, 400 token limits, and 5xx failures.
- Native streaming response parts, fragmented tool call assembly, thinking/reasoning parts, and silent retry logic for empty or truncated responses.
- Management commands: `Command Code GOAT: Manage API Key`, `Command Code GOAT: Toggle Debug Logging`, `Command Code GOAT: Open Debug Log`.
