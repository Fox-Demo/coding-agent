import fs from "fs/promises";
import { existsSync } from "fs";
import nodePath from "path";
import type { ToolDefinition } from "../types.js";

// Common directories we skip when walking the tree, to avoid huge/irrelevant output.
const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "coverage",
]);

async function collectFiles(
  dir: string,
  baseDir: string,
  out: string[],
): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      await collectFiles(nodePath.join(dir, entry.name), baseDir, out);
    } else if (entry.isFile()) {
      out.push(nodePath.relative(baseDir, nodePath.join(dir, entry.name)));
    }
  }
}

/**
 * Tool for reading every file within a folder (recursively) in a single call.
 * Unlike calling `read_file` once per file, this only requires a single
 * tool-consent prompt for the whole folder.
 */
export const readFolderTool: ToolDefinition = {
  name: "read_folder",
  description:
    "Read the contents of all files within a given folder, recursively. " +
    "Returns each file's relative path followed by its content. " +
    "Common directories like node_modules, .git, dist, build, .next and coverage are skipped. " +
    "Use this instead of multiple 'read_file' calls when you need to inspect an entire folder, " +
    "since it only requires a single permission grant.",
  input_schema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description:
          "The relative path of the folder to read. Defaults to current directory if not provided.",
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

    const relativeFiles: string[] = [];
    await collectFiles(resolvedPath, resolvedPath, relativeFiles);
    relativeFiles.sort();

    if (relativeFiles.length === 0) {
      return `No files found in ${path}`;
    }

    const sections = await Promise.all(
      relativeFiles.map(async (relativeFile) => {
        const filePath = nodePath.join(resolvedPath, relativeFile);
        try {
          const content = await fs.readFile(filePath, "utf-8");
          return `### ${relativeFile}\n${content}`;
        } catch {
          return `### ${relativeFile}\n[Unable to read file as text, skipped]`;
        }
      }),
    );

    return sections.join("\n\n");
  },
};
