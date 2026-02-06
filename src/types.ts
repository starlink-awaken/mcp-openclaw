/**
 * Type definitions for OpenClaw API and MCP Server
 */

/**
 * Supported messaging platforms
 */
export type Platform = 'telegram' | 'whatsapp' | 'discord';

/**
 * Command execution status
 */
export type CommandStatus = 'pending' | 'running' | 'completed' | 'failed';

/**
 * Task priority levels
 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

/**
 * Send message request parameters
 */
export interface SendMessageParams {
  platform: Platform;
  recipient: string;
  message: string;
}

/**
 * Send message response
 */
export interface SendMessageResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Execute command request parameters
 */
export interface ExecuteCommandParams {
  command: string;
  timeout?: number;
  async?: boolean;
}

/**
 * Execute command response
 */
export interface ExecuteCommandResponse {
  success: boolean;
  taskId?: string;
  output?: string;
  exitCode?: number;
  error?: string;
  async?: boolean;
}

/**
 * Calendar event parameters
 */
export interface CreateCalendarEventParams {
  title: string;
  description?: string;
  startTime: string; // ISO 8601 format
  endTime?: string; // ISO 8601 format
  location?: string;
  attendees?: string[];
  reminder?: number; // minutes before event
}

/**
 * Calendar event response
 */
export interface CreateCalendarEventResponse {
  success: boolean;
  eventId?: string;
  error?: string;
}

/**
 * Send email parameters
 */
export interface SendEmailParams {
  to: string | string[];
  subject: string;
  body: string;
  cc?: string | string[];
  bcc?: string | string[];
  html?: boolean;
}

/**
 * Send email response
 */
export interface SendEmailResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Get task status parameters
 */
export interface GetTaskStatusParams {
  taskId: string;
}

/**
 * Get task status response
 */
export interface GetTaskStatusResponse {
  success: boolean;
  taskId?: string;
  status?: CommandStatus;
  output?: string;
  error?: string;
  exitCode?: number;
}

/**
 * OpenClaw client configuration
 */
export interface OpenClawConfig {
  apiUrl: string;
  apiKey: string;
  timeout?: number;
  maxRetries?: number;
}

/**
 * HTTP request options
 */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: unknown;
  params?: Record<string, string>;
  timeout?: number;
}

/**
 * API error response
 */
export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

/**
 * MCP Tool definition
 */
export interface McpTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, unknown>;
    required?: string[];
  };
}

/**
 * Server configuration from environment
 */
export interface ServerConfig {
  OPENCLAW_API_URL: string;
  OPENCLAW_API_KEY: string;
  SERVER_NAME?: string;
  SERVER_VERSION?: string;
  LOG_LEVEL?: 'debug' | 'info' | 'warn' | 'error';
}
