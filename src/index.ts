/**
 * MCP OpenClaw Server
 * Model Context Protocol server for OpenClaw API integration
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { OpenClawClient, createClientFromEnv, OpenClawApiError } from './openclaw-client.js';
import { tools, toolHandlers, getToolHandler } from './tools/index.js';

// Server configuration
const SERVER_NAME = process.env.SERVER_NAME || 'mcp-openclaw';
const SERVER_VERSION = process.env.SERVER_VERSION || '1.0.0';

// Logging utility
const logLevel = process.env.LOG_LEVEL || 'info';

function log(level: string, message: string, ...args: unknown[]): void {
  const levels = ['debug', 'info', 'warn', 'error'];
  const currentLevelIndex = levels.indexOf(logLevel);
  const messageLevelIndex = levels.indexOf(level);

  if (messageLevelIndex >= currentLevelIndex) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}] [${SERVER_NAME}]`;
    // eslint-disable-next-line no-console
    console.error(`${prefix} ${message}`, ...args);
  }
}

/**
 * Create and configure the MCP server
 */
function createServer(): Server {
  const server = new Server(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Initialize OpenClaw client
  let client: OpenClawClient | null = null;

  try {
    client = createClientFromEnv();
    log('info', 'OpenClaw client initialized successfully');
  } catch (error) {
    log('error', 'Failed to initialize OpenClaw client: %s', error);
    // Continue running but tools will return errors
  }

  // Handler for listing available tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    log('debug', 'Listing tools');
    return {
      tools: tools,
    };
  });

  // Handler for executing tools
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    log('info', 'Tool called: %s', name);
    log('debug', 'Tool arguments: %o', args);

    // Check if client is initialized
    if (!client) {
      log('error', 'OpenClaw client not initialized');
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                error: 'OpenClaw client not initialized. Please check OPENCLAW_API_URL and OPENCLAW_API_KEY environment variables.',
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }

    // Get the tool handler
    const handler = getToolHandler(name);

    if (!handler) {
      log('warn', 'Unknown tool requested: %s', name);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                error: `Unknown tool: ${name}`,
                availableTools: Object.keys(toolHandlers),
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }

    try {
      // Execute the tool
      const result = await handler(client, args);
      log('info', 'Tool %s executed successfully', name);
      return result;
    } catch (error) {
      log('error', 'Error executing tool %s: %s', name, error);

      if (error instanceof OpenClawApiError) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  error: error.message,
                  code: error.code,
                  details: error.details,
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                error: 'Unexpected error occurred',
                details: error instanceof Error ? error.message : String(error),
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  });

  // Health check handler (optional - for custom requests)
  server.onerror = (error) => {
    log('error', 'Server error: %s', error);
  };

  return server;
}

/**
 * Main entry point
 */
async function main(): Promise<void> {
  log('info', 'Starting %s v%s', SERVER_NAME, SERVER_VERSION);

  // Validate required environment variables
  const requiredEnvVars = ['OPENCLAW_API_URL', 'OPENCLAW_API_KEY'];
  const missingEnvVars = requiredEnvVars.filter(
    (varName) => !process.env[varName]
  );

  if (missingEnvVars.length > 0) {
    log(
      'error',
      'Missing required environment variables: %s',
      missingEnvVars.join(', ')
    );
    // Continue anyway - tools will return appropriate errors
  }

  const server = createServer();

  const transport = new StdioServerTransport();
  await server.connect(transport);

  log('info', 'Server started and listening on stdio');
  log('info', 'Available tools: %s', Object.keys(toolHandlers).join(', '));

  // Handle graceful shutdown
  const shutdown = async (signal: string) => {
    log('info', 'Received %s, shutting down...', signal);
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

// Run the server
main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Fatal error starting server:', error);
  process.exit(1);
});
