import * as path from 'path';
import { BasePlatformAdapter } from './base.js';

/**
 * Claude Code platform adapter
 * Config: .mcp.json (local) or ~/.claude.json (global)
 */
export class ClaudeCodeAdapter extends BasePlatformAdapter {
  readonly id = 'claude-code';
  readonly name = 'Claude Code';

  getLocalConfigPath(): string {
    return path.join(process.cwd(), '.mcp.json');
  }

  getGlobalConfigPath(): string {
    return path.join(process.env.HOME || '~', '.claude.json');
  }

  getConfigKey(): 'mcpServers' {
    return 'mcpServers';
  }

  getFormat(): 'standard' {
    return 'standard';
  }
}
