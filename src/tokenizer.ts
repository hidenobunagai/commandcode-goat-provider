import * as vscode from "vscode";
import {
  countToolResultImages,
  extractImageData,
  getDataPartTextValue,
  getTextPartValue,
  getToolCallInfo,
  getToolResultEntries,
  type LegacyPart,
} from "./message-parts";

/**
 * Flat token estimate for one image part.
 *
 * Vision models charge for images by size/detail (tiling or dimension
 * formulas), typically from a few hundred tokens for a small image up to
 * roughly 1,500 for a large screenshot.  At this layer only the encoded
 * bytes and MIME type are available — not the pixel dimensions — and the
 * byte size is a poor proxy (a large flat-colour screenshot compresses to
 * very few bytes but is still charged by its dimensions).  A flat 1,024
 * tokens is a conservative middle value: it keeps image-heavy
 * conversations from being estimated at near zero, without claiming a
 * precision the inputs cannot support.
 */
export const IMAGE_TOKEN_ESTIMATE = 1024;

/**
 * CJK and full-width characters.  Modern tokenizers typically encode these at
 * roughly one token per character (or more), so they must not be estimated at
 * the Latin-text rate of ~2 chars per token — doing so undercounts
 * Japanese/Chinese/Korean input by about half and can let over-limit requests
 * slip through to the API.
 */
const CJK_CHAR_PATTERN =
  /[\u1100-\u11FF\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFF60\uFFE0-\uFFE6]/;

/**
 * Estimate tokens for a piece of text.
 * - CJK / full-width characters count as ~1 token each.
 * - All other characters count as ~1/2 token each (the historical behavior of
 *   this estimator for Latin-heavy text).
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  let cjkCount = 0;
  let otherCount = 0;
  for (const ch of text) {
    if (CJK_CHAR_PATTERN.test(ch)) {
      cjkCount += 1;
    } else {
      otherCount += 1;
    }
  }
  return cjkCount + Math.ceil(otherCount / 2);
}

/** Serialise a tool-call input for estimation; never throws on circular values. */
function stringifyForEstimate(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

export function estimateMessagesTokens(
  messages: readonly { content: (vscode.LanguageModelInputPart | LegacyPart)[] }[],
): number {
  let total = 0;

  for (const message of messages) {
    for (const part of message.content) {
      const textValue = getTextPartValue(part) ?? getDataPartTextValue(part);
      if (textValue !== undefined) {
        total += estimateTokens(textValue);
        continue;
      }

      // Image parts were previously counted as zero tokens, even though
      // every vision model charges hundreds of tokens or more for an
      // image.  That undercount feeds the same consumers as the tool-part
      // undercount below — VS Code's token accounting and GOAT Auto's
      // escalation to a larger-context model — so a conversation built
      // around screenshots could be sent to a model whose window it did
      // not actually fit in, and an image-only message estimated to 0.
      if (extractImageData(part)) {
        total += IMAGE_TOKEN_ESTIMATE;
        continue;
      }

      // Tool calls and tool results carry most of the context in agent
      // mode (file contents, terminal output, call arguments), but they
      // were previously counted as zero tokens.  That undercount feeds
      // both VS Code's token accounting and GOAT Auto's escalation to a
      // larger-context model, so a tool-heavy conversation could be sent
      // to a model whose window it did not actually fit in.
      const toolCall = getToolCallInfo(part);
      if (toolCall) {
        total += estimateTokens(toolCall.name ?? "");
        if (toolCall.args !== undefined) {
          total += estimateTokens(stringifyForEstimate(toolCall.args));
        }
        continue;
      }

      for (const entry of getToolResultEntries([part])) {
        total += estimateTokens(entry.content);
        // Images embedded in a tool result (screenshots, image-reading
        // tools) are part of the conversation context just like top-level
        // image parts, so each adds the same flat estimate.  Without this
        // their only contribution was the short placeholder text the
        // conversion substitutes for them — and, before that placeholder
        // existed, a JSON dump of their bytes whose size scaled with the
        // encoded image instead of its token cost.
        total += countToolResultImages(part) * IMAGE_TOKEN_ESTIMATE;
      }
    }
  }

  return total;
}
