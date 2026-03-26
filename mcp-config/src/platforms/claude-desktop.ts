import * as path from 'path';
import { BasePlatformAdapter } from './base.js';

/**
 * Claude Desktop platform adapter
 * Config: ~/.config/Claude/claude_desktop_config.json (global only)
 */
export class ClaudeDesktopAdapter extends BasePlatformAdapter {
  readonly id = 'claude-desktop';
  readonly name = 'Claude Desktop';

  getLocalConfigPath(): null {
    return null; // Claude Desktop only supports global config
  }

  getGlobalConfigPath(): string {
    return path.join(
      process.env.HOME || '~',
      '.config',
      'Claude',
      'claude_desktop_config.json'
    );
  }

  getConfigKey(): 'mcpServers' {
    return 'mcpServers';
  }

  getFormat(): 'standard' {
    return 'standard';
  }
}
