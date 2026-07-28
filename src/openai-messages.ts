import type OpenAI from "openai";

export function appendSkippedOpenAIToolResults(
  messages: OpenAI.ChatCompletionMessageParam[],
  toolCalls: readonly OpenAI.ChatCompletionMessageToolCall[],
  reason: string,
): void {
  for (const toolCall of toolCalls) {
    messages.push({
      role: "tool",
      tool_call_id: toolCall.id,
      content: reason,
    });
  }
}
