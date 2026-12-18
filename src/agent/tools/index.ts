import type { ToolDefinition } from "../types.js";
import { readFileTool } from "./readFile.js";
import { listFilesTool } from "./listFiles.js";
import { editFileTool } from "./editFile.js";
import { readFolderTool } from "./readFolder.js";

export const tools: ToolDefinition[] = [
  readFileTool,
  listFilesTool,
  editFileTool,
  readFolderTool,
];
