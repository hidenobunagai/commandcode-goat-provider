import * as vscode from "vscode";
import {
  getDataPartTextValue,
  getTextPartValue,
  getToolCallInfo,
  getToolResultEntries,
  type LegacyPart,
} from "./message-parts";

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
      }
    }
  }

  return total;
}
