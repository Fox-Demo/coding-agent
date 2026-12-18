import Anthropic from "@anthropic-ai/sdk";
import * as readline from "readline/promises";
import { Agent } from "./agent/agent.js";
import { tools } from "./agent/tools/index.js";

main();

async function main() {
  // Reads ANTHROPIC_API_KEY from the environment (.env is loaded by `pnpm agent`).
  const client = new Anthropic();
  const agent = new Agent(
    client,
    getUserMessage,
    showAgentMessage,
    getToolConsent,
    tools,
  );
  await agent.run();
}

async function getUserMessage(): Promise<string> {
  return ask("\u001b[94mYou\u001b[0m: ");
}

function showAgentMessage(message: string): void {
  console.log(`\n\u001b[93mClaude\u001b[0m: ${message}\n`);
}

async function getToolConsent(message: string): Promise<boolean> {
  const consent = await ask(
    `\n\u001b[92mTool request\u001b[0m: ${message}\n` +
      "\u001b[93mClaude\u001b[0m: Continue? [yes]: ",
  );
  return consent === "" || consent.toLowerCase() === "yes";
}

async function ask(prompt: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return await rl.question(prompt);
  } catch (error) {
    // ctrl-c while waiting for input rejects with AbortError; exit quietly
    // instead of letting Agent.run's catch swallow it and loop again.
    if (error instanceof Error && error.name === "AbortError") {
      console.log();
      process.exit(0);
    }
    throw error;
  } finally {
    rl.close();
  }
}
