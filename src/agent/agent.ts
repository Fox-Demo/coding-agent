import Anthropic from "@anthropic-ai/sdk";
import type { ToolDefinition } from "./types.js";

const MODEL = "claude-sonnet-5";

export class Agent {
  constructor(
    private client: Anthropic,
    private getUserMessage: () => Promise<string>,
    private showAgentMessage: (message: string) => void,
    private getToolConsent: (message: string) => Promise<boolean>,
    private tools: ToolDefinition[],
  ) {}

  async run() {
    const conversation: Anthropic.Beta.BetaMessageParam[] = [];
    console.log("Chat with Claude (use 'ctrl-c' to quit)");

    let readUserInput = true;
    while (true) {
      if (readUserInput) {
        conversation.push({
          role: "user",
          content: await this.getUserMessage(),
        });
      }

      try {
        const result = await this.runInference(conversation);

        // Push the full content (incl. thinking blocks) back, not just the text.
        conversation.push({ role: result.role, content: result.content });

        if (result.stop_reason === "refusal") {
          this.showAgentMessage("(request declined)");
          readUserInput = true;
          continue;
        }

        const toolResults: Anthropic.Beta.BetaToolResultBlockParam[] = [];

        // 收集這一輪所有的工具結果
        for (const block of result.content) {
          switch (block.type) {
            case "text":
              this.showAgentMessage(block.text);
              break;
            case "tool_use":
              toolResults.push(
                await this.executeTool(block.id, block.name, block.input),
              );
              break;
          }
        }

        if (toolResults.length === 0) {
          readUserInput = true;
          continue;
        }
        readUserInput = false;
        conversation.push({ role: "user", content: toolResults });
      } catch (error) {
        console.error("Error:", error);
        // Drop the unanswered user turn so the conversation stays valid.
        if (readUserInput) conversation.pop();
        readUserInput = true;
      }
    }
  }

  private runInference(
    conversation: Anthropic.Beta.BetaMessageParam[],
  ): Promise<Anthropic.Beta.BetaMessage> {
    const tools: Anthropic.Beta.BetaTool[] = this.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.input_schema,
    }));

    return this.client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      messages: conversation,
      tools,
      // Server-side refusal fallback: re-runs a declined request on Anthropic's recommended model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  }

  private async executeTool(
    id: string,
    name: string,
    input: unknown,
  ): Promise<Anthropic.Beta.BetaToolResultBlockParam> {
    const tool = this.tools.find((t) => t.name === name);
    if (!tool) {
      return {
        tool_use_id: id,
        type: "tool_result",
        content: "tool not found",
        is_error: true,
      };
    }

    const msg = `${name}(${JSON.stringify(input)})`;
    if (!(await this.getToolConsent(msg))) {
      return {
        tool_use_id: id,
        type: "tool_result",
        content: "User did not consent to tool execution",
        is_error: true,
      };
    }

    try {
      return {
        tool_use_id: id,
        type: "tool_result",
        content: await tool.func(input),
      };
    } catch (error) {
      return {
        tool_use_id: id,
        type: "tool_result",
        content: error instanceof Error ? error.message : String(error),
        is_error: true,
      };
    }
  }
}
