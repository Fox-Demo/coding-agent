import type { ToolDefinition } from "../types.js";
import { readFileTool } from "./readFile.js";
import { listFilesTool } from "./listFiles.js";

// Add editFile here as you follow the article.
export const tools: ToolDefinition[] = [readFileTool, listFilesTool];
