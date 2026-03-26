import type {
  McpServerConfig,
  McpServerEntry,
  OpenCodeMcpEntry,
  ConfigFile,
  McpConfigFormat,
} from './types.js';

/**
 * Convert normalized config to standard format entry
 */
export function toStandardEntry(config: McpServerConfig): McpServerEntry {
  const entry: McpServerEntry = {
    command: config.command,
  };

  if (config.args && config.args.length > 0) {
    entry.args = config.args;
  }

  if (config.env && Object.keys(config.env).length > 0) {
    entry.env = config.env;
  }

  return entry;
}

/**
 * Convert standard format entry to normalized config
 */
export function fromStandardEntry(name: string, entry: McpServerEntry): McpServerConfig {
  const config: McpServerConfig = {
    name,
    command: entry.command,
  };

  if (entry.args && entry.args.length > 0) {
    config.args = entry.args;
  }

  if (entry.env && Object.keys(entry.env).length > 0) {
    config.env = entry.env;
  }

  return config;
}

/**
 * Convert normalized config to OpenCode format entry
 * OpenCode uses command as array: ["npx", "-y", "pkg"]
 */
export function toOpenCodeEntry(config: McpServerConfig): OpenCodeMcpEntry {
  const entry: OpenCodeMcpEntry = {
    type: 'local',
    command: [config.command],
  };

  if (config.args && config.args.length > 0) {
    entry.command.push(...config.args);
  }

  if (config.env && Object.keys(config.env).length > 0) {
    entry.env = config.env;
  }

  return entry;
}

/**
 * Convert OpenCode format entry to normalized config
 */
export function fromOpenCodeEntry(name: string, entry: OpenCodeMcpEntry): McpServerConfig {
  const [command, ...args] = entry.command;

  const config: McpServerConfig = {
    name,
    command,
  };

  if (args.length > 0) {
    config.args = args;
  }

  if (entry.env && Object.keys(entry.env).length > 0) {
    config.env = entry.env;
  }

  return config;
}

/**
 * Get servers from config file based on format type
 */
export function getServersFromFile(
  config: ConfigFile,
  format: 'standard' | 'opencode',
  key: McpConfigFormat
): McpServerConfig[] {
  if (format === 'opencode') {
    const mcp = config.mcp || {};
    return Object.entries(mcp).map(([name, entry]) => fromOpenCodeEntry(name, entry));
  }

  const servers = (config as Record<string, Record<string, McpServerEntry>>)[key] || {};
  return Object.entries(servers).map(([name, entry]) => fromStandardEntry(name, entry));
}

/**
 * Create empty config object based on format
 */
export function createEmptyConfig(format: 'standard' | 'opencode', key: McpConfigFormat): ConfigFile {
  if (format === 'opencode') {
    return { mcp: {} };
  }
  return { [key]: {} } as ConfigFile;
}

/**
 * Add server to config object based on format
 */
export function addServerToConfig(
  config: ConfigFile,
  server: McpServerConfig,
  format: 'standard' | 'opencode',
  key: McpConfigFormat
): void {
  if (format === 'opencode') {
    if (!config.mcp) config.mcp = {};
    config.mcp[server.name] = toOpenCodeEntry(server);
  } else {
    const configObj = config as Record<string, Record<string, McpServerEntry>>;
    if (!configObj[key]) configObj[key] = {};
    configObj[key][server.name] = toStandardEntry(server);
  }
}

/**
 * Remove server from config object
 */
export function removeServerFromConfig(
  config: ConfigFile,
  name: string,
  format: 'standard' | 'opencode',
  key: McpConfigFormat
): boolean {
  if (format === 'opencode') {
    if (config.mcp && name in config.mcp) {
      delete config.mcp[name];
      return true;
    }
    return false;
  }

  const configObj = config as Record<string, Record<string, McpServerEntry>>;
  const servers = configObj[key];
  if (servers && name in servers) {
    delete servers[name];
    return true;
  }
  return false;
}

/**
 * Check if server exists in config
 */
export function serverExists(
  config: ConfigFile,
  name: string,
  format: 'standard' | 'opencode',
  key: McpConfigFormat
): boolean {
  if (format === 'opencode') {
    return config.mcp ? name in config.mcp : false;
  }

  const configObj = config as Record<string, Record<string, McpServerEntry>>;
  const servers = configObj[key];
  return servers ? name in servers : false;
}
