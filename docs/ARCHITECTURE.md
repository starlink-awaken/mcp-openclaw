# MCP OpenClaw Architecture

## Overview

MCP OpenClaw is a Model Context Protocol server that provides an interface between AI assistants and the OpenClaw API. The server follows the MCP specification to expose tools that can be called by compatible clients.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         AI Assistant                             │
│                         (Claude, etc.)                           │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               │ MCP Protocol (stdio)
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      MCP Server Layer                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Server (src/index.ts)                  │  │
│  │  - Request routing                                        │  │
│  │  - Tool registration                                      │  │
│  │  - Error handling                                         │  │
│  │  - Logging                                                │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   Tools Layer (src/tools/)                │  │
│  │  ┌──────────────┐ ┌──────────────┐                       │  │
│  │  │ send_message │ │execute_cmd   │                       │  │
│  │  └──────────────┘ └──────────────┘                       │  │
│  │  ┌──────────────┐ ┌──────────────┐                       │  │
│  │  │calendar_event│ │  send_email  │                       │  │
│  │  └──────────────┘ └──────────────┘                       │  │
│  │  ┌──────────────┐                                         │  │
│  │  │get_task_status│                                        │  │
│  │  └──────────────┘                                         │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              │                                  │
│                              ▼                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │           OpenClaw Client (src/openclaw-client.ts)        │  │
│  │  - HTTP communication                                     │  │
│  │  - Authentication (Bearer token)                          │  │
│  │  - Error handling & retries                               │  │
│  │  - Response parsing                                       │  │
│  └──────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               │ HTTPS (Bearer Auth)
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      OpenClaw API                                │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                │
│  │ /messages   │ │ /commands   │ │ /calendar   │                │
│  └─────────────┘ └─────────────┘ └─────────────┘                │
│  ┌─────────────┐ ┌─────────────┐                                │
│  │ /emails     │ │ /tasks      │                                │
│  └─────────────┘ └─────────────┘                                │
└─────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Server Layer (`src/index.ts`)

**Responsibilities:**
- Initialize the MCP server with name and version
- Handle incoming MCP protocol requests
- Route tool calls to appropriate handlers
- Manage OpenClaw client lifecycle
- Handle graceful shutdown

**Key Features:**
- Stdio transport for communication
- Configurable logging levels
- Environment-based configuration
- Error boundary for all tool calls

### 2. Tools Layer (`src/tools/`)

**Structure:**
Each tool is a separate module with:
- Input schema definition (JSON Schema)
- Handler function (async)
- Tool definition object

**Tool Flow:**
1. Receive request from server
2. Validate input parameters
3. Call OpenClaw client
4. Format response for MCP protocol
5. Return result to server

### 3. OpenClaw Client (`src/openclaw-client.ts`)

**Responsibilities:**
- HTTP communication with OpenClaw API
- Request/response transformation
- Authentication handling
- Error classification and retry logic

**Features:**
- Axios-based HTTP client
- Automatic Bearer token injection
- Response interceptor for error handling
- Custom error types

### 4. Type Definitions (`src/types.ts`)

**Categories:**
- API request/response types
- Configuration types
- Error types
- MCP tool types

## Data Flow

### Request Flow

```
1. AI Assistant → MCP Server: CallTool request
2. Server → Tool Handler: Route to handler
3. Handler → OpenClaw Client: API call
4. Client → OpenClaw API: HTTP request
5. OpenClaw API → Client: HTTP response
6. Client → Handler: Parsed response
7. Handler → Server: MCP result
8. Server → AI Assistant: Tool response
```

### Error Handling

```
1. Error occurs at any level
2. Catch and classify error
3. Log error with context
4. Return formatted error response
5. Server continues running
```

## Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| OPENCLAW_API_URL | Yes | - | OpenClaw API base URL |
| OPENCLAW_API_KEY | Yes | - | API authentication key |
| OPENCLAW_TIMEOUT | No | 30000 | Request timeout (ms) |
| OPENCLAW_MAX_RETRIES | No | 3 | Max retry attempts |
| SERVER_NAME | No | mcp-openclaw | Server identifier |
| SERVER_VERSION | No | 1.0.0 | Server version |
| LOG_LEVEL | No | info | Logging verbosity |

## Security Considerations

1. **API Key Storage**: Keys are only in memory, read from environment
2. **Input Validation**: All tool inputs are validated before API calls
3. **Error Messages**: Sensitive information is not leaked in errors
4. **Transport**: Communication over HTTPS only

## Extensibility

### Adding a New Tool

1. Create new file in `src/tools/`
2. Define input schema
3. Implement handler function
4. Export tool definition
5. Register in `src/tools/index.ts`

### Adding a New API Endpoint

1. Add type definitions in `src/types.ts`
2. Add method to `OpenClawClient` class
3. Create or update tool to use new method
4. Add error handling as needed

## Testing Strategy

```
tests/
├── openclaw-client.test.ts    # Unit tests for client
├── tools.test.ts               # Unit tests for tools
└── integration.test.ts         # End-to-end tests
```

## Deployment

### Local Development
```bash
npm run build
npm link
```

### Production
1. Build distributable
2. Publish to npm
3. Users install globally
4. Configure in Claude Desktop

## Performance Considerations

- All tool calls are async
- HTTP client uses connection pooling
- Response size monitoring recommended
- Timeout protection for all requests
