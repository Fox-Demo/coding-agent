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
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const userMessage = await rl.question("\u001b[94mYou\u001b[0m: ");
  rl.close();
  return userMessage;
}

function showAgentMessage(message: string): void {
  console.log(`\n\u001b[93mClaude\u001b[0m: ${message}\n`);
}

async function getToolConsent(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const consent = await rl.question(
    `\n\u001b[92mTool request\u001b[0m: ${message}\n` +
      "\u001b[93mClaude\u001b[0m: Continue? [yes]: ",
  );
  rl.close();
  return consent === "" || consent.toLowerCase() === "yes";
}
