import * as path from 'path';
import { BasePlatformAdapter } from './base.js';

/**
 * Cursor platform adapter
 * Config: .cursor/mcp.json (local) or ~/.cursor/mcp.json (global)
 */
export class CursorAdapter extends BasePlatformAdapter {
  readonly id = 'cursor';
  readonly name = 'Cursor';

  getLocalConfigPath(): string {
    return path.join(process.cwd(), '.cursor', 'mcp.json');
  }

  getGlobalConfigPath(): string {
    return path.join(process.env.HOME || '~', '.cursor', 'mcp.json');
  }

  getConfigKey(): 'mcpServers' {
    return 'mcpServers';
  }

  getFormat(): 'standard' {
    return 'standard';
  }
}
