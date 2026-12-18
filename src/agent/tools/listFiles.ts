import fs from "fs/promises";
import { existsSync } from "fs";
import nodePath from "path";
import type { ToolDefinition } from "../types.js";

/**
 * Tool for listing files in a directory
 */
export const listFilesTool: ToolDefinition = {
  name: "list_files",
  description:
    "List files and directories at a given path. " +
    "If no path is provided, lists files in the current directory. " +
    "Directories end with a trailing slash.",
  input_schema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description:
          "Optional relative path to list files from. Defaults to current directory if not provided.",
      },
    },
    required: [],
  },
  func: async (input: { path?: string }): Promise<string> => {
    const path = input.path ?? ".";
    const resolvedPath = nodePath.resolve(path);
    if (!existsSync(resolvedPath)) {
      throw new Error(`Directory not found: ${path}`);
    }
    if (!(await fs.stat(resolvedPath)).isDirectory()) {
      throw new Error(`${path} is not a directory`);
    }

    const entries = await fs.readdir(resolvedPath, { withFileTypes: true });
    return JSON.stringify(
      entries.map((entry) =>
        entry.isDirectory() ? `${entry.name}/` : entry.name,
      ),
    );
  },
};
