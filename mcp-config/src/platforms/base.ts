import * as fs from 'fs';
import * as path from 'path';
import type { McpServerConfig, ConfigFile, McpConfigFormat } from '../types.js';
import type { PlatformAdapter, McpOperationResult } from './types.js';
import {
  createEmptyConfig,
  getServersFromFile,
  addServerToConfig,
  removeServerFromConfig,
  serverExists,
} from '../format.js';

/**
 * Base platform adapter with common functionality
 */
export abstract class BasePlatformAdapter implements PlatformAdapter {
  abstract readonly id: string;
  abstract readonly name: string;

  abstract getLocalConfigPath(): string | null;
  abstract getGlobalConfigPath(): string;
  abstract getConfigKey(): McpConfigFormat;
  abstract getFormat(): 'standard' | 'opencode';

  getConfigPath(global: boolean): string {
    const localPath = this.getLocalConfigPath();
    if (global || !localPath) {
      return this.getGlobalConfigPath();
    }
    return localPath;
  }

  configExists(global: boolean): boolean {
    const configPath = this.getConfigPath(global);
    return fs.existsSync(configPath);
  }

  readConfig(global: boolean): ConfigFile {
    const configPath = this.getConfigPath(global);

    if (!fs.existsSync(configPath)) {
      return createEmptyConfig(this.getFormat(), this.getConfigKey());
    }

    try {
      const content = fs.readFileSync(configPath, 'utf-8');
      return JSON.parse(content) as ConfigFile;
    } catch (error) {
      throw new Error(
        `Invalid JSON in ${configPath}. Fix with: mcp-config edit${global ? ' --global' : ''}`
      );
    }
  }

  writeConfig(config: ConfigFile, global: boolean): void {
    const configPath = this.getConfigPath(global);
    const dir = path.dirname(configPath);

    // Ensure directory exists
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');
  }

  readServers(global: boolean): McpServerConfig[] {
    const config = this.readConfig(global);
    return getServersFromFile(config, this.getFormat(), this.getConfigKey());
  }

  writeServer(serverConfig: McpServerConfig, global: boolean): McpOperationResult {
    const configPath = this.getConfigPath(global);

    try {
      const config = this.readConfig(global);

      // Check if server already exists
      if (serverExists(config, serverConfig.name, this.getFormat(), this.getConfigKey())) {
        return {
          success: false,
          message: `Server '${serverConfig.name}' already exists. Use --force to overwrite.`,
          configPath,
          serverName: serverConfig.name,
          error: 'SERVER_EXISTS',
        };
      }

      addServerToConfig(config, serverConfig, this.getFormat(), this.getConfigKey());
      this.writeConfig(config, global);

      return {
        success: true,
        message: `Added "${serverConfig.name}" to ${configPath} (${this.id})`,
        configPath,
        serverName: serverConfig.name,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        configPath,
        serverName: serverConfig.name,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  removeServer(name: string, global: boolean): McpOperationResult {
    const configPath = this.getConfigPath(global);

    try {
      const config = this.readConfig(global);

      if (!serverExists(config, name, this.getFormat(), this.getConfigKey())) {
        const available = this.readServers(global)
          .map((s) => s.name)
          .join(', ');
        return {
          success: false,
          message: `Server '${name}' not found. Available: ${available || 'none'}`,
          configPath,
          serverName: name,
          error: 'SERVER_NOT_FOUND',
        };
      }

      removeServerFromConfig(config, name, this.getFormat(), this.getConfigKey());
      this.writeConfig(config, global);

      return {
        success: true,
        message: `Removed "${name}" from ${configPath}`,
        configPath,
        serverName: name,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
        configPath,
        serverName: name,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
