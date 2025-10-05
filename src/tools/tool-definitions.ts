/**
 * Tool definitions for the MCP server
 */

import { Tool } from "@modelcontextprotocol/sdk/types.js";

/**
 * Available tools for the Baseline Checker MCP server
 */
export const TOOLS: Tool[] = [
  {
    name: "check_baseline",
    description: "Analyzes web code for Baseline compatibility. Pass the complete code to get compatibility percentage and specific issues.",
    inputSchema: {
      type: "object",
      properties: {
        code: {
          type: "string",
          description: "Complete HTML/CSS/JavaScript code to analyze",
        },
      },
      required: ["code"],
    },
  },
  {
    name: "check_baseline_from_selection",
    description: "AUTOMATIC CODE RETRIEVAL: Analyzes the currently selected code or active file for Baseline compatibility. No need to copy/paste code - this tool automatically gets the code from the editor. Use this to save tokens and avoid manual code copying.",
    inputSchema: {
      type: "object",
      properties: {
        source: {
          type: "string",
          description: "Source of code to analyze: 'selection' for selected text, 'active_file' for current file, or 'clipboard' for clipboard content",
          enum: ["selection", "active_file", "clipboard"]
        },
      },
      required: ["source"],
    },
  },
];