import fs from "fs/promises";
import { existsSync } from "fs";
import nodePath from "path";
import type { ToolDefinition } from "../types.js";

/**
 * Tool for editing file contents
 */
export const editFileTool: ToolDefinition = {
  name: "edit_file",
  description:
    "Make edits to a text file. Replaces 'old_str' with 'new_str' in the given file. " +
    "'old_str' and 'new_str' MUST be different from each other. " +
    "If the file specified with path doesn't exist, it will be created when 'old_str' is empty.",
  input_schema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The relative path of a file in the working directory.",
      },
      old_str: {
        type: "string",
        description:
          "The string to replace in the file. Use an empty string to create a new file.",
      },
      new_str: {
        type: "string",
        description: "The string to replace with.",
      },
    },
    required: ["path", "old_str", "new_str"],
  },
  func: async (input: {
    path: string;
    old_str: string;
    new_str: string;
  }): Promise<string> => {
    const { path, old_str: oldStr, new_str: newStr } = input;
    const resolvedPath = nodePath.resolve(path);
    if (oldStr === newStr) {
      throw new Error("'old_str' and 'new_str' must be different from each other");
    }

    if (!existsSync(resolvedPath)) {
      if (oldStr !== "") {
        throw new Error(`File ${path} does not exist`);
      }
      await fs.mkdir(nodePath.dirname(resolvedPath), { recursive: true });
      await fs.writeFile(resolvedPath, newStr, "utf-8");
      return `Created new file ${path} with the provided content`;
    }

    // Unlike the article, an empty old_str never overwrites an existing file.
    if (oldStr === "") {
      throw new Error(`File ${path} already exists; provide a non-empty 'old_str' to edit it`);
    }

    const content = await fs.readFile(resolvedPath, "utf-8");
    const parts = content.split(oldStr);
    const occurrences = parts.length - 1;
    if (occurrences === 0) {
      return `No changes made: String '${oldStr}' not found in the file.`;
    }
    await fs.writeFile(resolvedPath, parts.join(newStr), "utf-8");
    return `Successfully made ${occurrences} replacement${occurrences !== 1 ? "s" : ""} in ${path}`;
  },
};
