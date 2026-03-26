import type { McpServerConfig, PlatformFormat, McpConfigFormat } from '../types.js';

/**
 * Platform adapter interface
 * Each platform (Claude Code, Cursor, etc.) implements this interface
 */
export interface PlatformAdapter {
  /** Unique platform identifier (e.g., 'claude-code', 'cursor') */
  readonly id: string;

  /** Human-readable platform name */
  readonly name: string;

  /**
   * Get the local (project-level) config file path
   * Returns null if platform only supports global config
   */
  getLocalConfigPath(): string | null;

  /**
   * Get the global (user-level) config file path
   */
  getGlobalConfigPath(): string;

  /**
   * Get the config key for MCP servers
   * E.g., 'mcpServers', 'servers', or 'mcp'
   */
  getConfigKey(): McpConfigFormat;

  /**
   * Get the platform format type
   * 'standard' or 'opencode' (different command structure)
   */
  getFormat(): PlatformFormat;

  /**
   * Read all registered MCP servers
   * @param global - Use global config if true, local if false
   */
  readServers(global: boolean): McpServerConfig[];

  /**
   * Write/add an MCP server to config
   * @param config - Server configuration to add
   * @param global - Use global config if true, local if false
   */
  writeServer(config: McpServerConfig, global: boolean): McpOperationResult;

  /**
   * Remove an MCP server from config
   * @param name - Server name to remove
   * @param global - Use global config if true, local if false
   * @returns true if server was found and removed
   */
  removeServer(name: string, global: boolean): McpOperationResult;

  /**
   * Check if config file exists
   * @param global - Check global or local config
   */
  configExists(global: boolean): boolean;

  /**
   * Get the actual config file path (resolves global vs local)
   * @param global - Use global config if true, local if false
   */
  getConfigPath(global: boolean): string;
}

export interface McpOperationResult {
  success: boolean;
  message: string;
  configPath: string;
  serverName?: string;
  error?: string;
}
