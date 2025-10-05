#!/usr/bin/env node

/**
 * Baseline Checker MCP Server
 * 
 * A Model Context Protocol server that checks if web features used in code
 * are Baseline (widely available across modern browsers) and suggests
 * alternatives when needed.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { TOOLS } from "./tools/tool-definitions.js";
import { handleCheckBaseline, handleCheckBaselineFromSelection } from "./tools/tool-handlers.js";

/**
 * Create the MCP server instance
 */
const server = new Server(
    {
        name: "baseline-checker",
        version: "1.0.0",
        description: "Web Baseline Compatibility Checker - Analyzes HTML/CSS/JavaScript code to verify browser compatibility using Web Baseline standards. Detects web features and provides compatibility reports with alternatives for non-Baseline features.",
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

/**
 * Handle tool listing requests
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: TOOLS,
    };
});

/**
 * Handle tool execution requests
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (!args) {
        throw new Error("Missing arguments for tool request");
    }

    try {
        let result: string;

        switch (name) {
            case "check_baseline":
                result = await handleCheckBaseline(String(args.code));
                break;

            case "check_baseline_from_selection":
                result = await handleCheckBaselineFromSelection(String(args.source));
                break;

            default:
                throw new Error(`Unknown tool: ${name}`);
        }

        return {
            content: [
                {
                    type: "text",
                    text: result,
                },
            ],
        };
    } catch (error) {
        return {
            content: [
                {
                    type: "text",
                    text: `Error: ${error instanceof Error ? error.message : String(error)}`,
                },
            ],
            isError: true,
        };
    }
});

/**
 * Start the server
 */
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    
    // Log to stderr so it doesn't interfere with MCP protocol
    console.error("🚀 Baseline Checker MCP Server started");
    console.error("📊 Ready to analyze web feature compatibility");
    console.error("🔧 Available tools: check_baseline, check_baseline_from_selection");
}

main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});