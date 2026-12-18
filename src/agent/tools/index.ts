import type { ToolDefinition } from "../types.js";
import { readFileTool } from "./readFile.js";

// Add listFiles and editFile here as you follow the article.
export const tools: ToolDefinition[] = [readFileTool];
