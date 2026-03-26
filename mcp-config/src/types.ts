/**
 * Normalized MCP server config (platform-agnostic)
 */
export interface McpServerConfig {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

/**
 * Platform config format types
 */
export type McpConfigFormat = 'mcpServers' | 'servers' | 'mcp';

/**
 * Platform format type
 */
export type PlatformFormat = 'standard' | 'opencode';

/**
 * Operation result
 */
export interface McpOperationResult {
  success: boolean;
  message: string;
  configPath: string;
  serverName?: string;
  error?: string;
}

/**
 * Raw config file structure (standard format)
 */
export interface StandardConfigFile {
  mcpServers?: Record<string, McpServerEntry>;
  servers?: Record<string, McpServerEntry>;
}

/**
 * OpenCode config file structure
 */
export interface OpenCodeConfigFile {
  mcp?: Record<string, OpenCodeMcpEntry>;
}

/**
 * Standard MCP server entry in config file
 */
export interface McpServerEntry {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

/**
 * OpenCode MCP server entry (command is array)
 */
export interface OpenCodeMcpEntry {
  type: 'local';
  command: string[];
  env?: Record<string, string>;
}

/**
 * Combined config file type
 */
export type ConfigFile = StandardConfigFile & OpenCodeConfigFile;
