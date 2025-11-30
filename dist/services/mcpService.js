"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.callMcpTool = void 0;
const axios_1 = __importDefault(require("axios"));
const callMcpTool = async (toolName, args) => {
    const mcpUrl = process.env.MCP_SERVER_URL;
    if (!mcpUrl) {
        throw new Error('MCP_SERVER_URL is not defined');
    }
    try {
        // This is a simplified assumption of how the MCP server might be called via HTTP
        // You might need to adjust this based on the actual MCP HTTP transport specification
        // or the specific implementation of the server.
        // N8N's mcpClientTool likely uses the MCP SDK.
        // For a raw HTTP call, it might look like JSON-RPC.
        const response = await axios_1.default.post(mcpUrl, {
            jsonrpc: '2.0',
            method: `tools/call`,
            params: {
                name: toolName,
                arguments: args
            },
            id: Date.now()
        });
        if (response.data.error) {
            throw new Error(`MCP Error: ${JSON.stringify(response.data.error)}`);
        }
        return response.data.result;
    }
    catch (error) {
        console.error(`Error calling MCP tool ${toolName}:`, error);
        // Fallback or rethrow
        throw error;
    }
};
exports.callMcpTool = callMcpTool;
