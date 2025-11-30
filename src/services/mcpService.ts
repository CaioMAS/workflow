import axios from 'axios';

export const callMcpTool = async (toolName: string, args: any) => {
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
    
    const response = await axios.post(mcpUrl, {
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
  } catch (error) {
    console.error(`Error calling MCP tool ${toolName}:`, error);
    // Fallback or rethrow
    throw error;
  }
};
