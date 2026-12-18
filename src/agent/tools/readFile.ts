import fs from "fs/promises";
import { existsSync } from "fs";
import nodePath from "path";
import type { ToolDefinition } from "../types.js";

/**
 * Tool for reading file contents
 */
export const readFileTool: ToolDefinition = {
  name: "read_file",
  description:
    "Read the contents of a given relative file path. " +
    "Use this when you want to see what's inside a file. " +
    "Do not use this with directory names.",
  input_schema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The relative path of a file in the working directory.",
      },
    },
    required: ["path"],
  },

  // 執行的事
  func: async (input: { path: string }): Promise<string> => {
    const resolvedPath = nodePath.resolve(input.path);
    if (!existsSync(resolvedPath)) {
      throw new Error(`File not found: ${input.path}`);
    }
    // Errors thrown here become an is_error tool_result in Agent.executeTool.
    return await fs.readFile(resolvedPath, "utf-8");
  },
};
